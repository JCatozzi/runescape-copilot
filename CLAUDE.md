# runescape-copilot

OSRS money-making and skilling helper. Read `docs/plan.md` before starting work: it has the decisions, research and next steps. Update it when something is decided.

- `packages/core` is the profit engine and must never import a game. `packages/games/osrs` holds OSRS rules and activities. `apps/server` caches live prices. `apps/web` is the website. Run both with `pnpm dev`.
- The design starting point is `design/mockups/client.html`.
- Run `pnpm check` (types, tests and build) before committing.
- Separate what the user decided from what was only proposed. The plan marks which is which.
- Don't use Jagex artwork. Don't build anything that plays the game for the user.
