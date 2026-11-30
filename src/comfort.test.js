import { computeReportCard, liveKeyHint, istDay } from "./comfort";

const at = (iso) => new Date(iso).toISOString();
const day = "2026-11-30";
const trades = [
  { time: at("2026-11-30T09:50:00+05:30"), label: "BUY 10 RELIANCE @ ₹1,500", amount: -15000, realized: null, charges: 20 },
  { time: at("2026-11-30T10:30:00+05:30"), label: "SELL 10 RELIANCE @ ₹1,530", amount: 15300, realized: 300, charges: 20 },
  { time: at("2026-11-30T11:00:00+05:30"), label: "SL hit SELL 5 TCS @ ₹3,000", amount: 15000, realized: -100, charges: 10 },
  { time: at("2026-11-29T11:00:00+05:30"), label: "SELL 1 INFY @ ₹1,000", amount: 1000, realized: 50, charges: 0 },
];

test("report card counts one IST day only, net of charges", () => {
  const c = computeReportCard(trades, day);
  expect(c.trades).toBe(3);
  expect(c.closes).toBe(2);
  expect(c.wins).toBe(1);
  expect(c.losses).toBe(1);
  expect(c.winRate).toBe(50);
  expect(c.net).toBe(300 - 100 - 50);
  expect(c.stops).toBe(1);
  expect(c.best.realized).toBe(300);
  expect(c.tip.text.length).toBeGreaterThan(10);
});

test("a day with no closed trades asks to plan exits", () => {
  expect(computeReportCard([trades[0]], day).tip.id).toBe("close");
});

test("IST day boundary", () => {
  expect(istDay(Date.parse("2026-11-30T19:00:00Z"))).toBe("2026-12-01");
});

test("live key hint", () => {
  expect(liveKeyHint("angel", "aB3dE7gH", "", "en").kind).toBe("ok");
  expect(liveKeyHint("angel", "aB3dE7gH12345678901", "", "en").kind).toBe("warn");
  const bad = liveKeyHint("angel", "aB3d:E7gH", "chars", "en");
  expect(bad.kind).toBe("bad");
  expect(bad.text).toContain(":");
  expect(liveKeyHint("angel", "", "empty", "en")).toBeNull();
});
