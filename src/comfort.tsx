// @ts-nocheck
// Small comfort features: the daily report card, the morning-reminder card,
// the "which key do I copy?" picture and the safety note on the key screen.
import { useEffect, useState } from "react";
import { ShieldCheck, X, Bell, Trophy } from "lucide-react";
import { track } from "./growth";
import { pushSupported, reminderOn, turnOnReminders, turnOffReminders } from "./pwa";

const IST_MS = 19800000;
export const istDay = (ms) => new Date(ms + IST_MS).toISOString().slice(0, 10);
const tradeMs = (t) => new Date(t.time).getTime();

/* ---------------- daily report card ---------------- */

// Sum up one session day (IST date) of trades: closed trades, wins, losses, net P&L after charges, and one tip.
export function computeReportCard(trades, day) {
  const all = (trades || []).filter((t) => istDay(tradeMs(t)) === day);
  const closes = all.filter((t) => t.realized != null);
  const wins = closes.filter((t) => t.realized > 0);
  const losses = closes.filter((t) => t.realized < 0);
  const gross = closes.reduce((s, t) => s + t.realized, 0);
  const charges = all.reduce((s, t) => s + (t.charges || 0), 0);
  const best = closes.length ? closes.reduce((a, b) => (b.realized > a.realized ? b : a)) : null;
  const worst = closes.length ? closes.reduce((a, b) => (b.realized < a.realized ? b : a)) : null;
  const stops = all.filter((t) => /^SL hit|^STOP SELL|^STOP BUY/.test(t.label)).length;
  const avgWin = wins.length ? wins.reduce((s, t) => s + t.realized, 0) / wins.length : 0;
  const avgLoss = losses.length ? -losses.reduce((s, t) => s + t.realized, 0) / losses.length : 0;
  return {
    day, trades: all.length, closes: closes.length, wins: wins.length, losses: losses.length,
    winRate: closes.length ? (wins.length / closes.length) * 100 : 0,
    net: gross - charges, charges, best, worst, stops, avgWin, avgLoss,
    tip: pickTip({ all, closes, wins, losses, stops, avgWin, avgLoss, gross }),
  };
}

function pickTip({ all, closes, wins, losses, stops, avgWin, avgLoss, gross }) {
  if (!closes.length) return { id: "close", text: "You opened trades but didn't close any. Decide your exit (target and stop-loss) before you enter." };
  if (all.length >= 20) return { id: "overtrade", text: `${all.length} trades in one day is a lot. Tomorrow, try at most 3 well-planned trades and compare the result.` };
  if (losses.length && avgLoss > 2 * Math.max(avgWin, 1)) return { id: "cut", text: "Your average loss was more than twice your average win. Set the stop-loss before you click Buy, and don't move it." };
  if (losses.length >= 2 && !stops) return { id: "stop", text: "No stop-loss closed a trade today. Put a stop-loss on every trade tomorrow, so a single loss can't grow." };
  if (closes.length >= 4 && wins.length / closes.length < 0.4) return { id: "fewer", text: "Fewer than 4 in 10 trades won. Wait for your setup to fully form before entering, and skip the rest." };
  if (gross > 0 && wins.length / closes.length >= 0.6) return { id: "repeat", text: "Good day. Write down what you did right in the Journal, so you can repeat it tomorrow." };
  if (gross > 0) return { id: "keep", text: "You finished in profit. Keep the same position size tomorrow; don't increase it after one good day." };
  return { id: "review", text: "A losing day is normal while learning. Open History, find your biggest loss, and note what you'd do differently." };
}

const fmtDay = (day) => new Date(day + "T12:00:00+05:30").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });

export function ReportCard({ card, fmtMoney, compact = false }) {
  if (!card || !card.trades) return null;
  const tone = card.net >= 0 ? "bull" : "bear";
  return (
    <div className={`reportCard ${compact ? "reportCompact" : ""}`}>
      <div className="reportHead">
        <Trophy size={16} />
        <b>Report card · {fmtDay(card.day)}</b>
      </div>
      <div className="reportStats">
        <div><span className="dim">Trades</span><b>{card.trades}</b></div>
        <div><span className="dim">Win rate</span><b>{card.closes ? `${Math.round(card.winRate)}%` : "–"}</b></div>
        <div><span className="dim">Net P&amp;L</span><b className={tone}>{fmtMoney(card.net, 0)}</b></div>
        <div><span className="dim">Won / lost</span><b><span className="bull">{card.wins}</span> / <span className="bear">{card.losses}</span></b></div>
      </div>
      {card.closes > 1 && (
        <div className="reportBestWorst dim">
          Best: <span className="bull">{fmtMoney(card.best.realized, 0)}</span> · Worst: <span className="bear">{fmtMoney(card.worst.realized, 0)}</span>
          {card.charges > 0 && <> · Charges: {fmtMoney(card.charges, 0)}</>}
        </div>
      )}
      <div className="reportTip"><b>Tip for next time:</b> {card.tip.text}</div>
    </div>
  );
}

