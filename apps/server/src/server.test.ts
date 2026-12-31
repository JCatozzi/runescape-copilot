import { describe, expect, it, vi } from "vitest";
import { createApp } from "./app.ts";
import { cached } from "./cache.ts";

describe("cached", () => {
  it("shares one request, then refreshes after the ttl", async () => {
    let time = 0;
    const load = vi.fn(async () => time);
    const get = cached(load, { ttl: 100, now: () => time });
    await Promise.all([get(), get()]);
    expect(load).toHaveBeenCalledTimes(1);
    time = 100;
    expect(await get()).toEqual({ value: 100, updatedAt: 100 });
  });

  it("serves the old value when a refresh fails, and waits before retrying", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    let time = 0;
    let broken = false;
    const load = vi.fn(async () => {
      if (broken) throw new Error("down");
      return "good";
    });
    const get = cached(load, { ttl: 100, retry: 50, now: () => time });
    await get();
    broken = true;
    time = 100;
    expect(await get()).toEqual({ value: "good", updatedAt: 0 });
    time = 120;
    await get();
    expect(load).toHaveBeenCalledTimes(2);
    time = 150;
    await get();
    expect(load).toHaveBeenCalledTimes(3);
  });
});

describe("API", () => {
  const replies: Record<string, unknown> = {
    mapping: [{ id: 1, name: "Log", limit: 100 }, { id: 2, name: "Plank" }, { id: 3, name: "Rare" }],
    latest: { data: { 1: { high: 10, low: 9 }, 2: { high: 20, low: null } } },
    "24h": { data: { 1: { highPriceVolume: 5, lowPriceVolume: 6 } } },
  };
  const app = createApp(async (url) => replies[url.split("/").pop() ?? ""]);

  it("returns prices, limits and volume for the items asked for", async () => {
    const response = await app.request("/api/osrs/market?ids=1,3");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      updatedAt: expect.any(Number),
      items: [
        { id: 1, name: "Log", buyLimit: 100, high: 10, low: 9, dailyVolume: 11 },
        { id: 3, name: "Rare", buyLimit: null, high: null, low: null, dailyVolume: 0 },
      ],
    });
  });

  it("rejects bad requests", async () => {
    for (const ids of ["", "x", "1,", "1;2"]) {
      expect((await app.request(`/api/osrs/market?ids=${ids}`)).status).toBe(400);
    }
    expect((await app.request("/api/rs4/market?ids=1")).status).toBe(404);
  });

  it("says so when the wiki is down", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const down = createApp(async () => { throw new Error("down"); });
    expect((await down.request("/api/osrs/market?ids=1")).status).toBe(502);
  });
});
