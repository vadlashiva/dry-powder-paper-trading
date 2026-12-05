// A user's own ICICI Direct Breeze connection, read-only. Login uses ICICI's own login page.
// Breeze doesn't accept calls from a web page (and some of its calls are GET requests with a body, which
// browsers can't send), so requests pass through PaperRally's broker-proxy (see brokerProxy.js), which can't
// reach order addresses. The secret never leaves this device: only each request's checksum is sent.
import { write, remove, readJson, inTurn, stripLoginParams, sessionExpired, parseSymbol, IST_MS } from "./brokerUtil";
import { relay, stockList, cachedList, searchList, sha256Hex } from "./brokerProxy";

const V1 = "https://api.icicidirect.com/breezeapi/api/v1";
const V2 = "https://breezeapi.icicidirect.com/api/v2";
const CREDS = "pr_icici_creds", SESSION = "pr_icici_session", LIST = "pr_icici_list", WAIT = "pr_icici_wait";

const session = () => readJson(SESSION);
const creds = () => readJson(CREDS);
const nextIstTime = (h, m) => {
  const ist = new Date(Date.now() + IST_MS);
  let end = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate(), h, m) - IST_MS;
  if (end <= Date.now()) end += 86400000;
  return end;
};
export const rawKeys = true; // Breeze keys can contain symbols such as ~ # * !, so they're kept exactly as pasted.
export const hasSession = () => { const s = session(); return !!s && s.until > Date.now(); };
export const hasCredentials = () => !!creds();
export const clearConnection = () => remove(SESSION);
export function forgetCredentials() { remove(CREDS); remove(SESSION); remove(LIST); }
export const saveCredentials = ({ key, secret }) => write(CREDS, JSON.stringify({ key: key.trim(), secret: secret.trim() }));
export const loginUrl = () => {
  write(WAIT, String(Date.now()));
  return `https://api.icicidirect.com/apiuser/login?api_key=${encodeURIComponent(creds().key)}`;
};

const breezeError = (json, fallback) => {
  const msg = typeof json?.Error === "string" ? json.Error : "";
  const err = new Error(`ICICI Direct: ${msg || fallback}`);
  err.userMessage = msg === "Public Key does not exist." ? "ICICI Direct says your API Key is wrong. Copy it again from your Breeze app, then choose \"Change broker or key\"."
    : msg ? `ICICI Direct says: ${msg}` : fallback;
  return err;
};

// ICICI sends people back with ?apisession=…; that one-time code is turned into a session token.
export async function finishLogin() {
  const qs = new URLSearchParams(window.location.search);
  const code = qs.get("apisession") || qs.get("API_Session") || qs.get("api_session");
  const started = Number(readJson(WAIT) || 0);
  if (!code || !started) return false;
  remove(WAIT);
  stripLoginParams(["apisession", "API_Session", "api_session"]);
  const c = creds();
  const r = await relay({ url: `${V1}/customerdetails`, method: "GET", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ SessionToken: code, AppKey: c.key }) });
  const tok = r.json?.Success?.session_token;
  if (!tok) throw breezeError(r.json, "ICICI Direct couldn't log you in. Check your API Key and Secret.");
  write(SESSION, JSON.stringify({ token: tok, name: r.json.Success.idirect_user_name || "", until: nextIstTime(5, 0) }));
  return true;
}

const ended = (j) => /session|resource not available|unauthor/i.test(typeof j?.Error === "string" ? j.Error : "");
async function signedGet(path, body) {
  const s = session();
  if (!s) throw new Error("ICICI Direct is not connected");
  const c = creds();
  const text = JSON.stringify(body);
  const ts = `${new Date().toISOString().slice(0, 19)}.000Z`;
  const checksum = await sha256Hex(`${ts}${text}${c.secret}`);
  const r = await relay({ url: `${V1}${path}`, method: "GET", body: text, headers: {
    "Content-Type": "application/json", "X-Checksum": `token ${checksum}`, "X-Timestamp": ts, "X-AppKey": c.key, "X-SessionToken": s.token } });
  if (r.status === 401 || ended(r.json)) { clearConnection(); sessionExpired(); throw new Error("ICICI Direct session ended"); }
  return r.json;
}
async function historyGet(params) {
  const s = session();
  if (!s) throw new Error("ICICI Direct is not connected");
  const r = await relay({ url: `${V2}/historicalcharts?${new URLSearchParams(params)}`, headers: { "Content-Type": "application/json", "X-SessionToken": s.token, apikey: creds().key } });
  if (r.status === 401 || ended(r.json)) { clearConnection(); sessionExpired(); throw new Error("ICICI Direct session ended"); }
  return r.json;
}

