// A user's own Shoonya (Finvasia) connection, read-only. Login uses Shoonya's own login page (OAuth).
// Shoonya doesn't accept calls from a web page, so requests pass through PaperRally's broker-proxy
// (see brokerProxy.js), which can't reach order addresses. The secret never leaves this device:
// only the checksum made from it is sent.
import { write, remove, readJson, inTurn, stripLoginParams, sessionExpired, parseSymbol, IST_MS } from "./brokerUtil";
import { relay, sha256Hex } from "./brokerProxy";

const BASE = "https://api.shoonya.com/NorenWClientAPI";
const CREDS = "pr_shoonya_creds", SESSION = "pr_shoonya_session", TOKENS = "pr_shoonya_tokens";

const session = () => readJson(SESSION);
const creds = () => readJson(CREDS);
const nextIstTime = (h, m) => {
  const ist = new Date(Date.now() + IST_MS);
  let end = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate(), h, m) - IST_MS;
  if (end <= Date.now()) end += 86400000;
  return end;
};
export const hasSession = () => { const s = session(); return !!s && s.until > Date.now(); };
export const hasCredentials = () => !!creds();
export const clearConnection = () => remove(SESSION);
export function forgetCredentials() { remove(CREDS); remove(SESSION); remove(TOKENS); }
export const saveCredentials = ({ key, secret, uid }) =>
  write(CREDS, JSON.stringify({ clientId: key.trim(), secret: secret.trim(), uid: String(uid || "").trim().toUpperCase() }));
// Shoonya sends people back with ?code=… and no marker of its own, so remember that a Shoonya login was
// started. That keeps any other ?code= (such as PaperRally's own Google sign-in) from being taken for it.
const WAIT = "pr_shoonya_wait";
export const loginUrl = () => {
  write(WAIT, String(Date.now()));
  return `https://api.shoonya.com/OAuthlogin/authorize/oauth?client_id=${encodeURIComponent(creds().clientId)}`;
};

// JSON for Shoonya's jData. A literal "&" would cut the request short (it splits the body on "&"),
// so it's written as &, which its JSON reader still understands.
const jData = (o) => JSON.stringify(o).replace(/&/g, "\\u0026");

export async function finishLogin() {
  const qs = new URLSearchParams(window.location.search);
  const code = qs.get("code");
  const started = Number(readJson(WAIT) || 0);
  if (!code || !started || Date.now() - started > 30 * 60000) return false;
  remove(WAIT);
  stripLoginParams(["code", "state"]);
  const c = creds();
  const checksum = await sha256Hex(`${c.clientId}${c.secret}${code}`);
  const r = await relay({ url: `${BASE}/GenAcsTok`, method: "POST", headers: { "Content-Type": "text/plain" }, body: `jData=${jData({ code, checksum })}` });
  if (r.json?.stat !== "Ok" || !r.json?.access_token) {
    const err = new Error(`Shoonya login failed: ${r.json?.emsg || "no reason given"}`);
    err.userMessage = r.json?.emsg ? `Shoonya couldn't log you in: ${r.json.emsg}` : "Shoonya couldn't log you in. Check your Client ID and Secret, then choose \"Change broker or key\".";
    throw err;
  }
  const uid = String(r.json.uid || r.json.actid || c.uid || "").toUpperCase();
  write(SESSION, JSON.stringify({ token: r.json.access_token, uid, until: nextIstTime(5, 0) }));
  return true;
}

const ended = (msg) => /session|invalid.*(key|token)|unauthor/i.test(msg || "");
async function post(path, data, { chart = false } = {}) {
  const s = session();
  if (!s) throw new Error("Shoonya is not connected");
  const payload = { uid: s.uid, ...data };
  // Candle requests carry the token in the body; the others use a Bearer header.
  const r = chart
    ? await relay({ url: `${BASE}${path}`, method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: `jData=${jData(payload)}&jKey=${s.token}` })
    : await relay({ url: `${BASE}${path}`, method: "POST", headers: { "Content-Type": "text/plain", Authorization: `Bearer ${s.token}` }, body: `jData=${jData(payload)}` });
  const j = r.json;
  if (r.status === 401 || (j && !Array.isArray(j) && j.stat === "Not_Ok" && ended(j.emsg))) { clearConnection(); sessionExpired(); throw new Error("Shoonya session ended"); }
  return j;
}

export const fetchProfile = async () => {
  if (!hasSession()) throw new Error("Shoonya is not connected");
  await fetchQuotes(["^NSEI"]); // proves the session works
  return { name: session()?.uid || "Shoonya" };
};