// Finds the session day to report on: the latest day with a closed trade, once that
// session is over (market closed, or a newer day has started). Shown once per day.
export function useReportCardPopup({ userId, trades, marketOpen, nowMs, disabled }) {
  const seenKey = `pr_report_seen_${userId}`;
  const [card, setCard] = useState(null);
  useEffect(() => {
    if (disabled || card) return;
    const closes = (trades || []).filter((t) => t.realized != null);
    if (!closes.length) return;
    const latest = closes.map((t) => istDay(tradeMs(t))).sort().pop();
    const today = istDay(nowMs());
    if (latest === today && marketOpen) return; // session still running
    let seen = "";
    try { seen = localStorage.getItem(seenKey) || ""; } catch { /* storage unavailable */ }
    if (seen >= latest) return;
    const c = computeReportCard(trades, latest);
    try { localStorage.setItem(seenKey, latest); } catch { /* storage unavailable */ }
    setCard(c);
    track("report_card_shown", { trades: c.trades, net: Math.round(c.net), tip: c.tip.id });
  }, [trades.length, marketOpen, disabled]); // eslint-disable-line react-hooks/exhaustive-deps
  return [card, () => setCard(null)];
}

export function ReportCardModal({ card, fmtMoney, onClose, reminder }) {
  if (!card) return null;
  return (
    <div className="modalBackdrop reportBackdrop" role="dialog" aria-modal="true" aria-label="Your report card" onClick={onClose}>
      <div className="reportModal" onClick={(e) => e.stopPropagation()}>
        <button className="iconBtn reportClose" onClick={onClose} aria-label="Close"><X size={16} /></button>
        <ReportCard card={card} fmtMoney={fmtMoney} />
        {reminder}
        <button className="btn btnBull reportOk" onClick={onClose}>Got it</button>
      </div>
    </div>
  );
}

/* ---------------- morning reminder ---------------- */

// "Remind me at 9:00 AM on market days": a web-push notification even when the app is closed.
export function ReminderCard({ supabase, userId, lang, compact = false }) {
  const [state, setState] = useState("checking"); // checking | off | on | busy | denied | unsupported | error
  useEffect(() => {
    if (!pushSupported()) { setState("unsupported"); return; }
    if (Notification.permission === "denied") { setState("denied"); return; }
    reminderOn().then((on) => setState(on ? "on" : "off"));
  }, []);
  if (state === "checking" || state === "unsupported" || (compact && state === "on")) return null;
  const on = async () => {
    setState("busy");
    const r = await turnOnReminders(supabase, userId, lang);
    setState(r === "on" ? "on" : r);
    track("reminder_on", { result: r });
  };
  const off = async () => { setState("busy"); await turnOffReminders(supabase); setState("off"); track("reminder_off"); };
  return (
    <div className="reminderCard">
      <Bell size={18} className="reminderIcon" />
      <div className="reminderText">
        <b>{state === "on" ? "Morning reminder is on" : "Get a 9:00 AM reminder"}</b>
        <span className="dim">
          {state === "on" ? "You'll get a notification 15 minutes before the market opens on trading days."
            : state === "denied" ? "Notifications are blocked. Allow them for paperrally.in in your browser settings, then try again."
            : state === "error" ? "That didn't work. Install the app first (iPhone needs it), then try again."
            : "A notification 15 minutes before the market opens, on trading days only."}
        </span>
      </div>
      {state === "on"
        ? <button className="btn btnGhost" onClick={off}>Turn off</button>
        : state !== "denied" && <button className="btn btnBull" disabled={state === "busy"} onClick={on}>{state === "busy" ? "…" : "Remind me"}</button>}
    </div>
  );
}

/* ---------------- broker key screen ---------------- */

