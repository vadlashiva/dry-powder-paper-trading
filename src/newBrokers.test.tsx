// @ts-nocheck
import "@testing-library/jest-dom";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { BrokerSetup } from "./brokerSetup";
import { BROKERS } from "./brokers";
import { parseKotakTime, normaliseMobile } from "./kotak";
import { parseShoonyaCandle } from "./shoonya";
import { parseIciciTime, joinBars } from "./icici";
import { searchList } from "./brokerProxy";

jest.mock("./growth", () => ({ track: jest.fn(() => Promise.resolve()) }));
const meta = (id) => ({ ...BROKERS[id], api: {} });
const setup = (broker, props = {}) => {
  localStorage.setItem(`pr_setup_step_${broker.id}`, "3");
  return render(<BrokerSetup brokers={{ [broker.id]: broker }} broker={broker} hasKey={false} error="" onChoose={() => {}} onConnect={jest.fn()} onReconnect={jest.fn()} onForget={() => {}} brand={null} {...props} />);
};
beforeEach(() => localStorage.clear());

test("Kotak times with +0530 offsets read correctly", () => {
  expect(parseKotakTime("2026-08-20T09:15:00+0530")).toBe(Date.UTC(2026, 7, 20, 3, 45) / 1000);
});

test("Kotak mobile numbers get the +91 prefix", () => {
  expect(normaliseMobile("98765 43210")).toBe("+919876543210");
  expect(normaliseMobile("+91 98765-43210")).toBe("+919876543210");
});

test("Shoonya candles read from ssboe or from an IST time string", () => {
  expect(parseShoonyaCandle({ ssboe: "1763610300", into: "10", inth: "12", intl: "9", intc: "11" })).toEqual({ t: 1763610300, o: 10, h: 12, l: 9, c: 11 });
  const k = parseShoonyaCandle(JSON.stringify({ time: "20-11-2026 09:15:00", into: "1", inth: "2", intl: "1", intc: "2" }));
  expect(k.t).toBe(Date.UTC(2026, 10, 20, 3, 45) / 1000);
  expect(parseShoonyaCandle({ ssboe: "1", into: "0", inth: "0", intl: "0", intc: "0" })).toBeNull();
});

test("ICICI times are IST and 5-minute bars join into 15-minute bars from 9:15", () => {
  const t0 = parseIciciTime("2026-11-20 09:15:00");
  expect(t0).toBe(Date.UTC(2026, 10, 20, 3, 45) / 1000);
  const bars = [0, 1, 2, 3].map((i) => ({ t: t0 + i * 300, o: 10 + i, h: 20 + i, l: 5 - i, c: 11 + i }));
  expect(joinBars(bars, 3, 5)).toEqual([
    { t: t0, o: 10, h: 22, l: 3, c: 13 },
    { t: t0 + 900, o: 13, h: 23, l: 2, c: 14 },
  ]);
});

test("stock search puts the exact symbol first", () => {
  const rows = [["RELIANCEXY", "1", "X"], ["RELIANCE", "2885", "Reliance Industries"], ["TCS", "11536", "Tata Consultancy"]];
  expect(searchList(rows, "reliance")[0][0]).toBe("RELIANCE");
  expect(searchList(rows, "tata").map((r) => r[0])).toEqual(["TCS"]);
});

test("Kotak's key step asks for mobile, client code, TOTP and MPIN, and has no Redirect URL", async () => {
  const onConnect = jest.fn(() => Promise.resolve());
  setup(meta("kotak"), { onConnect });
  fireEvent.change(screen.getByLabelText("Access token"), { target: { value: "abc.def-123" } });
  fireEvent.change(screen.getByLabelText("Registered mobile number"), { target: { value: "98765 43210" } });
  fireEvent.click(screen.getByRole("button", { name: "Connect Kotak Neo" }));
  expect(screen.getByRole("alert")).toHaveTextContent("client code");
  fireEvent.change(screen.getByLabelText("Client code (UCC)"), { target: { value: "ab123" } });
  fireEvent.change(screen.getByLabelText(/^TOTP/), { target: { value: "123456" } });
  fireEvent.change(screen.getByLabelText(/^MPIN/), { target: { value: "654321" } });
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Connect Kotak Neo" })); });
  expect(onConnect).toHaveBeenCalledWith({ key: "abc.def-123", secret: "", mobile: "98765 43210", ucc: "ab123", totp: "123456", mpin: "654321" });
  fireEvent.click(screen.getByRole("button", { name: "Back" }));
  expect(screen.queryByText("Redirect URL")).toBeNull();
});

test("ICICI keys with symbols are kept exactly", () => {
  const onConnect = jest.fn();
  setup(meta("icici"), { onConnect });
  fireEvent.change(screen.getByLabelText("API Key"), { target: { value: " 6Y8F1#88X3*0215r6w1~N36 " } });
  fireEvent.change(screen.getByLabelText("Secret Key"), { target: { value: "s3cr3t~#*!x" } });
  fireEvent.click(screen.getByRole("button", { name: "Connect ICICI Direct" }));
  expect(onConnect).toHaveBeenCalledWith({ key: "6Y8F1#88X3*0215r6w1~N36", secret: "s3cr3t~#*!x" });
});

test("Shoonya needs the user ID too", () => {
  const onConnect = jest.fn();
  setup(meta("shoonya"), { onConnect });
  fireEvent.change(screen.getByLabelText("Client ID"), { target: { value: "FA12345_U" } });
  fireEvent.change(screen.getByLabelText("Secret"), { target: { value: "abcdef12345" } });
  fireEvent.click(screen.getByRole("button", { name: "Connect Shoonya" }));
  expect(onConnect).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("Shoonya user ID"), { target: { value: "FA12345" } });
  fireEvent.click(screen.getByRole("button", { name: "Connect Shoonya" }));
  expect(onConnect).toHaveBeenCalledWith({ key: "FA12345_U", secret: "abcdef12345", uid: "FA12345" });
});

test("Kotak's reconnect screen asks for today's TOTP and MPIN", async () => {
  const onReconnect = jest.fn(() => Promise.resolve());
  render(<BrokerSetup brokers={{ kotak: meta("kotak") }} broker={meta("kotak")} hasKey error="" onChoose={() => {}} onConnect={jest.fn()} onReconnect={onReconnect} onForget={() => {}} brand={null} />);
  fireEvent.change(screen.getByLabelText(/^TOTP/), { target: { value: "12a3456" } });
  fireEvent.change(screen.getByLabelText(/^MPIN/), { target: { value: "1234" } });
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Reconnect Kotak Neo" })); });
  expect(onReconnect).toHaveBeenCalledWith({ totp: "123456", mpin: "1234" });
});
