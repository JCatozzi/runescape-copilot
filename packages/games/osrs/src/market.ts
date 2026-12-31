import type { MarketItem } from "@copilot/core";
import { z } from "zod";

/** Live prices from the OSRS Wiki. Server only: browsers use our own API. */
const API = "https://prices.runescape.wiki/api/v1/osrs";

const Mapping = z.array(z.object({ id: z.number(), name: z.string(), limit: z.number().optional() }));
const Latest = z.object({
  data: z.record(z.string(), z.object({ high: z.number().nullable(), low: z.number().nullable() })),
});
const Volumes = z.object({
  data: z.record(z.string(), z.object({ highPriceVolume: z.number(), lowPriceVolume: z.number() })),
});

export type GetJson = (url: string) => Promise<unknown>;
export type ItemInfo = Pick<MarketItem, "id" | "name" | "buyLimit">;

export async function fetchItems(getJson: GetJson): Promise<ItemInfo[]> {
  return Mapping.parse(await getJson(`${API}/mapping`)).map(({ id, name, limit }) => ({
    id,
    name,
    buyLimit: limit ?? null,
  }));
}

export async function fetchPrices(
  getJson: GetJson,
): Promise<Map<number, Pick<MarketItem, "high" | "low" | "dailyVolume">>> {
  const [latest, volumes] = await Promise.all([
    getJson(`${API}/latest`).then((x) => Latest.parse(x).data),
    getJson(`${API}/24h`).then((x) => Volumes.parse(x).data),
  ]);
  return new Map(
    Object.entries(latest).map(([id, { high, low }]) => {
      const v = volumes[id];
      return [Number(id), { high, low, dailyVolume: v ? v.highPriceVolume + v.lowPriceVolume : 0 }];
    }),
  );
}
