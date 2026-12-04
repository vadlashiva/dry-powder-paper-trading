// Razorpay -> Supabase webhook: when a Pro payment is captured, mark that user's
// subscription active for 30 days.
//
// The 30 days start from the latest of: now, the end of the user's free week, or the end
// of the Pro time they already have, so paying early never wastes free or paid days.
//
// No webhook secret needed: the event body is NOT trusted. We take only the payment id
// from it and fetch that payment from Razorpay's API with our own API keys
// (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET, the same ones create-payment-link uses).
// A forged request can't create a captured payment in our account, so this is safe.
// Works with Razorpay events payment.captured, payment_link.paid and order.paid.
// Deploy with JWT verification off (Razorpay can't send a Supabase token):
//   supabase functions deploy razorpay-payment-webhook --no-verify-jwt
import { createClient } from "npm:@supabase/supabase-js@2";

const PERIOD_DAYS = Number(Deno.env.get("PRO_PERIOD_DAYS") ?? 30);
const PRICE_PAISE = Number(Deno.env.get("PRO_PRICE_PAISE") ?? 9900);
const TRIAL_DAYS = Number(Deno.env.get("TRIAL_DAYS") ?? 7);
const DAY_MS = 24 * 3600 * 1000;
const ok = (msg: string) => new Response(msg, { status: 200 });

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const keyId = Deno.env.get("RAZORPAY_KEY_ID");
  const keySecret = Deno.env.get("RAZORPAY_KEY_SECRET");
  if (!keyId || !keySecret) return new Response("Razorpay keys not configured", { status: 503 });

  let event: any;
  try { event = JSON.parse(await req.text()); } catch { return new Response("bad json", { status: 400 }); }
  const paymentId: unknown = event?.payload?.payment?.entity?.id;
  if (typeof paymentId !== "string" || !/^pay_[A-Za-z0-9]+$/.test(paymentId)) {
    console.log("ignored event without payment", event?.event);
    return ok("ignored");
  }

  // Ask Razorpay for the real payment.
  const res = await fetch(`https://api.razorpay.com/v1/payments/${paymentId}`, {
    headers: { Authorization: "Basic " + btoa(`${keyId}:${keySecret}`) },
  });
  if (res.status === 400 || res.status === 404) {
    console.error("unknown payment id", paymentId, res.status);
    return ok("unknown payment");
  }
  if (!res.ok) {
    console.error("razorpay fetch failed", paymentId, res.status);
    return new Response("razorpay error", { status: 502 }); // Razorpay will retry
  }
  const p = await res.json();

  if (p.status !== "captured") { console.log("not captured", paymentId, p.status); return ok("not captured"); }
  if (p.currency !== "INR" || Number(p.amount) < PRICE_PAISE) {
    console.log("verified with Razorpay, amount below Pro price", paymentId, p.amount);
    return ok("amount too low");
  }
  const userId: string | undefined = p.notes?.user_id;
  if (!userId) { console.error("payment without user_id", paymentId); return ok("no user"); }

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  // Idempotency: Razorpay sends several events per payment and may retry.
  const { error: payErr } = await admin.from("payments").insert({
    payment_id: paymentId, user_id: userId, amount_paise: Number(p.amount),
  });
  if (payErr) {
    if (payErr.code === "23505") return ok("already processed");
    console.error("payments insert failed", payErr);
    return new Response("db error", { status: 500 });
  }

  const now = Date.now();
  const { data: existing } = await admin.from("subscriptions").select("current_period_end").eq("user_id", userId).maybeSingle();
  const currentEnd = existing?.current_period_end ? new Date(existing.current_period_end).getTime() : 0;
  let trialEnd = 0;
  const { data: u } = await admin.auth.admin.getUserById(userId);
  if (u?.user?.created_at) trialEnd = new Date(u.user.created_at).getTime() + TRIAL_DAYS * DAY_MS;
  const newEnd = new Date(Math.max(now, currentEnd, trialEnd) + PERIOD_DAYS * DAY_MS).toISOString();

  const { error: subErr } = await admin.from("subscriptions").upsert(
    { user_id: userId, status: "active", current_period_end: newEnd },
    { onConflict: "user_id" },
  );
  if (subErr) {
    console.error("subscription upsert failed", subErr);
    await admin.from("payments").delete().eq("payment_id", paymentId);
    return new Response("db error", { status: 500 });
  }
  console.log("pro activated", userId, paymentId, newEnd);
  return ok("ok");
});
