# runescape-copilot

Shows what OSRS skilling methods make per cast and per hour at live Grand Exchange prices. Early version: Plank Make and your own custom activities.

## Run it

Needs Node 26 and pnpm 12.

```
pnpm install
pnpm dev
```

Then open http://localhost:5173.

`pnpm check` runs the type checks, tests and build.

## Layout

- `apps/server`: fetches and caches live prices
- `apps/web`: the website
- `packages/core`: profit calculations, for any game
- `packages/games/osrs`: OSRS rules, activities and price source

Prices come from the [OSRS Wiki](https://oldschool.runescape.wiki/w/RuneScape:Real-time_Prices). Not affiliated with Jagex.
