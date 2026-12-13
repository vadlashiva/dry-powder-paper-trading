// @ts-nocheck
import "@testing-library/jest-dom";
import { render, screen, fireEvent } from "@testing-library/react";
import { BrokerSetup, AccountQuestion } from "./brokerSetup";

jest.mock("./growth", () => ({ track: jest.fn(() => Promise.resolve()) }));
const angel = { id: "angel", name: "Angel One", site: "https://smartapi.angelone.in/", needsSecret: false, keyLabel: "SmartAPI key", api: {} };

beforeEach(() => localStorage.clear());

test("with one-tap, 'Yes' logs in with Angel One and the own-key route stays available", () => {
  const onYes = jest.fn();
  const onOwnKey = jest.fn();
  render(<AccountQuestion brand={null} onYes={onYes} onOther={() => {}} onBack={() => {}} onPractice={() => {}} oneTap onOwnKey={onOwnKey} />);
  expect(screen.getByText(/No app to create, no key to copy/)).toBeInTheDocument();
  fireEvent.click(screen.getByText("Yes, log in with Angel One"));
  expect(onYes).toHaveBeenCalled();
  fireEvent.click(screen.getByText("Use my own SmartAPI key instead"));
  expect(onOwnKey).toHaveBeenCalled();
});

test("without one-tap the question is unchanged", () => {
  render(<AccountQuestion brand={null} onYes={() => {}} onOther={() => {}} onBack={() => {}} onPractice={() => {}} />);
  expect(screen.getByText("Yes, I have Angel One")).toBeInTheDocument();
  expect(screen.queryByText("Use my own SmartAPI key instead")).not.toBeInTheDocument();
});

test("a first-time one-tap user sees a login screen, not a reconnect screen", () => {
  const onReconnect = jest.fn();
  render(<BrokerSetup brokers={{ angel }} broker={angel} hasKey firstLogin error="" onChoose={() => {}} onConnect={() => {}} onReconnect={onReconnect} onForget={() => {}} onPreview={undefined} onPractice={() => {}} onOwnKey={() => {}} brand={null} />);
  expect(screen.getByRole("heading", { name: "Log in with Angel One" })).toBeInTheDocument();
  expect(screen.queryByText(/logins end each day/)).not.toBeInTheDocument();
  expect(screen.getByText("Practise now with a simulated market")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Log in with Angel One" }));
  expect(onReconnect).toHaveBeenCalled();
});

test("a returning user still sees Reconnect", () => {
  render(<BrokerSetup brokers={{ angel }} broker={angel} hasKey error="" onChoose={() => {}} onConnect={() => {}} onReconnect={() => {}} onForget={() => {}} onPreview={undefined} brand={null} />);
  expect(screen.getByRole("heading", { name: "Reconnect Angel One" })).toBeInTheDocument();
});

describe("PaperRally's own app key", () => {
  const OLD = process.env.REACT_APP_ANGEL_APP_KEY;
  afterEach(() => { process.env.REACT_APP_ANGEL_APP_KEY = OLD; jest.resetModules(); });

  test("is used for the login link, but doesn't make a new user look connected to Angel One", () => {
    process.env.REACT_APP_ANGEL_APP_KEY = "AppKey12";
    jest.isolateModules(() => {
      const a = require("./angel");
      const b = require("./brokers");
      expect(a.oneTapAvailable()).toBe(true);
      expect(a.usesAppKey()).toBe(true);
      expect(a.loginUrl()).toContain("api_key=AppKey12");
      expect(b.activeBroker()).toBeNull();
    });
  });

  test("a saved own key wins over the app key", () => {
    process.env.REACT_APP_ANGEL_APP_KEY = "AppKey12";
    localStorage.setItem("pr_angel_key", "MyOwnKey9");
    jest.isolateModules(() => {
      const a = require("./angel");
      const b = require("./brokers");
      expect(a.usesAppKey()).toBe(false);
      expect(a.loginUrl()).toContain("api_key=MyOwnKey9");
      expect(b.activeBroker()?.id).toBe("angel");
    });
  });

  test("without it, one-tap is off", () => {
    delete process.env.REACT_APP_ANGEL_APP_KEY;
    jest.isolateModules(() => {
      expect(require("./angel").oneTapAvailable()).toBe(false);
    });
  });
});