const SAFE = {
  en: { t: "Is this safe?", items: ["PaperRally only reads prices with your key. It can't place real orders.", "It can't move money or see your bank details, holdings or password.", "Your key stays on this phone. You can delete it any time with Change broker or key."] },
  hi: { t: "क्या यह सुरक्षित है?", items: ["PaperRally आपकी key से केवल कीमतें पढ़ता है। यह असली ऑर्डर नहीं दे सकता।", "यह पैसे नहीं भेज सकता, न आपके बैंक विवरण, होल्डिंग्स या पासवर्ड देख सकता है।", "आपकी key इसी फ़ोन पर रहती है। 'ब्रोकर या key बदलें' से इसे कभी भी हटा सकते हैं।"] },
  kn: { t: "ಇದು ಸುರಕ್ಷಿತವೇ?", items: ["PaperRally ನಿಮ್ಮ key ಯಿಂದ ಬೆಲೆಗಳನ್ನು ಮಾತ್ರ ಓದುತ್ತದೆ. ನಿಜವಾದ ಆರ್ಡರ್ ಮಾಡಲಾಗದು.", "ಹಣ ಕಳುಹಿಸಲಾಗದು, ನಿಮ್ಮ ಬ್ಯಾಂಕ್ ವಿವರ, ಹೋಲ್ಡಿಂಗ್ಸ್ ಅಥವಾ ಪಾಸ್‌ವರ್ಡ್ ನೋಡಲಾಗದು.", "ನಿಮ್ಮ key ಈ ಫೋನ್‌ನಲ್ಲೇ ಇರುತ್ತದೆ. 'ಬ್ರೋಕರ್ ಅಥವಾ key ಬದಲಿಸಿ' ಮೂಲಕ ಯಾವಾಗ ಬೇಕಾದರೂ ಅಳಿಸಬಹುದು."] },
};

// One-tap Angel One login: there is no key on the phone, the person logs in on Angel One's own page.
const SAFE_ONE_TAP = {
  en: { t: "Is this safe?", items: ["You type your PIN and code on Angel One's own page, never in PaperRally.", "PaperRally only reads prices. It never places real orders or moves money.", "It doesn't read your bank details or holdings. The login ends each day; you can disconnect any time with Change broker or key."] },
  hi: { t: "क्या यह सुरक्षित है?", items: ["आप अपना PIN और कोड Angel One के अपने पेज पर डालते हैं, PaperRally में कभी नहीं।", "PaperRally केवल कीमतें पढ़ता है। यह कभी असली ऑर्डर नहीं देता, न पैसे भेजता है।", "यह आपके बैंक विवरण या होल्डिंग्स नहीं पढ़ता। लॉगिन हर दिन खत्म हो जाता है; 'ब्रोकर या key बदलें' से कभी भी डिसकनेक्ट कर सकते हैं।"] },
  kn: { t: "ಇದು ಸುರಕ್ಷಿತವೇ?", items: ["ನಿಮ್ಮ PIN ಮತ್ತು ಕೋಡ್ ಅನ್ನು Angel One ನ ಸ್ವಂತ ಪುಟದಲ್ಲಿ ಟೈಪ್ ಮಾಡುತ್ತೀರಿ, PaperRally ಯಲ್ಲಿ ಎಂದಿಗೂ ಅಲ್ಲ.", "PaperRally ಬೆಲೆಗಳನ್ನು ಮಾತ್ರ ಓದುತ್ತದೆ. ಎಂದಿಗೂ ನಿಜವಾದ ಆರ್ಡರ್ ಮಾಡುವುದಿಲ್ಲ, ಹಣ ಕಳುಹಿಸುವುದಿಲ್ಲ.", "ನಿಮ್ಮ ಬ್ಯಾಂಕ್ ವಿವರ ಅಥವಾ ಹೋಲ್ಡಿಂಗ್ಸ್ ಓದುವುದಿಲ್ಲ. ಲಾಗಿನ್ ಪ್ರತಿದಿನ ಮುಗಿಯುತ್ತದೆ; 'ಬ್ರೋಕರ್ ಅಥವಾ key ಬದಲಿಸಿ' ಮೂಲಕ ಯಾವಾಗ ಬೇಕಾದರೂ ಸಂಪರ್ಕ ತೆಗೆಯಬಹುದು."] },
};

