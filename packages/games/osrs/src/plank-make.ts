import type { Activity, ItemId } from "@copilot/core";
import { COINS } from "./rules.ts";

const NATURE_RUNE = 561;
const ASTRAL_RUNE = 9075;
const SAWMILL_VOUCHER = 28628;

const woods: { id: string; name: string; log: ItemId; plank: ItemId; fee: number }[] = [
  { id: "normal", name: "normal", log: 1511, plank: 960, fee: 70 },
  { id: "oak", name: "oak", log: 1521, plank: 8778, fee: 175 },
  { id: "teak", name: "teak", log: 6333, plank: 8780, fee: 350 },
  { id: "mahogany", name: "mahogany", log: 6332, plank: 8782, fee: 1050 },
  { id: "camphor", name: "camphor", log: 32904, plank: 31432, fee: 1750 },
  { id: "ironwood", name: "ironwood", log: 32907, plank: 31435, fee: 3500 },
  { id: "rosewood", name: "rosewood", log: 32910, plank: 31438, fee: 5250 },
];

/**
 * Assumes an earth staff (free earth runes) and a rune pouch.
 *
 * Trip sizes, from 28 slots:
 * - Normal: pouch and coins leave 26 logs.
 * - Vouchers: they take a slot, leaving 25. Each log becomes 2 planks, so 12 logs.
 * - Vouchers and plank sack: 24 slots, plus 28 planks in the sack, so 24 logs.
 *
 * Banking time of 6 ticks is fitted to the wiki's rates: it gives about 1,857
 * casts an hour manually (wiki: 1,850) and 963 on autocast (wiki: 940 to 1,000).
 * The 2 extra ticks to empty the sack are our estimate, with no source yet.
 */
export const plankMake: Activity[] = woods.map((wood) => ({
  id: `plank-make-${wood.id}`,
  gameId: "osrs",
  name: `Plank Make: ${wood.name}`,
  skill: "Magic",
  level: 86,
  xpPerAction: 90,
  unit: "cast",
  inputs: [
    { item: wood.log, quantity: 1 },
    { item: ASTRAL_RUNE, quantity: 2 },
    { item: NATURE_RUNE, quantity: 1 },
    { item: COINS, quantity: wood.fee },
  ],
  outputs: [{ item: wood.plank, quantity: 1 }],
  ways: [
    { id: "autocast", name: "Autocast", intensity: "afk", ticksPerAction: 6 },
    { id: "manual", name: "Manual", intensity: "intense", ticksPerAction: 3 },
  ],
  options: [
    {
      id: "vouchers",
      name: "Sawmill vouchers",
      choices: [
        { id: "none", name: "No vouchers" },
        {
          id: "vouchers",
          name: "Vouchers",
          addInputs: [{ item: SAWMILL_VOUCHER, quantity: 1 }],
          addOutputs: [{ item: wood.plank, quantity: 1 }],
          actionsPerTrip: 12,
        },
        {
          id: "vouchers-sack",
          name: "Vouchers and plank sack",
          addInputs: [{ item: SAWMILL_VOUCHER, quantity: 1 }],
          addOutputs: [{ item: wood.plank, quantity: 1 }],
          actionsPerTrip: 24,
          extraBankTicks: 2,
        },
      ],
    },
  ],
  trip: { actions: 26, bankTicks: 6 },
  sources: [
    "https://oldschool.runescape.wiki/w/Plank_Make",
    "https://oldschool.runescape.wiki/w/Sawmill_voucher",
    "https://oldschool.runescape.wiki/w/Plank_sack",
  ],
}));
