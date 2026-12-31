import type { ItemId, MarketItem, Profit } from "./types.ts";

export type SupplyWarning =
  /** You run out of what you can buy before the 4-hour limit resets. */
  | { kind: "buy-limit"; item: ItemId; minutes: number }
  /** An hour of this is a big share of all trades, so the price may not hold. */
  | { kind: "low-volume"; item: ItemId; perHour: number; dailyVolume: number };

const LIMIT_HOURS = 4;
/** Our own rule of thumb: warn when one hour needs over 10% of a day's trades. */
const VOLUME_SHARE = 0.1;

export function supplyWarnings(
  profit: Profit,
  market: ReadonlyMap<ItemId, MarketItem>,
): SupplyWarning[] {
  const warnings: SupplyWarning[] = [];
  let tightest: { item: ItemId; hours: number } | undefined;
  for (const line of profit.lines) {
    const info = market.get(line.item);
    if (!info) continue; // currency
    const perHour = line.quantity * profit.actionsPerHour;
    if (line.side === "uses" && info.buyLimit !== null) {
      const hours = info.buyLimit / perHour;
      if (hours < LIMIT_HOURS && (!tightest || hours < tightest.hours)) {
        tightest = { item: line.item, hours };
      }
    }
    if (info.dailyVolume !== null && perHour > info.dailyVolume * VOLUME_SHARE) {
      warnings.push({ kind: "low-volume", item: line.item, perHour, dailyVolume: info.dailyVolume });
    }
  }
  if (tightest) {
    warnings.unshift({ kind: "buy-limit", item: tightest.item, minutes: tightest.hours * 60 });
  }
  return warnings;
}
