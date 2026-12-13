// Bringing people back for a second day. 81% of users were active on one day only.
//  - After the first trade: ask to turn on the 9:00 AM reminder (most people never found it in Performance).
//  - On a new day: show how the portfolio moved since the last visit, plus one small challenge for today.
import React from "react";
import { X, Bell, Target } from "lucide-react";
import { ReminderCard } from "./comfort";
import { track } from "./growth";

// One challenge a day, the same for everyone on that date.
export const DAILY_CHALLENGES = [
  { text: "Place one trade with a stop-loss before you buy.", tab: "trade", cta: "Go to Chart & Trade" },
  { text: "Replay a past day and make one trade in it.", tab: "replay", cta: "Open Replay" },
  { text: "Check whether one YouTube strategy really works.", tab: "strategies", cta: "Open Strategies" },
  { text: "Buy one NIFTY option and watch how the premium moves.", tab: "chain", cta: "Open Options Chain" },
  { text: "Set a price alert on a stock you're watching.", tab: "alerts", cta: "Open Alerts" },
  { text: "Close a losing trade at your stop, not later. Then tag why you took it.", tab: "positions", cta: "Open Positions" },
];
export const istDayISO = (ms = Date.now()) => new Date(ms + 19800000).toISOString().slice(0, 10);
export function challengeFor(dayISO) {
  const n = Math.floor(Date.parse(dayISO + "T00:00:00Z") / 86400000);
  return DAILY_CHALLENGES[((n % DAILY_CHALLENGES.length) + DAILY_CHALLENGES.length) % DAILY_CHALLENGES.length];
}

// The last visit is saved as { day, equity, trades }. A welcome-back card is due when the saved
// day is before today and the person had traded by then.
export function welcomeBackFrom(saved, todayISO) {
  if (!saved || typeof saved.equity !== "number" || !saved.day || saved.day >= todayISO || !(saved.trades > 0)) return null;
  return { prevDay: saved.day, prevEquity: saved.equity };
}

const dayName = (iso) => new Date(iso + "T12:00:00+05:30").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" });

export function WelcomeBackCard({ info, equity, openCount, fmtMoney, onGo, onClose }) {
  const ch = challengeFor(istDayISO());
  const diff = equity - info.prevEquity;
  const pct = info.prevEquity ? (diff / info.prevEquity) * 100 : 0;
  const up = diff >= 0;
  return (
    <div className="welcomeBack" role="status">
      <button className="firstTradeClose" onClick={onClose} aria-label="Dismiss"><X size={14} /></button>
      <div className="welcomeBackHead">Welcome back</div>
      <div className="welcomeBackRow">
        <span className="dim">Since {dayName(info.prevDay)}:</span>
        <b className={`mono ${up ? "bull" : "bear"}`}>{up ? "+" : "−"}{fmtMoney(Math.abs(diff))} ({up ? "+" : "−"}{Math.abs(pct).toFixed(2)}%)</b>
        {openCount > 0 && <span className="dim">· {openCount} open position{openCount === 1 ? "" : "s"}</span>}
      </div>
      <div className="welcomeBackChallenge">
        <Target size={15} />
        <span><b>Today's challenge:</b> {ch.text}</span>
        <button className="btn btnBull welcomeBackBtn" onClick={() => { track("challenge_click", { tab: ch.tab }); onGo(ch.tab); }}>{ch.cta}</button>
      </div>
    </div>
  );
}

export function ComeBackCard({ supabase, userId, lang, onClose }) {
  return (
    <div className="comeBack">
      <button className="firstTradeClose" onClick={onClose} aria-label="Dismiss"><X size={14} /></button>
      <div className="welcomeBackHead"><Bell size={15} /> See how this trade does tomorrow</div>
      <p className="dim comeBackText">Turn on a reminder and we'll nudge you at 9:00 AM on market days, so you can check your trade and try today's challenge.</p>
      <ReminderCard supabase={supabase} userId={userId} lang={lang} />
    </div>
  );
}

export const RETURN_CSS = `
.welcomeBack, .comeBack { position: relative; margin: 12px 24px 0; padding: 14px 44px 12px 18px; border-radius: 12px; background: color-mix(in srgb, var(--accent) 7%, var(--surface)); border: 1px solid color-mix(in srgb, var(--accent) 35%, var(--border)); }
.welcomeBackHead { display: flex; align-items: center; gap: 6px; font-weight: 600; font-size: 14px; margin-bottom: 6px; }
.welcomeBackRow { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px; font-size: 13px; }
.welcomeBackChallenge { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 10px; font-size: 13px; }
.welcomeBackBtn { padding: 6px 12px; font-size: 12px; margin-left: auto; }
.comeBackText { margin: 0 0 8px; font-size: 12.5px; }
.comeBack .reminderCard { margin: 0; }
@media (max-width: 700px) { .welcomeBack, .comeBack { margin: 10px 14px 0; padding: 12px 38px 10px 14px; } .welcomeBackBtn { margin-left: 0; } }
`;
