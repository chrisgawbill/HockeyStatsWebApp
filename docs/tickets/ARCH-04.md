# ARCH-04 — Favorite teams become their own feature

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA (Product Owner picked option A, 2026-12-19; not started)

**Origin:** Front end architecture review, Product Owner picks of 2026-12-19,
gap 2 ("Favorite teams live inside the After Action Reports feature", option A).

**How the work is built (Product Owner):**

- **Reusable components by design.** Configuration is passed in as props or
  config; nothing league-, team- or host-specific is hard-coded in shared code.
- **CSS modules only, no inline styling.** One exception: a `style` prop may
  set a CSS custom property whose value comes from data or a runtime
  measurement (team colors, measured heights), read by the module.
- **No spaghetti code.** Follow [code conventions](../code-conventions.md):
  small named functions, one-directional data flow, no reaching across layers.
- **Behavior does not change** unless the ticket says so: the same unit tests
  and `qa/` specs pass before and after.
- **Delivery:** its own PR, one squashed commit authored as Chris, with no AI
  or co-author lines; the Product Owner merges.

**Goal:** Favorite teams (the list, stars, fan tiers, primary team, limits and trim
notes) live in `features/favorite-teams`, built like `favorite-players`.
After Action Reports shrinks to reports, alerts and push, and reads favorites
like every other feature.

**Dependencies:** [ARCH-02](ARCH-02.md); after [ARCH-03](ARCH-03.md) (the bell slot) so the moves do not collide.

**Read:** `features/after-action-reports/` (context, api, types, utils, `FavoriteTeamButton`, `usePrimaryTeamOption`), `features/favorite-players/` (the shape to copy), `lib/favoriteTeamRules.ts`, `app/index.tsx` (providers).

**Product Owner checkpoint:** decide where per-team push mutes live: with the favorite (recommended, it
is a field of `FavoriteTeam`) or with reports.

**Decisions:**

- 2026-12-19, Product Owner: option A, extract a favorite-teams feature.

**Scope:**

- New `features/favorite-teams/` with `api/` (fetch, add, remove, tier and
  label, primary, trim notice dismiss), `hooks/FavoriteTeamsContext.tsx`
  (`FavoriteTeamsProvider`, `useFavoriteTeams`), `types/` (`FavoriteTeam`,
  `TrimNotice`, `FavoriteTeamsSnapshot`, the limit error), `utils/`
  (`favoriteTeamLimit`, `favoriteTeamUpdates`), `components/`
  (`FavoriteTeamButton`) and `usePrimaryTeamOption`.
- `AfterActionReportsProvider` keeps reports, read marks, browser alerts and
  the push subscription, and reads favorites through `useFavoriteTeams`.
- `/api/favorites` is fetched by one provider only.
- Every importer (`my-hockey`, `teams`, and the rest) imports from
  `favorite-teams`. No re-export shims left behind.

**Build steps** (each step leaves the checks green and can be its own worker
task; the PR still lands as one commit):

1. Move types and api functions as they are; update imports.
2. Split the context: favorites state and writes into `FavoriteTeamsContext`;
   reports keep the rest and consume it. Mount the new provider above the
   reports provider in `app/`.
3. Move `FavoriteTeamButton`, `usePrimaryTeamOption` and the favorite utils
   with their tests.
4. Update every importer; lower the `lint:imports` baseline.
5. Write the feature README; update the after-action-reports README and the
   rules page.

**Exclusions:** no behavior change; no TanStack Query yet ([ARCH-11](ARCH-11.md)).

**Acceptance:**

- `after-action-reports` holds no favorite-team state, type or component.
- No feature imports favorites from `after-action-reports`.
- Favorites load once per session refresh, as before; stars, tiers, primary,
  limit message and trim notes behave as before.

**Verify:** repo checks, `pnpm lint:imports`; `qa/` favorite-team-card, favorite-team-limit, ahl-favorites, my-hockey-home, push-settings and sign-in specs unchanged and passing.

**Evidence:** none yet.

**Release follow-ups:** none yet.
