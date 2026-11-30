// Morning reminder: sends "market opens in 15 minutes" to every phone that turned
// reminders on. Called at 9:00 AM IST on weekdays by the pg_cron job in
// migrations/20261130000000_morning_reminders.sql, which sends the x-cron-key header.
// Deploy with JWT verification off (the cron job has no user token):
//   supabase functions deploy send-reminders --no-verify-jwt
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

// NSE trading holidays on weekdays. Add the 2027 list once NSE publishes it
// (keep in step with NSE_HOLIDAYS in src/App.tsx).
const HOLIDAYS = new Set(["2026-12-25", "2027-01-26"]);

const MESSAGES = {
  en: [
    ["Market opens in 15 minutes", "Plan one trade with a stop-loss before 9:15. Practise it on PaperRally."],
    ["Good morning, trader", "Pick your setup now and test it on PaperRally when the market opens."],
    ["9:15 is coming", "One careful practice trade today is better than ten rushed ones."],
  ],
  hi: [
    ["मार्केट 15 मिनट में खुलेगा", "9:15 से पहले स्टॉप-लॉस के साथ एक ट्रेड की योजना बनाएँ। PaperRally पर अभ्यास करें।"],
    ["सुप्रभात, ट्रेडर", "अभी अपना सेटअप चुनें और मार्केट खुलते ही PaperRally पर आज़माएँ।"],
    ["9:15 बजने वाले हैं", "जल्दबाज़ी के दस ट्रेड से एक सोचा-समझा अभ्यास ट्रेड बेहतर है।"],
  ],
  kn: [
    ["ಮಾರುಕಟ್ಟೆ 15 ನಿಮಿಷದಲ್ಲಿ ತೆರೆಯುತ್ತದೆ", "9:15ಕ್ಕೆ ಮೊದಲು ಸ್ಟಾಪ್-ಲಾಸ್ ಜೊತೆ ಒಂದು ಟ್ರೇಡ್ ಯೋಜಿಸಿ. PaperRally ನಲ್ಲಿ ಅಭ್ಯಾಸ ಮಾಡಿ."],
    ["ಶುಭೋದಯ, ಟ್ರೇಡರ್", "ಈಗಲೇ ನಿಮ್ಮ ಸೆಟಪ್ ಆಯ್ಕೆಮಾಡಿ, ಮಾರುಕಟ್ಟೆ ತೆರೆದಾಗ PaperRally ನಲ್ಲಿ ಪ್ರಯತ್ನಿಸಿ."],
    ["9:15 ಹತ್ತಿರ ಬಂತು", "ಆತುರದ ಹತ್ತು ಟ್ರೇಡ್‌ಗಳಿಗಿಂತ ಯೋಚಿಸಿದ ಒಂದು ಅಭ್ಯಾಸ ಟ್ರೇಡ್ ಉತ್ತಮ."],
  ],
};

const json = (status: number, data: unknown) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return json(405, { error: "method not allowed" });
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { data: cfg } = await db.from("push_config").select("*").eq("id", 1).maybeSingle();
  if (!cfg) return json(500, { error: "push not configured" });
  if ((req.headers.get("x-cron-key") || "") !== cfg.cron_key) return json(401, { error: "bad key" });

  const body = await req.json().catch(() => ({}));
  const todayIst = new Date(Date.now() + 19800000).toISOString().slice(0, 10);
  if (HOLIDAYS.has(todayIst) && !body.force) return json(200, { skipped: "holiday", day: todayIst });

  webpush.setVapidDetails(cfg.vapid_subject, cfg.vapid_public, cfg.vapid_private);
  let q = db.from("push_subscriptions").select("endpoint,p256dh,auth,lang,user_id");
  if (body.user_id) q = q.eq("user_id", body.user_id); // test send to one person
  const { data: subs, error } = await q;
  if (error) return json(500, { error: error.message });

  const pick = new Date().getUTCDate() % 3;
  let sent = 0, removed = 0, failed = 0;
  for (const s of subs || []) {
    const [title, text] = (MESSAGES[s.lang as keyof typeof MESSAGES] || MESSAGES.en)[pick];
    try {
      await webpush.sendNotification(
        { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
        JSON.stringify({ title, body: text, tag: "pr-morning", url: "/" }),
        { TTL: 1800 },
      );
      sent++;
      await db.from("push_subscriptions").update({ last_sent: new Date().toISOString() }).eq("endpoint", s.endpoint);
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) { removed++; await db.from("push_subscriptions").delete().eq("endpoint", s.endpoint); }
      else { failed++; console.error("push failed", code, String((e as Error).message).slice(0, 120)); }
    }
  }
  console.log("reminders", { day: todayIst, sent, removed, failed });
  return json(200, { day: todayIst, sent, removed, failed });
});
