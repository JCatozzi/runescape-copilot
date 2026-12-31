import type { ItemId, ItemName, MarketItem, MarketResponse } from "@copilot/core";
import { useEffect, useState } from "react";

const API = "/api/osrs";
const REFRESH = 60_000;

export interface Market {
  items: ReadonlyMap<ItemId, MarketItem>;
  updatedAt: number | null;
  /** The last try failed. Older prices may still be showing. */
  failed: boolean;
}

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, signal ? { signal } : {});
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  return response.json() as Promise<T>;
}

/** Live prices for these items, refreshed every minute while the page is visible. */
export function useMarket(ids: ItemId[]): Market {
  const [market, setMarket] = useState<Market>({ items: new Map(), updatedAt: null, failed: false });
  const key = [...new Set(ids)].sort((a, b) => a - b).join(",");
  useEffect(() => {
    if (!key) return;
    const stop = new AbortController();
    const load = async () => {
      if (document.hidden) return;
      try {
        const data = await getJson<MarketResponse>(`${API}/market?ids=${key}`, stop.signal);
        if (stop.signal.aborted) return;
        setMarket({ items: new Map(data.items.map((i) => [i.id, i])), updatedAt: data.updatedAt, failed: false });
      } catch {
        if (!stop.signal.aborted) setMarket((m) => ({ ...m, failed: true }));
      }
    };
    void load();
    const timer = setInterval(load, REFRESH);
    document.addEventListener("visibilitychange", load);
    return () => {
      stop.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
    };
  }, [key]);
  return market;
}

let names: Promise<ItemName[]> | undefined;
/** Item names, loaded the first time the custom form opens. */
export function loadNames(): Promise<ItemName[]> {
  names ??= getJson<ItemName[]>(`${API}/items`).catch((error: unknown) => {
    names = undefined;
    throw error;
  });
  return names;
}
