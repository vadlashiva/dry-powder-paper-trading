// A user's own Kotak Neo Trade API connection, read-only. Kotak doesn't accept calls from a web page,
// so requests pass through PaperRally's broker-proxy (see brokerProxy.js), which can't reach order addresses.
// Kotak has no login page to send people to: they type a fresh TOTP and their MPIN here each day.
import { write, remove, readJson, inTurn, sessionExpired, parseSymbol, IST_MS } from "./brokerUtil";
import { relay, stockList, cachedList, searchList } from "./brokerProxy";

const LOGIN = "https://mis.kotaksecurities.com/login/1.0";
const CREDS = "pr_kotak_creds", SESSION = "pr_kotak_session", LIST = "pr_kotak_list";

const session = () => readJson(SESSION);
const creds = () => readJson(CREDS);
const nextIstTime = (h, m) => {
  const ist = new Date(Date.now() + IST_MS);
  let end = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate(), h, m) - IST_MS;
  if (end <= Date.now()) end += 86400000;
  return end;
};
export const loginWithForm = true;
export const hasSession = () => { const s = session(); return !!s && s.until > Date.now(); };
export const hasCredentials = () => !!creds();
export const clearConnection = () => remove(SESSION);
export function forgetCredentials() { remove(CREDS); remove(SESSION); remove(LIST); }
export const normaliseMobile = (m) => {
  const d = String(m || "").replace(/\D/g, "");
  return d.length === 10 ? `+91${d}` : d.length === 12 && d.startsWith("91") ? `+${d}` : d ? `+${d}` : "";
};
export const saveCredentials = ({ key, mobile, ucc }) =>
  write(CREDS, JSON.stringify({ token: key.trim(), mobile: normaliseMobile(mobile), ucc: String(ucc || "").trim().toUpperCase() }));
// Kotak has no login page; the app shows the TOTP and MPIN boxes instead.
export const loginUrl = () => `${window.location.origin}/`;
export const finishLogin = async () => false;

function kotakError(json, fallback) {
  const msg = json?.message || json?.data?.message || json?.emsg || json?.fault?.message || json?.errMsg || "";
  const err = new Error(`Kotak login failed: ${msg || fallback}`);
  err.userMessage = msg ? `Kotak says: ${msg}` : fallback;
  return err;
}

// Step 1: mobile, client code and TOTP give a view token. Step 2: the MPIN turns it into a session.
export async function login({ totp, mpin }) {
  const c = creds();
  if (!c) throw new Error("Kotak is not set up");
  const base = { Authorization: c.token, "neo-fin-key": "neotradeapi", "Content-Type": "application/json" };
  const step1 = await relay({ url: `${LOGIN}/tradeApiLogin`, method: "POST", headers: base,
    body: JSON.stringify({ mobileNumber: c.mobile, ucc: c.ucc, totp: String(totp || "").replace(/\D/g, "") }) });
  const view = step1.json?.data;
  if (!view?.token || !view?.sid) throw kotakError(step1.json, "Kotak didn't accept the TOTP. Check the mobile number, client code and the 6-digit code, then try again.");
  const step2 = await relay({ url: `${LOGIN}/tradeApiValidate`, method: "POST", headers: { ...base, sid: view.sid, Auth: view.token },
    body: JSON.stringify({ mpin: String(mpin || "").trim() }) });
  const d = step2.json?.data;
  if (!d?.token || !d?.baseUrl) throw kotakError(step2.json, "Kotak didn't accept the MPIN. Check it and try again.");
  write(SESSION, JSON.stringify({ token: d.token, sid: d.sid, baseUrl: String(d.baseUrl).replace(/\/+$/, ""), name: d.greetingName || "", until: nextIstTime(3, 30) }));
  return true;
}

async function get(path) {
  const s = session();
  if (!s) throw new Error("Kotak is not connected");
  const r = await relay({ url: `${s.baseUrl}${path}`, headers: { Authorization: creds().token, "Content-Type": "application/json" } });
  if (r.status === 401 || r.status === 403) { clearConnection(); sessionExpired(); throw new Error("Kotak session ended"); }
  if (r.status >= 400 || !r.json) throw new Error(r.json?.fault?.message || r.json?.emsg || "Kotak request failed");
  return r.json;
}