export function SafetyBox({ lang, oneTap = false }) {
  const set = oneTap ? SAFE_ONE_TAP : SAFE;
  const s = set[lang] || set.en;
  return (
    <div className="safetyBox" role="note">
      <div className="safetyHead"><ShieldCheck size={16} /><b>{s.t}</b></div>
      <ul>{s.items.map((x) => <li key={x}>{x}</li>)}</ul>
    </div>
  );
}

const GUIDE = {
  en: { copy: "Copy this one", no: "Not this one", cap: "On the Angel One API site, copy the short API Key (about 8 letters and numbers). Don't copy the long Secret Key." },
  hi: { copy: "यह कॉपी करें", no: "यह नहीं", cap: "Angel One API साइट पर छोटी API Key (लगभग 8 अक्षर और अंक) कॉपी करें। लंबी Secret Key कॉपी न करें।" },
  kn: { copy: "ಇದನ್ನು ನಕಲಿಸಿ", no: "ಇದಲ್ಲ", cap: "Angel One API ಸೈಟ್‌ನಲ್ಲಿ ಚಿಕ್ಕ API Key (ಸುಮಾರು 8 ಅಕ್ಷರ ಮತ್ತು ಅಂಕಿಗಳು) ನಕಲಿಸಿ. ಉದ್ದದ Secret Key ನಕಲಿಸಬೇಡಿ." },
};

// A drawing of Angel One's "My Smart API & Apps" table showing which column to copy.
export function AngelKeyGuide({ lang }) {
  const g = GUIDE[lang] || GUIDE.en;
  return (
    <figure className="keyGuide">
      <svg viewBox="0 0 340 150" role="img" aria-label={g.cap}>
        <rect x="1" y="1" width="338" height="148" rx="10" fill="#0F172A" stroke="#334155" />
        <text x="14" y="22" fill="#CBD5E1" fontSize="11" fontWeight="700">My Smart API &amp; Apps</text>
        <rect x="10" y="32" width="320" height="22" fill="#1E293B" />
        <text x="18" y="47" fill="#94A3B8" fontSize="10">App Name</text>
        <text x="112" y="47" fill="#94A3B8" fontSize="10">API Key</text>
        <text x="216" y="47" fill="#94A3B8" fontSize="10">Secret Key</text>
        <text x="18" y="76" fill="#E2E8F0" fontSize="10">paperrally.in</text>
        <text x="112" y="76" fill="#E2E8F0" fontSize="11" fontFamily="monospace">aB3dE7gH</text>
        <text x="172" y="76" fill="#94A3B8" fontSize="11">👁</text>
        <text x="216" y="76" fill="#64748B" fontSize="9" fontFamily="monospace">1f2e…-…-…9c0d</text>
        <rect x="104" y="60" width="86" height="24" rx="6" fill="none" stroke="#22C55E" strokeWidth="2.5" />
        <path d="M147 88 L147 108" stroke="#22C55E" strokeWidth="2" />
        <text x="147" y="122" fill="#22C55E" fontSize="11" fontWeight="700" textAnchor="middle">✓ {g.copy}</text>
        <rect x="208" y="60" width="116" height="24" rx="6" fill="none" stroke="#EF4444" strokeWidth="2" strokeDasharray="4 3" />
        <path d="M212 64 L320 80 M320 64 L212 80" stroke="#EF4444" strokeWidth="1.5" opacity=".7" />
        <text x="266" y="122" fill="#EF4444" fontSize="11" fontWeight="700" textAnchor="middle">✗ {g.no}</text>
      </svg>
      <figcaption className="dim">{g.cap}</figcaption>
    </figure>
  );
}

