import { describe, expect, it } from "vitest";
import { calculate } from "./calculate.ts";
import type { Activity, GameRules, Prices, Profit, Setup } from "./types.ts";

// A made-up game, so these tests prove core doesn't depend on OSRS.
const rules: GameRules = {
  gameId: "test",
  tickSeconds: 1,
  currency: 0,
  taxPerItem: (_item, price) => Math.floor(price * 0.1),
};

const activity: Activity = {
  id: "craft",
  gameId: "test",
  name: "Craft",
  skill: "Crafting",
  level: 1,
  xpPerAction: 5,
  unit: "craft",
  inputs: [{ item: 1, quantity: 2 }, { item: 0, quantity: 3 }],
  outputs: [{ item: 2, quantity: 1 }],
  ways: [
    { id: "slow", name: "Slow", intensity: "afk", ticksPerAction: 10 },
    { id: "fast", name: "Fast", intensity: "intense", ticksPerAction: 5 },
  ],
  options: [
    {
      id: "bag",
      name: "Bag",
      choices: [
        { id: "none", name: "None" },
        { id: "bag", name: "Bag", actionsPerTrip: 20, addInputs: [{ item: 3, quantity: 1 }] },
      ],
    },
  ],
  trip: { actions: 10, bankTicks: 20 },
  sources: [],
};

const prices: Prices = new Map([
  [1, { high: 12, low: 10 }],
  [2, { high: 110, low: 100 }],
  [3, { high: 7, low: null }],
]);

const run = (setup?: Setup, from = prices): Profit => {
  const result = calculate(activity, from, rules, setup);
  if (!result.ok) throw new Error(result.reason);
  return result.value;
};

describe("calculate", () => {
  it("buys high, sells low and pays tax when trading instantly", () => {
    expect(run()).toMatchObject({ cost: 27, revenue: 100, tax: 10, profitPerAction: 63 });
  });

  it("buys low and sells high when waiting", () => {
    expect(run({ trade: "patient" })).toMatchObject({ cost: 23, revenue: 110, tax: 11, profitPerAction: 76 });
  });

  it("works out speed from ticks, trip size and banking", () => {
    // 10 actions take 100 ticks plus 20 banking: 30 trips an hour.
    expect(run().actionsPerHour).toBeCloseTo(300);
    expect(run().xpPerHour).toBeCloseTo(1500);
    expect(run().profitPerHour).toBeCloseTo(18900);
    expect(run({ way: "fast" }).actionsPerHour).toBeCloseTo(36000 / 70);
  });

  it("applies the chosen option to both items and trip size", () => {
    const value = run({ options: { bag: "bag" } });
    expect(value.cost).toBe(34);
    expect(value.actionsPerHour).toBeCloseTo((3600 / 220) * 20);
  });

  it("uses the player's own speed, but not a faster one than the game allows", () => {
    expect(run({ actionsPerHour: 200 }).profitPerHour).toBe(12600);
    for (const actionsPerHour of [361, 0, -1, Number.NaN]) {
      expect(calculate(activity, prices, rules, { actionsPerHour })).toEqual({
        ok: false,
        reason: "impossible-speed",
        maxActionsPerHour: 360,
      });
    }
  });

  it("reports missing prices instead of treating them as free", () => {
    expect(calculate(activity, new Map([[1, { high: 12, low: 10 }]]), rules)).toEqual({
      ok: false,
      reason: "missing-prices",
      items: [2],
    });
  });

  it("rejects unknown ways, options and games", () => {
    expect(() => run({ way: "nope" })).toThrow();
    expect(() => run({ options: { nope: "x" } })).toThrow();
    expect(() => run({ options: { bag: "nope" } })).toThrow();
    expect(() => calculate(activity, prices, { ...rules, gameId: "other" })).toThrow();
  });
});