export const fetchProfile = async () => {
  if (!hasSession()) throw new Error("Kotak is not connected");
  await fetchQuotes(["^NSEI"]); // proves the session works
  return { name: session()?.name || "Kotak Neo" };
};

// NSE stocks: [symbol, token, name], kept on the device for the day.
const list = () => cachedList(LIST, async () => {
  const paths = await get("/script-details/1.0/masterscrip/file-paths");
  const url = (paths?.data?.filesPaths || []).find((p) => /nse_cm/.test(p));
  if (!url) throw new Error("Kotak stock list not found");
  return stockList("kotak-nse", { url, headers: { Authorization: creds().token } });
});
let tokenMap = null;
async function tokenFor(name) {
  if (!tokenMap) { tokenMap = new Map(); (await list()).forEach(([s, t]) => tokenMap.set(s.toUpperCase(), t)); }
  return tokenMap.get(name.toUpperCase()) || null;
}

const INDEX = { "^NSEI": "nse_cm|Nifty 50", "^NSEBANK": "nse_cm|Nifty Bank", "^BSESN": "bse_cm|SENSEX", "^INDIAVIX": "nse_cm|INDIA VIX" };
async function neoSymbol(symbol) {
  if (INDEX[symbol]) return INDEX[symbol];
  const p = parseSymbol(symbol);
  if (!p || p.exchange !== "NSE") return null; // Kotak's stock list here covers NSE
  const t = await tokenFor(p.name);
  return t ? `nse_cm|${t}` : null;
}
const num = (v) => (v === undefined || v === null || v === "" ? NaN : Number(v));

export async function fetchQuotes(symbols) {
  const pairs = (await Promise.all(symbols.map(async (s) => [s, await neoSymbol(s).catch(() => null)]))).filter(([, n]) => n);
  const out = {};
  for (let i = 0; i < pairs.length; i += 20) {
    const chunk = pairs.slice(i, i + 20);
    const path = `/script-details/1.0/quotes/neosymbol/${chunk.map(([, n]) => encodeURIComponent(n)).join(",")}/all`;
    const rows = await inTurn("kotak-quote", 1100, () => get(path));
    (Array.isArray(rows) ? rows : rows?.data || []).forEach((q) => {
      const hit = chunk.find(([, n]) => n.split("|")[1].toUpperCase() === String(q.exchange_token || "").toUpperCase());
      const price = num(q.ltp);
      if (!hit || !Number.isFinite(price) || price <= 0) return;
      const close = num(q.ohlc?.close);
      out[hit[0]] = { price, prevClose: Number.isFinite(close) && close > 0 ? close : price - (num(q.change) || 0) };
    });
  }
  return out;
}

// Kotak's limit on days per request depends on the bar size.
const INTERVALS = { "1m": ["1min", 30], "5m": ["5min", 30], "15m": ["15min", 60], "60m": ["60min", 90], "1d": ["D", 180] };
const istDay = (ms) => new Date(ms + IST_MS).toISOString().slice(0, 10);
export const parseKotakTime = (t) => Math.floor(Date.parse(String(t).replace(/([+-]\d{2})(\d{2})$/, "$1:$2")) / 1000);
export async function fetchCandles({ symbol, interval, fromMs, toMs }) {
  const ns = await neoSymbol(symbol);
  if (!ns) throw new Error("Unknown symbol");
  const [iv, days] = INTERVALS[interval] || INTERVALS["5m"];
  const span = (days - 1) * 86400000;
  const seen = new Map();
  for (let start = fromMs; start <= toMs; start += span + 86400000) {
    const end = Math.min(start + span, toMs);
    const json = await inTurn("kotak-candles", 400, () => get(`/market-data/1.0/historical/details?neosymbol=${encodeURIComponent(ns)}&fromdate=${istDay(start)}&todate=${istDay(end)}&interval=${iv}`));
    (json?.data?.candles || []).forEach(([t, o, h, l, c]) => { const ts = parseKotakTime(t); if (Number.isFinite(ts)) seen.set(ts, { t: ts, o, h, l, c }); });
  }
  return [...seen.values()].filter((k) => k.t * 1000 >= fromMs - 86400000 && k.t * 1000 <= toMs).sort((a, b) => a.t - b.t);
}

export async function searchStocks(q) {
  return searchList(await list(), q).map(([s, , n]) => ({ symbol: `${s}.NS`, name: n || s }));
}
