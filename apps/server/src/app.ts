import type { ItemName, MarketItem, MarketResponse } from "@copilot/core";
import { fetchItems, fetchPrices, type GetJson } from "@copilot/osrs/market";
import { Hono } from "hono";
import { cached } from "./cache.ts";

const MINUTE = 60_000;
const MAX_IDS = 500;

export function createApp(getJson: GetJson) {
  // Add a line here for each new game.
  const games = new Map([
    [
      "osrs",
      {
        items: cached(() => fetchItems(getJson), { ttl: 24 * 60 * MINUTE }),
        prices: cached(() => fetchPrices(getJson), { ttl: MINUTE }),
      },
    ],
  ]);

  const app = new Hono();

  app.get("/api/health", (c) => c.json({ ok: true }));

  /** Every item name, for the custom activity form. */
  app.get("/api/:game/items", async (c) => {
    const game = games.get(c.req.param("game"));
    if (!game) return c.json({ error: "Unknown game" }, 404);
    const { value } = await game.items();
    c.header("Cache-Control", "public, max-age=3600");
    return c.json(value.map(({ id, name }): ItemName => ({ id, name })));
  });

  /** Live prices for ?ids=1,2,3 */
  app.get("/api/:game/market", async (c) => {
    const game = games.get(c.req.param("game"));
    if (!game) return c.json({ error: "Unknown game" }, 404);
    const raw = c.req.query("ids") ?? "";
    if (!/^\d{1,9}(,\d{1,9})*$/.test(raw)) {
      return c.json({ error: "ids must be item numbers separated by commas" }, 400);
    }
    const ids = new Set(raw.split(",").map(Number));
    if (ids.size > MAX_IDS) return c.json({ error: `Ask for at most ${MAX_IDS} items` }, 400);

    const [items, prices] = await Promise.all([game.items(), game.prices()]);
    const body: MarketResponse = {
      updatedAt: prices.updatedAt,
      items: items.value
        .filter((item) => ids.has(item.id))
        .map((item): MarketItem => ({
          ...item,
          ...(prices.value.get(item.id) ?? { high: null, low: null, dailyVolume: 0 }),
        })),
    };
    return c.json(body);
  });

  app.onError((error, c) => {
    console.error(error);
    return c.json({ error: "Live prices aren't available right now" }, 502);
  });

  return app;
}
