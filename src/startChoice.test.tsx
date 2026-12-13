// @ts-nocheck
import "@testing-library/jest-dom";
import { render, screen, fireEvent } from "@testing-library/react";
import { MarketChoice, SimTrendPicker, AccountQuestion, BrokerSetup } from "./brokerSetup";
import * as sim from "./sim";

jest.mock("./growth", () => ({ track: jest.fn(() => Promise.resolve()) }));
beforeEach(() => localStorage.clear());

test("the first screen offers real or simulated market, with a back button", () => {
  const onReal = jest.fn(), onSim = jest.fn(), onBack = jest.fn();
  render(<MarketChoice brand={null} onReal={onReal} onSim={onSim} onBack={onBack} />);
  fireEvent.click(screen.getByText("Real market"));
  expect(onReal).toHaveBeenCalled();
  fireEvent.click(screen.getByText("Simulated market"));
  expect(onSim).toHaveBeenCalled();
  fireEvent.click(screen.getByText("← Back to sign in"));
  expect(onBack).toHaveBeenCalled();
});

test("the trend picker offers up, down and sideways and starts with the chosen one", () => {
  const onStart = jest.fn(), onBack = jest.fn();
  render(<SimTrendPicker brand={null} onStart={onStart} onBack={onBack} />);
  const select = screen.getByLabelText("Trend");
  expect([...select.options].map((o) => o.value)).toEqual(["up", "down", "sideways"]);
  fireEvent.change(select, { target: { value: "sideways" } });
  fireEvent.click(screen.getByText("Start simulated market"));
  expect(onStart).toHaveBeenCalledWith("sideways");
  fireEvent.click(screen.getByText("← Back"));
  expect(onBack).toHaveBeenCalled();
});

test("every broker screen has a back button", () => {
  const angel = { id: "angel", name: "Angel One", site: "https://smartapi.angelone.in/", needsSecret: false, keyLabel: "SmartAPI key", api: {} };
  const onBack = jest.fn();
  const { unmount } = render(<AccountQuestion brand={null} onYes={() => {}} onOther={() => {}} onBack={onBack} onPractice={() => {}} />);
  fireEvent.click(screen.getByText("← Back"));
  expect(onBack).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByText("No, not yet"));
  fireEvent.click(screen.getByText("← Back")); // no-account screen goes back to the question
  expect(screen.getByText("Yes, I have Angel One")).toBeInTheDocument();
  unmount();
  const base = { brokers: { angel }, error: "", onChoose: () => {}, onConnect: () => {}, onReconnect: () => {}, onForget: () => {}, onPreview: undefined, brand: null, onBack };
  const r1 = render(<BrokerSetup {...base} broker={null} hasKey={false} />);
  fireEvent.click(screen.getByText("← Back")); expect(onBack).toHaveBeenCalledTimes(2); r1.unmount();
  const r2 = render(<BrokerSetup {...base} broker={angel} hasKey={false} />);
  fireEvent.click(screen.getByText("← Back")); expect(onBack).toHaveBeenCalledTimes(3); r2.unmount();
  render(<BrokerSetup {...base} broker={angel} hasKey />);
  fireEvent.click(screen.getByText("← Back")); expect(onBack).toHaveBeenCalledTimes(4);
});

describe("chosen trend", () => {
  const DAY = 86400000;
  const t0 = Date.UTC(2026, 11, 14, 3, 45); // Monday 9:15 AM IST
  const at = (d) => t0 + d * DAY + 6 * 3600000;
  const move = (sym) => sim.simQuote(sym, at(9)).price / sim.simQuote(sym, at(0)).price - 1;
  const natural = (sym) => { sim.clearSimTrend(); return move(sym); };
  const withTrend = (sym, mode) => { localStorage.setItem("pr_sim_trend", JSON.stringify([{ mode, start: t0 }])); return move(sym); };

  test.each(["RELIANCE.NS", "TCS.NS", "^NSEI"])("%s: up rises, down falls, sideways stays in a narrow range", (sym) => {
    const n = natural(sym);
    expect(withTrend(sym, "up")).toBeGreaterThan(n + 0.04);
    expect(withTrend(sym, "down")).toBeLessThan(n - 0.04);
    expect(Math.abs(withTrend(sym, "sideways"))).toBeLessThan(0.04);
  });

  test("prices before the trend was set don't change", () => {
    sim.clearSimTrend();
    const before = sim.simQuote("RELIANCE.NS", t0 - 3600000).price;
    sim.setSimTrend("up", t0);
    expect(sim.simQuote("RELIANCE.NS", t0 - 3600000).price).toBe(before);
    expect(sim.simTrend()).toBe("up");
  });

  test("switching trend doesn't make prices jump, and candles stay valid", () => {
    sim.clearSimTrend();
    sim.setSimTrend("up", t0);
    const sw = t0 + 2 * DAY + 2 * 3600000;
    sim.setSimTrend("sideways", sw);
    const a = sim.simQuote("RELIANCE.NS", sw - 1000).price, b = sim.simQuote("RELIANCE.NS", sw + 1000).price;
    expect(Math.abs(b / a - 1)).toBeLessThan(0.003);
    const c = sim.simCandles({ symbol: "RELIANCE.NS", interval: "5m", fromMs: t0, toMs: t0 + 3 * DAY }, t0 + 3 * DAY);
    expect(c.length).toBeGreaterThan(100);
    expect(c.every((x) => x.h >= Math.max(x.o, x.c) && x.l <= Math.min(x.o, x.c))).toBe(true);
  });
});
