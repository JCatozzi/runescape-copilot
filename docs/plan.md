# Plan

Last updated: 30 December 2026

## What we're building

A fully customizable OSRS helper. It shows how profitable activities are at current Grand Exchange prices, and people pick skills and how they like to play (AFK, 1-tick, 2-tick and so on). It's for the owner and friends first, then everyone.

## Decided by the user

- OSRS only at first, built so RS3 or new games can be added later.
- Monorepo that will hold a server, web app, iOS app and Android app.
- The web app is the first release and must work well on phones. Expo apps for iOS and Android come after friends have used it.
- **Stack:** TypeScript, pnpm workspaces, Turborepo, Hono on Node, Postgres with Drizzle, React with Vite and Tailwind, Better Auth, Expo, Zod, Vitest. Confirmed 30 December 2026.
- Accounts with saved preferences. Sign in with Google and email, plus Apple on iOS.
- A dashboard of favourite activities, including custom ones, showing profit per cast and per hour at any moment.
- The first ten mockups were rejected.
- The tab for making your own activity is called "Custom", with a one-line explanation.

## Proposed, not confirmed

- **Layout:** `apps/server`, `apps/web`, `apps/mobile`, `packages/core` (works for any game), `packages/games/osrs`. `core` never imports a specific game. Items, methods, prices and preferences all carry a game ID, and so do routes (`/osrs/...`).
- **Design direction:** `design/mockups/client.html`, an OSRS-style game client. The user asked for changes to it but hasn't explicitly approved it.
- Offer Apple sign-in on the web too, so iPhone users aren't locked out there.
- Start with Magic and Fletching, then Cooking. Leave gathering skills until later because rates depend on level and gear.

## Data sources (tested 29 December 2026)

| Data | Source |
|---|---|
| Live prices, volume, history | `https://prices.runescape.wiki/api/v1/osrs/` (`latest`, `5m`, `1h`, `24h`, `timeseries`) |
| Item names, buy limits, alch values | `mapping` on the same API |
| Recipes: materials, XP, level, ticks | Wiki `api.php?action=bucket`, `recipe` bucket, 8,093 rows |
| Money-making methods, rates, intensity | `money_making_guide` bucket, 661 rows |
| Spells | `infobox_spell` bucket (listed, not queried yet) |
| Player levels | Jagex hiscores `index_lite.json?player=` |
| Efficient XP rates | Wise Old Man `/v2/efficiency/rates` (no Fletching) |

- Send a descriptive User-Agent, fetch all prices in one request, and cache on our server.
- Wiki content is CC BY-NC-SA 3.0. Ask the wiki team before charging or running ads.
- RS3 isn't on the live price API. `api.weirdgloop.org` has a single guide price.
- No source measures popularity. Idea: rank by what our own users pick.

## How activities should work

An activity has **ways to do it** (autocast, manual, 2-tick) and **options** (gear). Each option changes one of:

1. items used or made
2. items per trip
3. speed

Work out hourly rates from ticks per action, items per trip and banking time. Don't store one fixed rate per combination. A tick is 0.6 s, so N ticks can't beat 6000 / N actions an hour; use that to reject impossible rates.

The engine in `packages/core` works this way. Leave out options that change profit by less than about 5%.

**Filling the list:** import recipes and guides automatically, draft the different ways from wiki text with source links, have a person check each one, then let users enter their own speed.

**Profit:** 2% GE tax per item, rounded down, none on items under 50 gp, capped at 5m per item. Tax rules and the exempt list came from the wiki on 30 December 2026 and are in `packages/games/osrs`. Recheck before launch.

### Worked example: Plank Make

- Level 86 Magic, 90 XP. Uses 1 log, 2 astral runes, 1 nature rune, 15 earth runes (free with a staff) and a coin fee (1,050 for mahogany).
- Autocast: 6 ticks, up to 1,000 an hour, about 940 realistic.
- Manual: 3 ticks, up to about 1,850 an hour.
- Mahogany made about 460 gp per cast on 29 December 2026.
- **Sawmill vouchers:** 2 planks per log if there's room. A voucher cost about 4,400 gp on 30 December 2026, so buying them loses about 1,950 gp per mahogany cast. Rosewood is the exception: about +400 gp with a voucher, -630 without.
- **Plank sack:** holds 28 planks, not logs. Its value here is making room for voucher planks.
- **Log basket:** leave out. Estimated 0 to 4% per hour at a bank, needs the sack, and doesn't help with vouchers.
- Magic Imbue (82) and Vengeance (94) can be cast between planks for extra XP.

## Web app status

Working on 30 December 2026: live prices, favourites, Plank Make for 7 woods with ways, vouchers and own speed, custom activities, buy limit and trade volume warnings. Saved in the browser only. No accounts, database or hosting yet. Custom activities can be deleted but not edited.

## Mockup status

`client.html` needs `mock.js`, `mock.css`, `world.js` and an internet connection. Prices are live.

- Hourly speeds are placeholders. Plank Make uses 1,600, which matches neither way of casting.
- Sign-in is fake, and favourites are saved only in the browser.
- Preferences still shows old Fletching options that do nothing here.
- Custom activities can't be edited, or deleted from the Activities list.

## Next steps

1. Add the rest of the Magic list with speeds and source links, for the user to check.
2. Get feedback on the first web version, then deploy it. Set `PRICE_USER_AGENT` to something with contact details first.
3. Accounts: Google and email sign-in, synced preferences.
4. Friends use it, then add more skills, then build the mobile apps.

## Open questions

- Does the first web version, based on `client.html`, look right?
- How many ticks does emptying the plank sack add when banking? The code guesses 2.
- Which Plank Make setup does the user use?