const FIXED = { "^NSEI": ["NSE", "26000"], "^NSEBANK": ["NSE", "26009"], "^INDIAVIX": ["NSE", "26017"], "^BSESN": ["BSE", "1"] };
const EOD_INDEX = { "^NSEI": "NSE:Nifty 50", "^NSEBANK": "NSE:Nifty Bank", "^INDIAVIX": "NSE:India VIX" };
let tokenCache = null;
const tokens = () => { if (!tokenCache) tokenCache = readJson(TOKENS) || {}; return tokenCache; };
async function search(exch, text) {
  const j = await inTurn("shoonya-search", 400, () => post("/SearchScrip", { exch, stext: text }));
  return j?.stat === "Ok" ? j.values || [] : [];
}
async function tokenFor(symbol) {
  if (FIXED[symbol]) return FIXED[symbol];
  if (tokens()[symbol]) return tokens()[symbol];
  const p = parseSymbol(symbol);
  if (!p) throw new Error("Unknown symbol");
  const rows = await search(p.exchange, p.name);
  const want = p.exchange === "NSE" ? `${p.name}-EQ` : p.name;
  const hit = rows.find((r) => (r.tsym || "").toUpperCase() === want) || rows.find((r) => (r.tsym || "").toUpperCase().startsWith(`${p.name}-`)) || rows.find((r) => (r.tsym || "").toUpperCase() === p.name);
  if (!hit?.token) throw new Error("Symbol not found");
  tokens()[symbol] = [p.exchange, hit.token, hit.tsym];
  write(TOKENS, JSON.stringify(tokens()));
  return tokens()[symbol];
}

export async function fetchQuotes(symbols) {
  const out = {};
  await Promise.all(symbols.map(async (s) => {
    try {
      const [exch, token] = await tokenFor(s);
      const q = await inTurn("shoonya-quote", 120, () => post("/GetQuotes", { exch, token }));
      const price = Number(q?.lp);
      if (q?.stat === "Ok" && price > 0) out[s] = { price, prevClose: Number(q.c) > 0 ? Number(q.c) : price };
    } catch (e) { if (/session ended/.test(e?.message)) throw e; }
  }));
  return out;
}

// Shoonya gives each candle's time as epoch seconds (ssboe), or as "dd-mm-yyyy hh:mm:ss" IST.
export function parseShoonyaCandle(raw) {
  const k = typeof raw === "string" ? (() => { try { return JSON.parse(raw); } catch { return null; } })() : raw;
  if (!k) return null;
  let t = Number(k.ssboe);
  if (!t && k.time) {
    const m = String(k.time).match(/^(\d{2})-(\d{2}|[A-Za-z]{3})-(\d{4})(?: (\d{2}):(\d{2})(?::(\d{2}))?)?/);
    if (m) {
      const mon = /\d/.test(m[2]) ? +m[2] - 1 : ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"].indexOf(m[2].toUpperCase());
      t = (Date.UTC(+m[3], mon, +m[1], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)) - IST_MS) / 1000;
    }
  }
  const o = Number(k.into), h = Number(k.inth), l = Number(k.intl), c = Number(k.intc);
  if (!t || !(o || h || l || c)) return null;
  return { t, o, h, l, c };
}

const MINUTES = { "1m": 1, "5m": 5, "15m": 15, "60m": 60 };
const WINDOW_DAYS = { "1m": 5, "5m": 20, "15m": 60, "60m": 120, "1d": 700 };
export async function fetchCandles({ symbol, interval, fromMs, toMs }) {
  const [exch, token, tsym] = await tokenFor(symbol);
  const daily = interval === "1d";
  const span = (WINDOW_DAYS[interval] || 20) * 86400000;
  const seen = new Map();
  for (let start = fromMs; start < toMs; start += span) {
    const st = Math.floor(start / 1000), et = Math.floor(Math.min(start + span, toMs) / 1000);
    const rows = daily
      ? await inTurn("shoonya-candles", 400, () => post("/EODChartData", { sym: EOD_INDEX[symbol] || `${exch}:${tsym || parseSymbol(symbol)?.name}`, from: String(st), to: String(et) }, { chart: true }))
      : await inTurn("shoonya-candles", 400, () => post("/TPSeries", { exch, token, st: String(st), et: String(et), intrv: String(MINUTES[interval] || 5) }, { chart: true }));
    (Array.isArray(rows) ? rows : []).forEach((raw) => { const k = parseShoonyaCandle(raw); if (k) seen.set(k.t, k); });
  }
  return [...seen.values()].sort((a, b) => a.t - b.t);
}

export async function searchStocks(q) {
  const text = q.trim();
  if (text.length < 2) return [];
  const rows = await search("NSE", text);
  return rows.filter((r) => /-EQ$/i.test(r.tsym || "")).slice(0, 8).map((r) => {
    const name = r.tsym.replace(/-EQ$/i, "");
    const symbol = `${name}.NS`;
    tokens()[symbol] = ["NSE", r.token, r.tsym];
    return { symbol, name: r.cname || name };
  });
}
