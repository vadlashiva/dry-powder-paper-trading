import { welcomeBackFrom, challengeFor, DAILY_CHALLENGES } from "./returnHooks";

test("welcome back shows only on a later day for someone who has traded", () => {
  expect(welcomeBackFrom({ day: "2026-12-11", equity: 1000000, trades: 3 }, "2026-12-13")).toEqual({ prevDay: "2026-12-11", prevEquity: 1000000 });
  expect(welcomeBackFrom({ day: "2026-12-13", equity: 1000000, trades: 3 }, "2026-12-13")).toBeNull();
  expect(welcomeBackFrom({ day: "2026-12-11", equity: 1000000, trades: 0 }, "2026-12-13")).toBeNull();
  expect(welcomeBackFrom(null, "2026-12-13")).toBeNull();
});

test("the daily challenge is the same all day and changes day to day", () => {
  expect(challengeFor("2026-12-13")).toBe(challengeFor("2026-12-13"));
  expect(challengeFor("2026-12-13")).not.toBe(challengeFor("2026-12-14"));
  expect(DAILY_CHALLENGES).toContain(challengeFor("2027-03-01"));
});
