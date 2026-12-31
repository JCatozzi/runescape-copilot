import { expect, it } from "vitest";
import { supplyWarnings } from "./supply.ts";
import type { MarketItem, Profit } from "./types.ts";

const profit: Profit = {
  cost: 0, revenue: 0, tax: 0, profitPerAction: 0, actionsPerHour: 100, profitPerHour: 0, xpPerHour: 0,
  lines: [
    { side: "uses", item: 1, quantity: 1, price: 1 },
    { side: "uses", item: 2, quantity: 2, price: 1 },
    { side: "makes", item: 3, quantity: 1, price: 1 },
  ],
};
const item = (id: number, buyLimit: number | null, dailyVolume: number | null): [number, MarketItem] =>
  [id, { id, name: `${id}`, high: 1, low: 1, buyLimit, dailyVolume }];

it("stays quiet when there's plenty to trade", () => {
  expect(supplyWarnings(profit, new Map([item(1, 400, 1000), item(2, 800, 2000), item(3, 1, 1000)]))).toEqual([]);
});

it("reports the tightest buy limit and every thinly traded item", () => {
  expect(supplyWarnings(profit, new Map([item(1, 300, null), item(2, 200, 5000), item(3, 1, 999)]))).toEqual([
    { kind: "buy-limit", item: 2, minutes: 60 },
    { kind: "low-volume", item: 3, perHour: 100, dailyVolume: 999 },
  ]);
});
