/** Shared by every game. Nothing in this package may import a specific game. */

export type ItemId = number;

export interface ItemAmount {
  item: ItemId;
  quantity: number;
}

/** Latest instant-buy (high) and instant-sell (low) prices. */
export interface Price {
  high: number | null;
  low: number | null;
}

export type Prices = ReadonlyMap<ItemId, Price>;

/** instant: take existing offers. patient: place your own and wait. */
export type TradeMode = "instant" | "patient";

export interface GameRules {
  gameId: string;
  tickSeconds: number;
  /** Always worth exactly 1 and never taxed. */
  currency: ItemId;
  /** Tax the seller pays on one item. */
  taxPerItem(item: ItemId, price: number): number;
}

export type Intensity = "afk" | "relaxed" | "intense";

/** How you perform the activity, such as autocast or manual. */
export interface Way {
  id: string;
  name: string;
  intensity: Intensity;
  ticksPerAction: number;
}

/** One pick within an option. It can change items, trip size or speed. */
export interface Choice {
  id: string;
  name: string;
  addInputs?: ItemAmount[];
  addOutputs?: ItemAmount[];
  actionsPerTrip?: number;
  extraBankTicks?: number;
  extraTicksPerAction?: number;
}

/** Gear or supplies the player may have. The first choice is the default. */
export interface ActivityOption {
  id: string;
  name: string;
  choices: [Choice, ...Choice[]];
}

export interface Activity {
  id: string;
  gameId: string;
  name: string;
  skill: string;
  level: number;
  xpPerAction: number;
  /** What one action is called: cast, bow, kill. */
  unit: string;
  inputs: ItemAmount[];
  outputs: ItemAmount[];
  /** The first way is the default. */
  ways: [Way, ...Way[]];
  options: ActivityOption[];
  /** Leave out when the activity never needs a bank. */
  trip?: { actions: number; bankTicks: number };
  /** Where the numbers came from. */
  sources: string[];
}

export interface Setup {
  way?: string;
  /** Option ID to choice ID. */
  options?: Record<string, string>;
  trade?: TradeMode;
  /** The player's own measured speed, replacing the worked-out one. */
  actionsPerHour?: number;
}

export interface Profit {
  cost: number;
  /** Before tax. */
  revenue: number;
  tax: number;
  profitPerAction: number;
  actionsPerHour: number;
  profitPerHour: number;
  xpPerHour: number;
  lines: ProfitLine[];
}

export type Result =
  | { ok: true; value: Profit }
  | { ok: false; reason: "missing-prices"; items: ItemId[] }
  | { ok: false; reason: "impossible-speed"; maxActionsPerHour: number };

/** One line of the profit breakdown. */
export interface ProfitLine {
  side: "uses" | "makes";
  item: ItemId;
  quantity: number;
  /** Price of one item, before tax. */
  price: number;
}

/** What the server knows about an item right now. */
export interface MarketItem extends Price {
  id: ItemId;
  name: string;
  /** How many you can buy every 4 hours. null when unknown. */
  buyLimit: number | null;
  /** Trades in the last 24 hours. null when unknown. */
  dailyVolume: number | null;
}

export interface ItemName {
  id: ItemId;
  name: string;
}

/** Response of GET /api/:game/market. */
export interface MarketResponse {
  /** When the prices were fetched, in milliseconds since 1970. */
  updatedAt: number;
  items: MarketItem[];
}
