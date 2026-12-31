import { calculate, type Prices, type Profit, type Setup } from "@copilot/core";
import { describe, expect, it } from "vitest";
import { osrsRules, plankMake } from "./index.ts";

// Real prices from 30 December 2026.
const prices: Prices = new Map([
  [6332, { high: 57, low: 55 }], // Mahogany logs
  [8782, { high: 2050, low: 2030 }], // Mahogany plank
  [32910, { high: 390, low: 367 }], // Rosewood logs
  [31438, { high: 5795, low: 5546 }], // Rosewood plank
  [9075, { high: 143, low: 138 }], // Astral rune
  [561, { high: 141, low: 137 }], // Nature rune
  [28628, { high: 4400, low: 4301 }], // Sawmill voucher
]);

const run = (wood: string, setup?: Setup): Profit => {
  const activity = plankMake.find((a) => a.id === `plank-make-${wood}`);
  if (!activity) throw new Error(`no ${wood}`);
  const result = calculate(activity, prices, osrsRules, setup);
  if (!result.ok) throw new Error(result.reason);
  return result.value;
};

describe("Grand Exchange tax", () => {
  const tax = osrsRules.taxPerItem;
  it("is 2% rounded down, capped, with exemptions", () => {
    expect(tax(8782, 49)).toBe(0);
    expect(tax(8782, 50)).toBe(1);
    expect(tax(8782, 99)).toBe(1);
    expect(tax(8782, 1_000_000_000)).toBe(5_000_000);
    expect(tax(13190, 15_000_000)).toBe(0);
    expect(tax(379, 100)).toBe(0);
  });
});

describe("Plank Make", () => {
  it("makes 456 gp per mahogany cast", () => {
    // 2030 - 40 tax - 57 log - 286 astral - 141 nature - 1050 fee
    expect(run("mahogany").profitPerAction).toBe(456);
  });

  it("matches the wiki's hourly rates within 5%", () => {
    const manual = run("mahogany", { way: "manual" }).actionsPerHour;
    expect(Math.abs(manual - 1850) / 1850).toBeLessThan(0.05);
    // Wiki: 85,000 XP an hour on autocast.
    expect(Math.abs(run("mahogany").xpPerHour - 85_000) / 85_000).toBeLessThan(0.05);
  });

  it("shows vouchers losing money on mahogany but paying off on rosewood", () => {
    const vouchers = { options: { vouchers: "vouchers-sack" } };
    expect(run("mahogany", vouchers).profitPerAction).toBeLessThan(0);
    expect(run("rosewood").profitPerAction).toBeLessThan(0);
    expect(run("rosewood", vouchers).profitPerAction).toBeGreaterThan(0);
  });

  it("is faster with a plank sack when using vouchers", () => {
    const speed = (vouchers: string) => run("rosewood", { options: { vouchers } }).actionsPerHour;
    expect(speed("vouchers-sack")).toBeGreaterThan(speed("vouchers"));
  });
});
