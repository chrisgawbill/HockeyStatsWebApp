# ARCH-04 — Favorite teams become their own feature

Delivery rules: [development workflow](../agent-development.md).

**Status:** ACTIVE (started 2026-12-19; implementation done, PR open for Spotter and Product Owner review and merge)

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
- 2026-12-19, Product Owner (checkpoint): per-team push mutes live with the
  favorite. `pushMuted`, the push-mute API call and `setTeamPushMuted` are in
  `favorite-teams`, as favorite players keep theirs.
- 2026-12-19, PM: After Action Reports reads favorites through `app/`, not
  by importing `useFavoriteTeams`, so no new feature-to-feature import joins
  the exceptions list. `app/ReportsProvider` passes `teamListRevision`
  (raised on each saved follow or unfollow) to `AfterActionReportsProvider`,
  which refreshes the inbox when it changes. `app/AppHeaderSlots` passes the
  favorites and `setTeamPushMuted` to `NotificationBell` as `teams` and
  `onTeamPushMutedChange`.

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

**Evidence:** (branch `feature/favorite-teams-feature`, based on `7cfdc70`)

- Repo checks from `react/`: `pnpm tsc` PASS, `pnpm test` PASS (102 files,
  614 tests; main has 100 files and 612 tests: the favorites API tests moved
  to `favorite-teams`, and the mixed teams-and-players league test became one
  test file per feature with the same assertions), `pnpm format:check` PASS,
  `pnpm build` PASS, `pnpm lint` PASS (0 errors, 111 warnings),
  `pnpm lint:imports` PASS (111, baseline 111).
- Baseline stays at 111. One bad import is gone: the favorites league test
  imported `favorite-players`; each half now lives in its own feature. One is
  added: `my-hockey` `MyHockeyPage` reads favorites from `favorite-teams` and
  reports from `after-action-reports`, two features where there was one.
  Every other favorite importer moved from `after-action-reports` to
  `favorite-teams` one for one. Pairs: 28 → 29 (`my-hockey` →
  `favorite-teams` added; `teams` → `after-action-reports` became
  `teams` → `favorite-teams`).
- Browser check on main `7cfdc70` and this branch, run here against the
  built app with a faked API (signed in, TOR and LAV favorites, one report):
  `GET /api/favorites` once per load on both; the open bell panel's text is the
  same and its screenshots are byte-identical; following Ottawa on its team
  page sends `PUT /api/favorites/OTT`, then `GET /api/after-action-reports`,
  and the star becomes the category menu on both. Only difference: the
  favorites and reports requests on load now go out in the other order, at
  the same moment. PASS.
- Known timing difference: the star stays disabled while its save runs. It
  used to stay disabled through the reports refetch as well; it now turns
  back on once the favorite is saved, and the inbox refetch follows at once.
- `qa/` specs (favorite-team-card, favorite-team-limit, ahl-favorites,
  my-hockey-home, push-settings, sign-in): NOT RUN here; they run under
  Spotter on the pushed branch.
- Spotter: pending on the pushed branch.

**Release follow-ups:** none yet.