export const fetchProfile = async () => {
  if (!hasSession()) throw new Error("ICICI Direct is not connected");
  await fetchQuotes(["^NSEI"]); // proves the session works
  return { name: session()?.name || "ICICI Direct" };
};

// ICICI uses its own stock codes (RELIANCE is RELIND). Its NSE list: [symbol, iciciCode, name], kept for the day.
const list = () => cachedList(LIST, () => stockList("icici-nse"));
let codeMap = null;
const INDEX = { "^NSEI": ["NSE", "NIFTY"], "^NSEBANK": ["NSE", "CNXBAN"], "^INDIAVIX": ["NSE", "INDVIX"], "^BSESN": ["BSE", "BSESEN"] };
async function codeFor(symbol) {
  if (INDEX[symbol]) return INDEX[symbol];
  const p = parseSymbol(symbol);
  if (!p || p.exchange !== "NSE") return null; // the stock list here covers NSE
  if (!codeMap) { codeMap = new Map(); (await list()).forEach(([s, code]) => codeMap.set(s.toUpperCase(), code)); }
  const code = codeMap.get(p.name.toUpperCase());
  return code ? ["NSE", code] : null;
}

export async function fetchQuotes(symbols) {
  const out = {};
  for (const s of symbols) {
    const ec = await codeFor(s).catch(() => null);
    if (!ec) continue;
    const j = await inTurn("icici", 650, () => signedGet("/quotes", { stock_code: ec[1], exchange_code: ec[0], product_type: "cash" }));
    const rows = Array.isArray(j?.Success) ? j.Success : [];
    const q = rows.find((x) => String(x.exchange_code).toUpperCase() === ec[0]) || rows[0];
    const price = Number(q?.ltp);
    if (price > 0) out[s] = { price, prevClose: Number(q.previous_close) > 0 ? Number(q.previous_close) : price };
  }
  return out;
}

// Breeze has 1, 5 and 30 minute and daily bars. 15 and 60 minute bars are built from 5 and 30 minute ones.
const PLAN = { "1m": ["1minute", 1, 2], "5m": ["5minute", 1, 12], "15m": ["5minute", 3, 12], "60m": ["30minute", 2, 70], "1d": ["1day", 1, 900] };
export const parseIciciTime = (t) => {
  const m = String(t).match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/);
  return m ? (Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0)) - IST_MS) / 1000 : NaN;
};
// Join every `n` bars that share a session window starting at 9:15 IST.
export function joinBars(bars, n, minutes) {
  if (n <= 1) return bars;
  const size = n * minutes * 60;
  const groups = new Map();
  bars.forEach((b) => {
    const istSec = b.t + IST_MS / 1000;
    const dayStart = istSec - (istSec % 86400);
    const open = dayStart + 555 * 60; // 9:15
    const key = b.t - ((istSec - open) % size + size) % size;
    const g = groups.get(key);
    if (!g) groups.set(key, { t: key, o: b.o, h: b.h, l: b.l, c: b.c });
    else { g.h = Math.max(g.h, b.h); g.l = Math.min(g.l, b.l); g.c = b.c; }
  });
  return [...groups.values()].sort((a, b) => a.t - b.t);
}
export async function fetchCandles({ symbol, interval, fromMs, toMs }) {
  const ec = await codeFor(symbol);
  if (!ec) throw new Error("Unknown symbol");
  const [iv, join, days] = PLAN[interval] || PLAN["5m"];
  const span = days * 86400000;
  const seen = new Map();
  for (let start = fromMs; start < toMs; start += span) {
    const end = Math.min(start + span, toMs);
    const j = await inTurn("icici", 650, () => historyGet({ stock_code: ec[1], exch_code: ec[0], product_type: "cash", interval: iv,
      from_date: new Date(start).toISOString().replace(/\.\d+Z$/, ".000Z"), to_date: new Date(end).toISOString().replace(/\.\d+Z$/, ".000Z") }));
    (Array.isArray(j?.Success) ? j.Success : []).forEach((r) => {
      const t = parseIciciTime(r.datetime);
      const o = Number(r.open), h = Number(r.high), l = Number(r.low), c = Number(r.close);
      if (Number.isFinite(t) && c > 0) seen.set(t, { t, o, h, l, c });
    });
  }
  const bars = [...seen.values()].sort((a, b) => a.t - b.t);
  return joinBars(bars, join, iv === "30minute" ? 30 : 5);
}

export async function searchStocks(q) {
  return searchList(await list(), q).map(([s, , n]) => ({ symbol: `${s}.NS`, name: n || s }));
}
