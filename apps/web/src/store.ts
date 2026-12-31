import type { Activity, Setup, TradeMode } from "@copilot/core";
import { plankMake } from "@copilot/osrs";
import { useEffect, useState } from "react";

export type Order = "mine" | "hour" | "action";
/** What a player has picked for one activity. Trading mode is shared by all. */
export type SavedSetup = Omit<Setup, "trade">;

export interface Saved {
  favourites: string[];
  setups: Record<string, SavedSetup>;
  custom: Activity[];
  trade: TradeMode;
  order: Order;
}

export const builtIn: Activity[] = plankMake;

const KEY = "copilot-osrs-v1";
const defaults: Saved = {
  favourites: ["plank-make-mahogany", "plank-make-camphor", "plank-make-rosewood"],
  setups: { "plank-make-rosewood": { way: "manual", options: { vouchers: "vouchers-sack" } } },
  custom: [],
  trade: "instant",
  order: "mine",
};

const isObject = (x: unknown): x is Record<string, unknown> =>
  typeof x === "object" && x !== null && !Array.isArray(x);

const isAmounts = (x: unknown): boolean =>
  Array.isArray(x) &&
  x.every((a) => isObject(a) && Number.isInteger(a.item) && typeof a.quantity === "number" && a.quantity > 0);

const isCustom = (x: unknown): boolean => {
  if (!isObject(x)) return false;
  const way: unknown = Array.isArray(x.ways) ? x.ways[0] : undefined;
  return (
    typeof x.id === "string" && typeof x.name === "string" && typeof x.unit === "string" &&
    x.gameId === "osrs" && Array.isArray(x.options) && x.options.length === 0 &&
    isObject(way) && typeof way.ticksPerAction === "number" && way.ticksPerAction > 0 &&
    isAmounts(x.inputs) && isAmounts(x.outputs)
  );
};

/** Drops picks that no longer exist, so an app update can't break saved favourites. */
export function cleanSetup(activity: Activity, saved: unknown): SavedSetup {
  if (!isObject(saved)) return {};
  const setup: SavedSetup = {};
  const way = activity.ways.find((w) => w.id === saved.way);
  if (way) setup.way = way.id;
  if (typeof saved.actionsPerHour === "number") setup.actionsPerHour = saved.actionsPerHour;
  const picked = isObject(saved.options) ? saved.options : {};
  const options: Record<string, string> = {};
  for (const option of activity.options) {
    const choice = option.choices.find((c) => c.id === picked[option.id]);
    if (choice) options[option.id] = choice.id;
  }
  if (Object.keys(options).length > 0) setup.options = options;
  return setup;
}

export function parseSaved(text: string | null): Saved {
  let raw: unknown;
  try {
    raw = JSON.parse(text ?? "null");
  } catch {
    raw = null;
  }
  if (!isObject(raw)) return defaults;
  const custom = (Array.isArray(raw.custom) ? raw.custom.filter(isCustom) : []) as Activity[];
  const all = [...builtIn, ...custom];
  const savedSetups = isObject(raw.setups) ? raw.setups : {};
  return {
    favourites: Array.isArray(raw.favourites)
      ? [...new Set(raw.favourites.filter((id): id is string => all.some((a) => a.id === id)))]
      : defaults.favourites,
    setups: Object.fromEntries(all.map((a) => [a.id, cleanSetup(a, savedSetups[a.id])])),
    custom,
    trade: raw.trade === "patient" ? "patient" : "instant",
    order: raw.order === "hour" || raw.order === "action" ? raw.order : "mine",
  };
}

/** Saved in this browser until there are accounts. */
export function useSaved() {
  const [saved, setSaved] = useState<Saved>(() => {
    try {
      return parseSaved(localStorage.getItem(KEY));
    } catch {
      return defaults; // Storage is blocked.
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(saved));
    } catch {
      // Still works, just isn't remembered.
    }
  }, [saved]);
  return [saved, setSaved] as const;
}
