import type { GameRules, ItemId } from "@copilot/core";

export const COINS: ItemId = 995;

/**
 * Items the Grand Exchange doesn't tax.
 * Source: https://oldschool.runescape.wiki/w/Grand_Exchange#Exempt_from_tax (30 Dec 2026).
 * The wiki lists "Energy potion" without a dose, so all four are included.
 */
export const TAX_EXEMPT: ReadonlySet<ItemId> = new Set([
  13190, // Old school bond
  3008, 3010, 3012, 3014, // Energy potion (4) to (1)
  // Low level combat: bronze, iron and steel arrows and darts, mind rune
  882, 884, 886, 806, 807, 808, 558,
  // Low level food
  365, // Bass
  2309, // Bread
  1891, // Cake
  2140, // Cooked chicken
  2142, // Cooked meat
  347, // Herring
  379, // Lobster
  355, // Mackerel
  2327, // Meat pie
  351, // Pike
  329, // Salmon
  315, // Shrimps
  361, // Tuna
  // Teleports
  8011, // Ardougne
  8010, // Camelot
  28824, // Civitas illa fortis
  8009, // Falador
  28790, // Kourend castle
  8008, // Lumbridge
  8013, // House
  8007, // Varrock
  3853, // Games necklace(8)
  2552, // Ring of dueling(8)
  // Tools
  1755, // Chisel
  5325, // Gardening trowel
  1785, // Glassblowing pipe
  2347, // Hammer
  1733, // Needle
  233, // Pestle and mortar
  5341, // Rake
  8794, // Saw
  5329, // Secateurs
  5343, // Seed dibber
  1735, // Shears
  952, // Spade
  5331, // Watering can
]);

const TAX_CAP = 5_000_000;

export const osrsRules: GameRules = {
  gameId: "osrs",
  tickSeconds: 0.6,
  currency: COINS,
  // 2% rounded down, so anything under 50 gp pays nothing.
  taxPerItem: (item, price) =>
    TAX_EXEMPT.has(item) ? 0 : Math.min(TAX_CAP, Math.floor(price / 50)),
};
