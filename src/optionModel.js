// Option and rupee maths for the Rule tester.
// Turns index-point trades into ATM option trades (CE for longs, PE for shorts, nearest expiry),
// priced with Black-Scholes from the index level and India VIX at entry and exit, and works out
// rupee results against a starting capital.
import { CHARGE_RATES } from "./extras";

const IST = 19800000;
const N = (x) => 0.5 * (1 + erf(x / Math.SQRT2));
function erf(x) { // Abramowitz-Stegun 7.1.26
  const s = Math.sign(x), a = Math.abs(x), t = 1 / (1 + 0.3275911 * a);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a);
  return s * y;
}
export const MIN_T = 15 / (365 * 24 * 60); // never price with less than 15 minutes left

export function bsPrice(S, K, T, sigma, call, r = 0.065) {
  const t = Math.max(T, MIN_T), v = Math.max(sigma, 0.01), sq = v * Math.sqrt(t);
  const d1 = (Math.log(S / K) + (r + (v * v) / 2) * t) / sq, d2 = d1 - sq;
  const p = call ? S * N(d1) - K * Math.exp(-r * t) * N(d2) : K * Math.exp(-r * t) * N(-d2) - S * N(-d1);
  return Math.max(p, 0.05);
}

// NIFTY: weekly, Tuesday. SENSEX: weekly, Thursday. BANKNIFTY: monthly, last Tuesday.
export const OPT_RULES = { "^NSEI": { wd: 2, weekly: true, step: 50, ivScale: 1 }, "^NSEBANK": { wd: 2, weekly: false, step: 100, ivScale: 1.2 }, "^BSESN": { wd: 4, weekly: true, step: 100, ivScale: 1 } };
const dUTC = (s) => new Date(s + "T00:00:00Z");
const iso = (d) => d.toISOString().slice(0, 10);

// Nearest expiry on or after `day` (YYYY-MM-DD). If the expiry date falls inside the loaded data but
// was not a trading day (a holiday), the expiry moves back to the previous trading day.
export function expiryFor(day, sym, tradingDays) {
  const r = OPT_RULES[sym] || OPT_RULES["^NSEI"];
  const last = tradingDays && tradingDays.size ? [...tradingDays].sort().pop() : null;
  const d = dUTC(day);
  for (let i = 0; i < 70; i++, d.setUTCDate(d.getUTCDate() + 1)) {
    if (d.getUTCDay() !== r.wd) continue;
    if (!r.weekly) { const nx = new Date(d); nx.setUTCDate(nx.getUTCDate() + 7); if (nx.getUTCMonth() === d.getUTCMonth()) continue; }
    const e = new Date(d);
    if (tradingDays && last) while (iso(e) <= last && !tradingDays.has(iso(e)) && iso(e) > day) e.setUTCDate(e.getUTCDate() - 1);
    if (iso(e) < day) continue;
    return iso(e);
  }
  return day;
}

const hm = (t) => +t.slice(0, 2) * 60 + +t.slice(3);
// years from day+time (IST wall clock) to 15:30 IST on the expiry date
export function yearsTo(day, time, expiry) {
  const a = dUTC(day).getTime() + hm(time) * 60000, b = dUTC(expiry).getTime() + 930 * 60000;
  return (b - a) / (365 * 86400000);
}
const addMin = (t, m) => { const x = hm(t) + m; return String(Math.floor(x / 60)).padStart(2, "0") + ":" + String(x % 60).padStart(2, "0"); };

// Charges for buying then selling `qty` of an option (₹): brokerage, STT, exchange, SEBI, stamp, GST.
export function optionCharges(buyPrem, sellPrem, qty) {
  const r = CHARGE_RATES, buy = buyPrem * qty, sell = sellPrem * qty;
  const brok = 2 * r.option.brokerageFlat, stt = sell * r.option.sttSellPct, exch = (buy + sell) * r.option.exchPct;
  const sebi = (buy + sell) * r.sebiPct, stamp = buy * r.option.stampBuyPct, gst = (brok + exch + sebi) * r.gstPct;
  return brok + stt + exch + sebi + stamp + gst;
}

// vix(day, time) -> India VIX (e.g. 13.5) or null. ivPct is the fallback IV in percent.
// slip is slippage in premium points per side.
export function toOptionTrades(trades, sym, { vix, ivPct = 13, slip = 0.5, qty, tradingDays }) {
  const r = OPT_RULES[sym] || OPT_RULES["^NSEI"];
  return trades.map((t) => {
    const call = t.side > 0, K = Math.round(t.entry / r.step) * r.step, exp = expiryFor(t.d, sym, tradingDays);
    const iv = (tm) => ((vix && vix(t.d, tm)) || ivPct) / 100 * r.ivScale;
    const exAt = t.reason === "time" || t.reason === "close" ? t.exT : addMin(t.exT, 2); // stop/target: inside that 5-min candle
    const p0 = bsPrice(t.entry, K, yearsTo(t.d, t.inT, exp), iv(t.inT), call) + slip;
    const p1 = Math.max(0.05, bsPrice(t.exit, K, yearsTo(t.d, exAt, exp), iv(t.exT), call) - slip);
    const charges = optionCharges(p0, p1, qty);
    const rupees = (p1 - p0) * qty - charges;
    return { ...t, opt: call ? "CE" : "PE", K, expiry: exp, expiryDay: exp === t.d, p0, p1, charges, rupees, outlay: p0 * qty };
  });
}

// Index-point trades in rupees. `cost` (points) is already inside t.pts.
export const toIndexRupees = (trades, qty) => trades.map((t) => ({ ...t, rupees: t.pts * qty }));

export function capitalStats(tr, capital) {
  let eq = 0, pk = 0, dd = 0, run = 0, maxL = 0; const curve = [0];
  tr.forEach((t) => { eq += t.rupees; curve.push(eq); pk = Math.max(pk, eq); dd = Math.max(dd, pk - eq); run = t.rupees <= 0 ? run + 1 : 0; maxL = Math.max(maxL, run); });
  const worst = tr.length ? Math.min(...tr.map((t) => t.rupees)) : 0, best = tr.length ? Math.max(...tr.map((t) => t.rupees)) : 0;
  const pct = (x) => (capital > 0 ? (x / capital) * 100 : 0);
  return { net: eq, ret: pct(eq), dd, ddPct: pct(dd), worst, worstPct: pct(-worst), best, maxL, curve, end: capital + eq, wins: tr.filter((t) => t.rupees > 0).length };
}

export const istParts = (ms) => { const s = new Date(ms + IST).toISOString(); return [s.slice(0, 10), s.slice(11, 16)]; };
