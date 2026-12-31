import type {
  Activity,
  Choice,
  GameRules,
  ItemAmount,
  ItemId,
  Price,
  Prices,
  ProfitLine,
  Result,
  Setup,
  TradeMode,
  Way,
} from "./types.ts";

const usable = (n: number | null | undefined): number | null =>
  n != null && n > 0 ? n : null;

/** Falls back to the other side of the market when one has no recent trade. */
export function buyPrice(price: Price | undefined, mode: TradeMode): number | null {
  const high = usable(price?.high);
  const low = usable(price?.low);
  return mode === "instant" ? (high ?? low) : (low ?? high);
}

export function sellPrice(price: Price | undefined, mode: TradeMode): number | null {
  return buyPrice(price, mode === "instant" ? "patient" : "instant");
}

function pickWay(activity: Activity, id: string | undefined): Way {
  if (id === undefined) return activity.ways[0];
  const way = activity.ways.find((w) => w.id === id);
  if (!way) throw new Error(`${activity.id} has no way "${id}"`);
  return way;
}

function pickChoices(activity: Activity, picked: Record<string, string>): Choice[] {
  for (const id of Object.keys(picked)) {
    if (!activity.options.some((o) => o.id === id)) {
      throw new Error(`${activity.id} has no option "${id}"`);
    }
  }
  return activity.options.map((option) => {
    const id = picked[option.id];
    if (id === undefined) return option.choices[0];
    const choice = option.choices.find((c) => c.id === id);
    if (!choice) throw new Error(`${activity.id} option ${option.id} has no choice "${id}"`);
    return choice;
  });
}

/** Adds up repeated items, such as the extra plank from a voucher. */
function merge(amounts: ItemAmount[]): ItemAmount[] {
  const totals = new Map<ItemId, number>();
  for (const { item, quantity } of amounts) totals.set(item, (totals.get(item) ?? 0) + quantity);
  return [...totals].map(([item, quantity]) => ({ item, quantity }));
}

/** Profit for one activity, done one particular way, at the given prices. */
export function calculate(
  activity: Activity,
  prices: Prices,
  rules: GameRules,
  setup: Setup = {},
): Result {
  if (activity.gameId !== rules.gameId) {
    throw new Error(`${activity.id} is for ${activity.gameId}, not ${rules.gameId}`);
  }
  const way = pickWay(activity, setup.way);
  const choices = pickChoices(activity, setup.options ?? {});
  const mode = setup.trade ?? "instant";

  const ticksPerAction = choices.reduce(
    (t, c) => t + (c.extraTicksPerAction ?? 0),
    way.ticksPerAction,
  );
  const ticksPerHour = 3600 / rules.tickSeconds;
  const maxActionsPerHour = ticksPerHour / ticksPerAction;

  let actionsPerHour = maxActionsPerHour;
  if (setup.actionsPerHour !== undefined) {
    const own = setup.actionsPerHour;
    if (!(own > 0) || own > maxActionsPerHour) {
      return { ok: false, reason: "impossible-speed", maxActionsPerHour };
    }
    actionsPerHour = own;
  } else if (activity.trip) {
    // When several choices change the trip size, the smallest one limits it.
    const sizes = choices.flatMap((c) => c.actionsPerTrip ?? []);
    const actions = sizes.length > 0 ? Math.min(...sizes) : activity.trip.actions;
    const bank = choices.reduce((t, c) => t + (c.extraBankTicks ?? 0), activity.trip.bankTicks);
    actionsPerHour = (ticksPerHour / (actions * ticksPerAction + bank)) * actions;
  }

  const missing = new Set<ItemId>();
  const priceOf = (item: ItemId, side: typeof buyPrice): number => {
    if (item === rules.currency) return 1;
    const price = side(prices.get(item), mode);
    if (price === null) missing.add(item);
    return price ?? 0;
  };

  const inputs: ItemAmount[] = merge([...activity.inputs, ...choices.flatMap((c) => c.addInputs ?? [])]);
  const outputs: ItemAmount[] = merge([...activity.outputs, ...choices.flatMap((c) => c.addOutputs ?? [])]);

  let cost = 0;
  const lines: ProfitLine[] = [];
  for (const { item, quantity } of inputs) {
    const price = priceOf(item, buyPrice);
    cost += price * quantity;
    lines.push({ side: "uses", item, quantity, price });
  }

  let revenue = 0;
  let tax = 0;
  for (const { item, quantity } of outputs) {
    const price = priceOf(item, sellPrice);
    revenue += price * quantity;
    lines.push({ side: "makes", item, quantity, price });
    if (item !== rules.currency) tax += rules.taxPerItem(item, price) * quantity;
  }

  if (missing.size > 0) return { ok: false, reason: "missing-prices", items: [...missing] };

  const profitPerAction = revenue - tax - cost;
  return {
    ok: true,
    value: {
      cost,
      revenue,
      tax,
      profitPerAction,
      actionsPerHour,
      profitPerHour: profitPerAction * actionsPerHour,
      xpPerHour: activity.xpPerAction * actionsPerHour,
      lines,
    },
  };
}