// Plain-language check while the key is typed or pasted, before Connect.
const LIVE = {
  en: { okF: "Looks like a FYERS App ID.", ok: "Looks like an API Key.", long: "This is longer than an Angel One API Key (usually about 8 characters). Check you copied only the API Key.", chars: (c) => `Remove these characters: ${c}` },
  hi: { okF: "यह FYERS App ID जैसी लगती है।", ok: "यह API Key जैसी लगती है।", long: "यह Angel One API Key (आमतौर पर लगभग 8 अक्षर) से लंबी है। जाँचें कि आपने केवल API Key कॉपी की है।", chars: (c) => `ये अक्षर हटाएँ: ${c}` },
  kn: { okF: "ಇದು FYERS App ID ತರಹ ಕಾಣುತ್ತದೆ.", ok: "ಇದು API Key ತರಹ ಕಾಣುತ್ತದೆ.", long: "ಇದು Angel One API Key (ಸಾಮಾನ್ಯವಾಗಿ ಸುಮಾರು 8 ಅಕ್ಷರ) ಗಿಂತ ಉದ್ದವಿದೆ. API Key ಮಾತ್ರ ನಕಲಿಸಿದ್ದೀರಾ ಪರಿಶೀಲಿಸಿ.", chars: (c) => `ಈ ಅಕ್ಷರಗಳನ್ನು ತೆಗೆಯಿರಿ: ${c}` },
};
const showChar = (c) => (c === " " ? "space" : c === "\n" ? "new line" : `“${c}”`);
export function liveKeyHint(brokerId, key, problem, lang) {
  const L = LIVE[lang] || LIVE.en;
  if (!key) return null;
  if (problem === "chars") {
    const bad = [...new Set([...key].filter((c) => !/[A-Za-z0-9_-]/.test(c)))].slice(0, 6).map(showChar).join(", ");
    return { kind: "bad", text: L.chars(bad) };
  }
  if (problem) return null; // the existing message explains it
  if (brokerId === "angel" && key.length > 16) return { kind: "warn", text: L.long };
  return { kind: "ok", text: brokerId === "fyers" ? L.okF : L.ok };
}

export const COMFORT_CSS = `
.reportCard { border: 1px solid var(--border); border-radius: 12px; padding: 14px; background: var(--surface); display: flex; flex-direction: column; gap: 10px; }
.reportHead { display: flex; align-items: center; gap: 8px; color: var(--accent); }
.reportHead b { color: var(--text); }
.reportStats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
.reportStats > div { display: flex; flex-direction: column; gap: 2px; background: color-mix(in srgb, var(--text) 4%, transparent); border-radius: 8px; padding: 8px; }
.reportStats span { font-size: 11px; }
.reportStats b { font-size: 16px; font-family: 'JetBrains Mono', monospace; }
.reportBestWorst { font-size: 12px; }
.reportTip { font-size: 13px; line-height: 1.5; padding: 10px; border-radius: 8px; background: color-mix(in srgb, var(--accent) 12%, transparent); border-left: 3px solid var(--accent); }
.reportBackdrop { position: fixed; inset: 0; z-index: 80; background: rgba(2, 6, 23, .7); display: flex; align-items: center; justify-content: center; padding: 16px; }
.reportModal { position: relative; width: min(460px, 100%); background: var(--bg, #0B1220); border: 1px solid var(--border); border-radius: 16px; padding: 18px; display: flex; flex-direction: column; gap: 12px; }
.reportModal .reportCard { border: none; padding: 0; background: none; }
.reportClose { position: absolute; top: 10px; right: 10px; }
.reportOk { align-self: stretch; }
@media (max-width: 480px) { .reportStats { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.reminderCard { display: flex; align-items: center; gap: 10px; padding: 12px; border-radius: 12px; border: 1px solid color-mix(in srgb, var(--accent) 45%, var(--border)); background: color-mix(in srgb, var(--accent) 10%, var(--surface)); }
.reminderIcon { color: var(--accent); flex: none; }
.reminderText { display: flex; flex-direction: column; gap: 2px; flex: 1; font-size: 13px; }
.reminderText span { font-size: 12px; line-height: 1.4; }
.safetyBox { margin: 12px 0 4px; padding: 10px 12px; border-radius: 10px; border: 1px solid color-mix(in srgb, var(--bull) 45%, var(--border)); background: color-mix(in srgb, var(--bull) 9%, transparent); font-size: 12.5px; }
.safetyHead { display: flex; align-items: center; gap: 6px; color: var(--bull); margin-bottom: 4px; }
.safetyHead b { color: var(--text); }
.safetyBox ul { margin: 0; padding-left: 18px; line-height: 1.55; }
.keyGuide { margin: 6px 0 12px; }
.keyGuide svg { width: 100%; height: auto; display: block; }
.keyGuide figcaption { font-size: 12px; margin-top: 6px; line-height: 1.45; }
.keyHint { font-size: 12.5px; margin-top: 6px; }
.keyHint.ok { color: var(--bull); }
.keyHint.warn { color: #F59E0B; }
.keyHint.bad { color: var(--bear); }
.setupLangs { gap: 6px !important; flex-wrap: wrap; }
.setupLangs button { padding: 6px 14px !important; font-size: 13.5px !important; }
.setupLangLabel { font-size: 12px; margin-top: 10px; }
`;
