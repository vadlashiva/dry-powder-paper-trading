// Supabase Edge Function: broker-proxy
// Kotak Neo, ICICI Direct (Breeze) and Shoonya don't let a web page call their APIs directly (no CORS),
// so a signed-in PaperRally user's browser sends each request here and this function passes it on.
//
// Read-only by design: only the login, quote, search and candle addresses listed in ALLOWED can be reached.
// Order, funds and holdings addresses are not on the list, so PaperRally can never place or change a real order.
// Nothing is stored or logged here: keys and tokens pass through for one request and are forgotten.
//
// Request body (POST, JSON):
//   { url, method: "GET" | "POST", headers: {...}, body?: string }     forward one request, returns { status, body }
//   { master: "kotak-nse", url, headers }                                Kotak's NSE stock list, trimmed: { rows: [[symbol, token, name], ...] }
//   { master: "icici-nse" }                                              ICICI's NSE stock codes, trimmed: { rows: [[symbol, iciciCode, name], ...] }
import { unzipSync, strFromU8 } from "npm:fflate@0.8.2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const KOTAK_HOST = /^https:\/\/[a-z0-9.-]+\.kotaksecurities\.com\//;
const ALLOWED: { method: string; re: RegExp; bodyOnGet?: boolean }[] = [
  // Kotak Neo: TOTP login and MPIN check, then quotes, candles and the stock-list address.
  { method: "POST", re: /^https:\/\/mis\.kotaksecurities\.com\/login\/1\.0\/tradeApi(Login|Validate)$/ },
  { method: "GET", re: /^https:\/\/[a-z0-9.-]+\.kotaksecurities\.com\/script-details\/1\.0\/quotes\/neosymbol\/[^?#]+$/ },
  { method: "GET", re: /^https:\/\/[a-z0-9.-]+\.kotaksecurities\.com\/script-details\/1\.0\/masterscrip\/file-paths$/ },
  { method: "GET", re: /^https:\/\/[a-z0-9.-]+\.kotaksecurities\.com\/market-data\/1\.0\/historical\/details\?[^#]+$/ },
  // Shoonya: turn the login code into a token, then quotes, search and candles.
  { method: "POST", re: /^https:\/\/api\.shoonya\.com\/NorenWClientAPI\/(GenAcsTok|GetQuotes|SearchScrip|TPSeries|EODChartData)$/ },
  // ICICI Breeze: these two are GET requests that carry a body, which browsers can't send.
  { method: "GET", re: /^https:\/\/api\.icicidirect\.com\/breezeapi\/api\/v1\/(customerdetails|quotes)$/, bodyOnGet: true },
  { method: "GET", re: /^https:\/\/breezeapi\.icicidirect\.com\/api\/v2\/historicalcharts\?[^#]+$/ },
];
const PASS_HEADERS = new Set(["authorization", "content-type", "accept", "neo-fin-key", "sid", "auth",
  "x-checksum", "x-timestamp", "x-appkey", "x-sessiontoken", "apikey"]);

function cleanHeaders(h: Record<string, unknown> = {}) {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(h)) {
    if (PASS_HEADERS.has(k.toLowerCase()) && typeof v === "string" && v.length < 4096 && !/[\r\n]/.test(v)) out[k] = v;
  }
  return out;
}

// A GET request with a body, written by hand over TLS (fetch refuses to send one).
async function getWithBody(url: string, headers: Record<string, string>, body: string) {
  const u = new URL(url);
  const conn = await Deno.connectTls({ hostname: u.hostname, port: 443 });
  const timer = setTimeout(() => { try { conn.close(); } catch { /* already closed */ } }, 15000);
  try {
    const bytes = new TextEncoder().encode(body);
    const lines = [`GET ${u.pathname}${u.search} HTTP/1.1`, `Host: ${u.hostname}`, "Connection: close", "Accept-Encoding: identity",
      "User-Agent: PaperRally/1.0", `Content-Length: ${bytes.length}`, ...Object.entries(headers).map(([k, v]) => `${k}: ${v}`)];
    const head = new TextEncoder().encode(`${lines.join("\r\n")}\r\n\r\n`);
    const out = new Uint8Array(head.length + bytes.length);
    out.set(head); out.set(bytes, head.length);
    await conn.write(out);
    const chunks: Uint8Array[] = [];
    const buf = new Uint8Array(32768);
    let total = 0;
    for (;;) {
      const n = await conn.read(buf).catch(() => null);
      if (n === null) break;
      chunks.push(buf.slice(0, n)); total += n;
      if (total > 5_000_000) break;
    }
    const all = new Uint8Array(total);
    let at = 0;
    for (const c of chunks) { all.set(c, at); at += c.length; }
    // Find the blank line after the headers (CR LF CR LF), working on bytes so chunk sizes stay exact.
    let split = -1;
    for (let i = 0; i + 3 < all.length; i++) if (all[i] === 13 && all[i + 1] === 10 && all[i + 2] === 13 && all[i + 3] === 10) { split = i; break; }
    if (split < 0) throw new Error("no reply");
    const headText = new TextDecoder().decode(all.slice(0, split));
    const status = Number(headText.match(/^HTTP\/1\.[01] (\d{3})/)?.[1] || 502);
    let rest = all.slice(split + 4);
    if (/\r\ntransfer-encoding:\s*chunked/i.test(headText)) {
      const parts: Uint8Array[] = [];
      let pos = 0;
      for (;;) {
        let eol = -1;
        for (let i = pos; i + 1 < rest.length; i++) if (rest[i] === 13 && rest[i + 1] === 10) { eol = i; break; }
        if (eol < 0) break;
        const size = parseInt(new TextDecoder().decode(rest.slice(pos, eol)), 16);
        if (!size) break;
        parts.push(rest.slice(eol + 2, eol + 2 + size));
        pos = eol + 2 + size + 2;
      }
      const len = parts.reduce((s, x) => s + x.length, 0);
      const joined = new Uint8Array(len);
      let k = 0;
      for (const x of parts) { joined.set(x, k); k += x.length; }
      rest = joined;
    }
    return { status, body: new TextDecoder().decode(rest) };
  } finally {
    clearTimeout(timer);
    try { conn.close(); } catch { /* already closed */ }
  }
}

// Small CSV reader that understands quoted fields.
function csvRows(text: string): string[][] {
  const rows: string[][] = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const cells: string[] = [];
    let cur = "", q = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (q) { if (ch === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
      else if (ch === '"') q = true;
      else if (ch === ",") { cells.push(cur.trim()); cur = ""; }
      else cur += ch;
    }
    cells.push(cur.trim());
    rows.push(cells);
  }
  return rows;
}
const col = (head: string[], name: string) => head.findIndex((h) => h.replace(/["\s;]/g, "").toLowerCase() === name.toLowerCase());

// Stock lists change at most once a day, so each is kept in memory for a few hours.
const masters = new Map<string, { at: number; rows: string[][] }>();
const MASTER_TTL = 6 * 3600_000;

async function kotakMaster(url: string, headers: Record<string, string>) {
  if (!/^https:\/\/lapi\.kotaksecurities\.com\/[^?#]+nse_cm[^?#]*\.csv$/.test(url)) throw new Error("bad list address");
  const hit = masters.get("kotak");
  if (hit && Date.now() - hit.at < MASTER_TTL) return hit.rows;
  const r = await fetch(url, { headers, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`list ${r.status}`);
  const [head, ...data] = csvRows(await r.text());
  const [iTok, iSym, iName, iGroup, iTrd] = ["pSymbol", "pSymbolName", "pDesc", "pGroup", "pTrdSymbol"].map((n) => col(head, n));
  if (iTok < 0 || iSym < 0) throw new Error("list format changed");
  const rows = data.filter((c) => ["EQ", "BE"].includes(c[iGroup] || "") || /-(EQ|BE)$/.test(c[iTrd] || ""))
    .map((c) => [c[iSym], c[iTok], c[iName] || c[iSym]]);
  masters.set("kotak", { at: Date.now(), rows });
  return rows;
}

async function iciciMaster() {
  const hit = masters.get("icici");
  if (hit && Date.now() - hit.at < MASTER_TTL) return hit.rows;
  const r = await fetch("https://directlink.icicidirect.com/MotherAppMaster/SecurityMaster.zip", { signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error(`list ${r.status}`);
  const files = unzipSync(new Uint8Array(await r.arrayBuffer()), { filter: (f) => /NSEScripMaster\.txt$/i.test(f.name) });
  const name = Object.keys(files)[0];
  if (!name) throw new Error("list file missing");
  const [head, ...data] = csvRows(strFromU8(files[name]));
  const [iShort, iCode, iSeries, iName] = ["ShortName", "ExchangeCode", "Series", "CompanyName"].map((n) => col(head, n));
  if (iShort < 0 || iCode < 0) throw new Error("list format changed");
  const rows = data.filter((c) => iSeries < 0 || ["EQ", "BE"].includes(c[iSeries])).map((c) => [c[iCode], c[iShort], c[iName] || c[iCode]]);
  masters.set("icici", { at: Date.now(), rows });
  return rows;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  let p: { url?: string; method?: string; headers?: Record<string, unknown>; body?: string; master?: string };
  try { p = await req.json(); } catch { return json({ error: "bad request" }, 400); }
  try {
    if (p.master === "kotak-nse") return json({ rows: await kotakMaster(String(p.url || ""), cleanHeaders(p.headers)) });
    if (p.master === "icici-nse") return json({ rows: await iciciMaster() });

    const url = String(p.url || "");
    const method = String(p.method || "GET").toUpperCase();
    const rule = ALLOWED.find((a) => a.method === method && a.re.test(url));
    if (!rule) return json({ error: "This request is not allowed" }, 403);
    if (KOTAK_HOST.test(url) && url.length > 4000) return json({ error: "request too long" }, 400);
    const headers = cleanHeaders(p.headers);
    const body = typeof p.body === "string" ? p.body.slice(0, 20000) : undefined;
    if (method === "GET" && rule.bodyOnGet && body) return json(await getWithBody(url, headers, body));
    const r = await fetch(url, { method, headers, body: method === "POST" ? body : undefined, signal: AbortSignal.timeout(20000) });
    return json({ status: r.status, body: await r.text() });
  } catch (e) {
    return json({ error: String((e as Error)?.message ?? e).slice(0, 200) }, 502);
  }
});
