// Kotak Neo, ICICI Direct and Shoonya don't accept calls straight from a web page, so their requests go
// through PaperRally's broker-proxy function (supabase/functions/broker-proxy). It only passes on read-only
// requests and stores nothing. It runs in Mumbai, close to the brokers.
const SUPABASE_URL = "https://qfzepvorvvajqpnfwceq.supabase.co";
const SUPABASE_KEY = "sb_publishable_-pw1tSkYhKymxQZHNqT66w_GOPnWEQN";
const ENDPOINT = `${SUPABASE_URL}/functions/v1/broker-proxy?forceFunctionRegion=ap-south-1`;

// The app hands over a way to read the signed-in user's fresh Supabase token (see App.tsx).
let tokenGetter = null;
export const setTokenGetter = (fn) => { tokenGetter = fn; };

// The signed-in user's Supabase token, as supabase-js keeps it.
async function userToken() {
  try { const t = tokenGetter && (await tokenGetter()); if (t) return t; } catch { /* fall back to storage */ }
  try {
    const raw = localStorage.getItem("sb-qfzepvorvvajqpnfwceq-auth-token");
    const s = raw ? JSON.parse(raw) : null;
    return s?.access_token || s?.currentSession?.access_token || "";
  } catch { return ""; }
}

async function call(payload) {
  const token = await userToken();
  if (!token) throw new Error("Please log in to PaperRally again");
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY, Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || json.msg || `Broker connection failed (${res.status})`);
  return json;
}

// Send one request through the proxy. Returns { status, text, json } where json is the parsed reply (or null).
export async function relay({ url, method = "GET", headers = {}, body }) {
  const r = await call({ url, method, headers, body });
  let json = null;
  try { json = JSON.parse(r.body); } catch { /* not JSON */ }
  return { status: r.status, text: r.body, json };
}

// A broker's trimmed NSE stock list: rows of [symbol, code, name].
export async function stockList(master, extra = {}) {
  const r = await call({ master, ...extra });
  return r.rows || [];
}

export const sha256Hex = async (text) => {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].map((x) => x.toString(16).padStart(2, "0")).join("");
};

// A stock list kept on the device for a day, so it's fetched once a day at most.
export async function cachedList(storeKey, load) {
  const today = new Date(Date.now() + 19800000).toISOString().slice(0, 10);
  try {
    const hit = JSON.parse(localStorage.getItem(storeKey) || "null");
    if (hit?.day === today && hit.rows?.length) return hit.rows;
  } catch { /* fetch afresh */ }
  const rows = await load();
  try { localStorage.setItem(storeKey, JSON.stringify({ day: today, rows })); } catch { /* storage full: keep in memory only */ }
  return rows;
}

// Matches for a typed search, from a cached list of [symbol, code, name] rows.
export function searchList(rows, q, limit = 8) {
  const s = q.trim().toUpperCase();
  if (!s) return [];
  const starts = [], within = [];
  for (const r of rows) {
    const sym = (r[0] || "").toUpperCase(), name = (r[2] || "").toUpperCase();
    if (sym === s || sym.startsWith(s)) starts.push(r);
    else if (name.includes(s)) within.push(r);
    if (starts.length >= limit) break;
  }
  starts.sort((a, b) => (a[0].toUpperCase() === s ? -1 : b[0].toUpperCase() === s ? 1 : a[0].length - b[0].length));
  return [...starts, ...within].slice(0, limit);
}
