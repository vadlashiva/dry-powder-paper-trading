// @ts-nocheck
import "@testing-library/jest-dom";
import { render, screen, fireEvent } from "@testing-library/react";
import { BrokerSetup } from "./brokerSetup";

jest.mock("./growth", () => ({ track: jest.fn(() => Promise.resolve()) }));
const angel = { id: "angel", name: "Angel One", site: "https://smartapi.angelone.in/", needsSecret: false, keyLabel: "SmartAPI key", api: {} };
const setup = (props = {}) => render(<BrokerSetup brokers={{ angel }} broker={angel} hasKey={false} error="" onChoose={() => {}} onConnect={jest.fn()} onReconnect={() => {}} onForget={() => {}} onPreview={jest.fn()} brand={null} {...props} />);

beforeEach(() => localStorage.clear());

test("opening the API site moves straight on to step 2", () => {
  setup();
  expect(screen.getByRole("button", { name: "Next" })).not.toBeDisabled();
  fireEvent.click(screen.getByText("Open Angel One API site"));
  expect(screen.getByText("Step 2 of 3")).toBeInTheDocument();
});

test("'Already logged in' also moves on to step 2", () => {
  setup();
  fireEvent.click(screen.getByText("I'm already logged in there"));
  expect(screen.getByText("Step 2 of 3")).toBeInTheDocument();
});

test("the step is remembered after leaving the page", () => {
  const { unmount } = setup();
  fireEvent.click(screen.getByText("Open Angel One API site"));
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  expect(screen.getByText("Step 3 of 3")).toBeInTheDocument();
  unmount();
  setup();
  expect(screen.getByText("Step 3 of 3")).toBeInTheDocument();
});

test("someone saved on the old step 4 lands on the new key step", () => {
  localStorage.setItem("pr_setup_step_angel", "4");
  setup();
  expect(screen.getByText("Step 3 of 3")).toBeInTheDocument();
  expect(screen.getByLabelText("SmartAPI key")).toBeInTheDocument();
});

test("a paste with words around the key keeps just the key", () => {
  const { cleanKey } = require("./brokerSetup");
  expect(cleanKey("API Key aB3dEf9h (copy)")).toBe("aB3dEf9h");
  expect(cleanKey("aB3dEf9h.")).toBe("aB3dEf9h");
  expect(cleanKey("paperrally.in aB3dEf9h")).toBe("aB3dEf9h");
  expect(cleanKey(" XB12ABCD9Z-100 ")).toBe("XB12ABCD9Z-100");
});

test("step 3: Connect is disabled and help shows until a key is pasted", () => {
  localStorage.setItem("pr_setup_step_angel", "3");
  localStorage.setItem("pr_setup_site_angel", "1");
  const onConnect = jest.fn();
  setup({ onConnect });
  const connect = screen.getByRole("button", { name: "Connect Angel One" });
  expect(connect).toBeDisabled();
  expect(screen.getByText("No key yet?")).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("SmartAPI key"), { target: { value: "  aB3dEf9h " } });
  expect(connect).not.toBeDisabled();
  expect(screen.queryByText("No key yet?")).toBeNull();
  fireEvent.click(connect);
  expect(onConnect).toHaveBeenCalledWith({ key: "aB3dEf9h", secret: "" });
  expect(localStorage.getItem("pr_setup_step_angel")).toBeNull();
});

test("'Start again' returns to step 1", () => {
  localStorage.setItem("pr_setup_step_angel", "3");
  setup();
  fireEvent.click(screen.getByText("Start again from Step 1"));
  expect(screen.getByText("Step 1 of 3")).toBeInTheDocument();
});

test("the first question offers the practice market", () => {
  const { AccountQuestion } = require("./brokerSetup");
  const onPractice = jest.fn();
  render(<AccountQuestion brand={null} onYes={() => {}} onOther={() => {}} onBack={() => {}} onPractice={onPractice} />);
  fireEvent.click(screen.getByText("Practise now with a simulated market"));
  expect(onPractice).toHaveBeenCalledWith("question");
  fireEvent.click(screen.getByText("No, not yet"));
  fireEvent.click(screen.getByText("Practise now with a simulated market"));
  expect(onPractice).toHaveBeenLastCalledWith("no_account");
});

