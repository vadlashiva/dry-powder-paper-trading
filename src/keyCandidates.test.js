import { keyCandidates, keyProblem } from "./brokerSetup";

test("a paste with the Angel API key and Secret Key offers the short key, not the UUID", () => {
  const raw = "paperrally.in  Ab12Cd34  3f2a9c1e-1b2c-4d5e-8f90-a1b2c3d4e5f6  Active";
  const picks = keyCandidates("angel", raw);
  expect(picks[0]).toBe("Ab12Cd34");
  expect(picks).not.toContain("3f2a9c1e-1b2c-4d5e-8f90-a1b2c3d4e5f6");
});

test("FYERS candidates keep the -100 App ID whole", () => {
  const picks = keyCandidates("fyers", "App ID XB12ABCD9Z-100 Secret K7QP2MZX1A").filter((c) => !keyProblem("fyers", c));
  expect(picks).toEqual(["XB12ABCD9Z-100"]);
});
