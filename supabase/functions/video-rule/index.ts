// "Test a YouTube strategy": reads a trading video with Gemini (which can watch a public
// YouTube link directly), pulls out the rule the video teaches, and maps it onto the
// Rule tester's settings so the claim can be checked against real candles.
//
// Secrets (Supabase → Edge Functions → Secrets):
//   GEMINI_API_KEY   — free key from https://aistudio.google.com/apikey
// Optional: GEMINI_MODEL (default gemini-3.5-flash-lite), VIDEO_FREE_PER_DAY (3), VIDEO_PRO_PER_DAY (20)
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders, json } from "../_shared/cors.ts";

const SETUPS = ["orb", "ema", "rsi", "pdh", "none"];
const STOPS = ["orb", "orbmid", "signal", "swing", "atr", "points", "pct"];
const INSTRUMENTS = ["NIFTY", "BANKNIFTY", "SENSEX", "other", "unknown"];
const FITS = ["exact", "close", "rough", "none"];

function videoId(url: string): string | null {
  const s = String(url || "").trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  let u: URL;
  try { u = new URL(s.startsWith("http") ? s : `https://${s}`); } catch { return null; }
  const host = u.hostname.replace(/^(www\.|m\.|music\.)/, "");
  let id: string | null = null;
  if (host === "youtu.be") id = u.pathname.slice(1).split("/")[0];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    id = u.searchParams.get("v");
    const m = u.pathname.match(/^\/(shorts|live|embed|v)\/([^/?#]+)/);
    if (!id && m) id = m[2];
  }
  return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
}

const PROMPT = `You are helping an Indian paper-trading app test trading strategies taught in YouTube videos.
Watch this video and reply with ONE JSON object only, no markdown, with exactly these keys:
{
 "is_strategy": boolean — true only if the video teaches a concrete intraday trading rule (entry and exit),
 "title": short title of the strategy (max 80 chars),
 "summary": 2–3 sentences in your own words on what the video teaches (no quotes from the video),
 "instrument": one of "NIFTY","BANKNIFTY","SENSEX","other","unknown",
 "claims": what the video claims about results, in your own words, or "" if none (e.g. "says it wins about 90% of trades"),
 "claimed_win_rate": number 0–100 if the video states a win rate or accuracy, else null,
 "rules": array of up to 6 short plain-English steps of the rule as the video states it (entry, stop-loss, target, timing),
 "mapping": the closest settings in our tester:
   { "setup": "orb" (opening-candle breakout) | "ema" (EMA crossover) | "rsi" (RSI crosses back from oversold/overbought) | "pdh" (previous-day high/low break) | "none",
     "tf": candle minutes 5|15|30|60,
     "dir": "both"|"long"|"short",
     "trig": "second" (only the 2nd candle may break the 1st) | "any" (any later candle),
     "ef": fast EMA, "es": slow EMA, "rn": RSI period, "ros": oversold level, "rob": overbought level,
     "useTrend": boolean trend filter, "et": trend EMA period,
     "win1": "HH:MM" first entry time, "win2": "HH:MM" last entry time, "maxT": max trades per day,
     "stop": "orb" (other side of first candle) | "orbmid" (middle of first candle) | "signal" (entry candle low/high) | "swing" (low/high of last N candles) | "atr" | "points" | "pct",
     "sn": N candles for swing stop, "an": ATR period, "am": ATR multiple, "pts": stop in index points, "pct": stop in percent,
     "rr": target as multiple of risk (e.g. 2 for 1:2), "noTgt": true if there is no fixed target,
     "exitT": "HH:MM" time to exit all trades },
   Only include keys you can infer; omit the rest.
 "fit": how well the mapping matches the video: "exact" | "close" | "rough" | "none",
 "not_testable": array of short notes on parts of the video's rule our tester cannot model (for example VWAP, volume, open interest, option chain, news, chart patterns, discretion)
}
Index data in our tester has no volume, so VWAP and volume rules are not testable. If the video is not about trading, set is_strategy false and fit "none".`;

const num = (v: unknown, lo: number, hi: number) => (typeof v === "number" && isFinite(v) && v >= lo && v <= hi ? v : undefined);
const time = (v: unknown) => (typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) && v >= "09:15" && v <= "15:30" ? v : undefined);
const oneOf = <T,>(v: unknown, list: T[]) => (list.includes(v as T) ? (v as T) : undefined);
const text = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");

function clean(raw: any) {
  const m = raw?.mapping ?? {};
  const mapping: Record<string, unknown> = {
    setup: oneOf(m.setup, SETUPS), tf: oneOf(m.tf, [5, 15, 30, 60]), dir: oneOf(m.dir, ["both", "long", "short"]), trig: oneOf(m.trig, ["second", "any"]),
    ef: num(m.ef, 1, 200), es: num(m.es, 2, 400), rn: num(m.rn, 2, 50), ros: num(m.ros, 1, 50), rob: num(m.rob, 50, 99),
    useTrend: typeof m.useTrend === "boolean" ? m.useTrend : undefined, et: num(m.et, 2, 400),
    win1: time(m.win1), win2: time(m.win2), maxT: num(m.maxT, 1, 10),
    stop: oneOf(m.stop, STOPS), sn: num(m.sn, 1, 20), an: num(m.an, 2, 50), am: num(m.am, 0.25, 10), pts: num(m.pts, 1, 2000), pct: num(m.pct, 0.05, 10),
    rr: num(m.rr, 0.25, 10), noTgt: typeof m.noTgt === "boolean" ? m.noTgt : undefined, exitT: time(m.exitT),
  };
  Object.keys(mapping).forEach((k) => mapping[k] === undefined && delete mapping[k]);
  return {
    is_strategy: raw?.is_strategy === true,
    title: text(raw?.title, 80),
    summary: text(raw?.summary, 600),
    instrument: oneOf(raw?.instrument, INSTRUMENTS) ?? "unknown",
    claims: text(raw?.claims, 200),
    claimed_win_rate: num(raw?.claimed_win_rate, 0, 100) ?? null,
    rules: Array.isArray(raw?.rules) ? raw.rules.slice(0, 6).map((r: unknown) => text(r, 200)).filter(Boolean) : [],
    mapping,
    fit: oneOf(raw?.fit, FITS) ?? "none",
    not_testable: Array.isArray(raw?.not_testable) ? raw.not_testable.slice(0, 6).map((r: unknown) => text(r, 160)).filter(Boolean) : [],
  };
}

const istDay = () => new Date(Date.now() + 19800000).toISOString().slice(0, 10);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const userClient = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const { data: { user } } = await userClient.auth.getUser();
  if (!user) return json({ error: "Please log in again" }, 401);

  const { url } = await req.json().catch(() => ({}));
  const id = videoId(url);
  if (!id) return json({ error: "That doesn't look like a YouTube link. Paste the full link of one video." }, 400);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

  // Already read? Serve it free.
  const { data: hit } = await admin.from("video_rules").select("result").eq("video_id", id).maybeSingle();
  if (hit?.result) return json({ video_id: id, cached: true, ...hit.result });

  const key = Deno.env.get("GEMINI_API_KEY");
  if (!key) return json({ error: "Video reading isn't switched on yet. Please try again later." }, 503);

  // Daily limit: more for Pro.
  const { data: sub } = await admin.from("subscriptions").select("status, current_period_end").eq("user_id", user.id).maybeSingle();
  const pro = sub?.status === "active" && (!sub.current_period_end || new Date(sub.current_period_end).getTime() > Date.now());
  const limit = Number(Deno.env.get(pro ? "VIDEO_PRO_PER_DAY" : "VIDEO_FREE_PER_DAY") ?? (pro ? 20 : 3));
  const day = istDay();
  const { data: use } = await admin.from("video_rule_usage").select("count").eq("user_id", user.id).eq("day", day).maybeSingle();
  const used = use?.count ?? 0;
  if (used >= limit) return json({ error: pro ? `You've read ${limit} videos today. Try again tomorrow.` : `Free accounts can read ${limit} new videos a day. Go Pro for ${Number(Deno.env.get("VIDEO_PRO_PER_DAY") ?? 20)} a day, or try again tomorrow.`, limit: true }, 429);

  const model = Deno.env.get("GEMINI_MODEL") ?? "gemini-3.5-flash-lite";
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      contents: [{ parts: [{ file_data: { file_uri: `https://www.youtube.com/watch?v=${id}` } }, { text: PROMPT }] }],
      generationConfig: { responseMimeType: "application/json", temperature: 0.2, mediaResolution: "MEDIA_RESOLUTION_LOW" },
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error("gemini failed", res.status, JSON.stringify(data).slice(0, 500));
    const msg = res.status === 429 ? "The video reader is busy right now. Please try again in a minute."
      : res.status === 400 ? "Couldn't open that video. It must be public (not private or members-only)."
      : "Couldn't read that video. Please try again.";
    return json({ error: msg }, 502);
  }
  const out = (data?.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? "").join("");
  let raw: unknown;
  try { raw = JSON.parse(out.replace(/^```(json)?\s*|\s*```$/g, "")); } catch { return json({ error: "Couldn't understand that video. Please try another one." }, 502); }
  const result = clean(raw);

  await admin.from("video_rule_usage").upsert({ user_id: user.id, day, count: used + 1 });
  await admin.from("video_rules").upsert({ video_id: id, result });
  return json({ video_id: id, cached: false, left: Math.max(0, limit - used - 1), ...result });
});