const fyers = { id: "fyers", name: "FYERS", site: "https://fyers.in/web/api-dashboard/user-apps", needsSecret: true, keyLabel: "App ID", api: {} };
const setupF = (props = {}) => render(<BrokerSetup brokers={{ fyers }} broker={fyers} hasKey={false} error="" onChoose={() => {}} onConnect={jest.fn()} onReconnect={() => {}} onForget={() => {}} onPreview={jest.fn()} brand={null} {...props} />);

test("FYERS steps are FYERS-specific", () => {
  setupF();
  expect(screen.getByText(/log in with your FYERS client ID, PIN/)).toBeInTheDocument();
  fireEvent.click(screen.getByText("Open FYERS API site"));
  expect(screen.getByText(/non-trading app/)).toBeInTheDocument();
  expect(screen.getByText(/tick only the data ones/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  expect(screen.getByText(/ends in -100/)).toBeInTheDocument();
  expect(screen.getByLabelText("App ID")).toBeInTheDocument();
});

test("FYERS step 3 catches a client ID, a missing -100 and swapped boxes", () => {
  localStorage.setItem("pr_setup_step_fyers", "3");
  localStorage.setItem("pr_setup_site_fyers", "1");
  const onConnect = jest.fn();
  setupF({ onConnect });
  const connect = screen.getByRole("button", { name: "Connect FYERS" });
  const appId = screen.getByLabelText("App ID");
  const secret = screen.getByLabelText("Secret ID");

  fireEvent.change(appId, { target: { value: "XS35850" } });
  fireEvent.change(secret, { target: { value: "AB12CD34EF" } });
  fireEvent.click(connect);
  expect(screen.getByRole("alert")).toHaveTextContent("That's your FYERS client ID");

  fireEvent.change(appId, { target: { value: "XB12ABCD9Z" } });
  fireEvent.click(connect);
  expect(screen.getByRole("alert")).toHaveTextContent("ends in -100");

  fireEvent.change(appId, { target: { value: "AB12CD34EF" } });
  fireEvent.change(secret, { target: { value: "XB12ABCD9Z-100" } });
  fireEvent.click(connect);
  expect(screen.getByRole("alert")).toHaveTextContent("look swapped");
  expect(onConnect).not.toHaveBeenCalled();

  fireEvent.change(appId, { target: { value: " XB12ABCD9Z-100 " } });
  fireEvent.change(secret, { target: { value: "AB12CD34EF" } });
  expect(screen.getByText("✓ Looks like a FYERS App ID.")).toBeInTheDocument();
  fireEvent.click(connect);
  expect(onConnect).toHaveBeenCalledWith({ key: "XB12ABCD9Z-100", secret: "AB12CD34EF" });
});

test("FYERS help lists the FYERS problems", () => {
  localStorage.setItem("pr_setup_step_fyers", "3");
  setupF();
  expect(screen.getByText(/FYERS logins end at 6:30 AM/)).toBeInTheDocument();
});

test("the first question has a FYERS button", () => {
  const { AccountQuestion } = require("./brokerSetup");
  const onFyers = jest.fn();
  render(<AccountQuestion brand={null} onYes={() => {}} onOther={() => {}} onBack={() => {}} onPractice={() => {}} onFyers={onFyers} />);
  fireEvent.click(screen.getByText("I have FYERS"));
  expect(onFyers).toHaveBeenCalled();
});

test("pasting the Step 2 Redirect URL or App Name instead of the key explains what happened", () => {
  localStorage.setItem("pr_setup_step_angel", "3");
  const onConnect = jest.fn();
  setup({ onConnect });
  const box = screen.getByLabelText("SmartAPI key");
  fireEvent.change(box, { target: { value: "https://paperrally.in/" } });
  expect(screen.getByRole("alert")).toHaveTextContent("you copied in Step 2");
  expect(screen.getByRole("alert")).toHaveTextContent("API Key");
  fireEvent.click(screen.getByRole("button", { name: "Connect Angel One" }));
  expect(onConnect).not.toHaveBeenCalled();
  fireEvent.change(box, { target: { value: "paperrally.in" } });
  expect(screen.getByRole("alert")).toHaveTextContent("you copied in Step 2");
  fireEvent.change(box, { target: { value: "someone@gmail.com" } });
  expect(screen.getByRole("alert")).toHaveTextContent("email address");
  fireEvent.change(box, { target: { value: "aB3dEf9h" } });
  expect(screen.queryByRole("alert")).toBeNull();
});
