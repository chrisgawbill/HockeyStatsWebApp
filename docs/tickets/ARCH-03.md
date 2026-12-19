# ARCH-03 — Shared code takes features as slots from app/

Delivery rules: [development workflow](../agent-development.md).

**Status:** DONE (started 2026-12-19; merged in
[PR #183](https://github.com/chrisgawbill/HockeyStatsWebApp/pull/183), `4fd3013`)

**Origin:** Front end architecture review, Product Owner picks of 2026-12-19,
gap 4 ("Shared code imports features, which points the arrows backwards", option A).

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

**Goal:** Shared components stay generic: `app/` passes feature pieces into them as
slots or props, so the header and other shared parts no longer pull features
in, and can be reused and tested on their own.

**Dependencies:** [ARCH-02](ARCH-02.md) (to watch the shared-to-feature count fall).

**Read:** `components/AccountCorner.tsx`, `components/PageHeader.tsx`, `components/SeasonSelector.tsx`, `components/useHeaderSearch.ts`, `lib/pwhlMock.ts`, `app/App.tsx`, the callers of `SeasonSelector`.

**Product Owner checkpoint:** confirm the one exception: `lib/pwhlMock.ts` imports feature DTO types and
stays as is (gap 8 left as is, 2026-12-19); it is named in the lint config as
the only allowed shared-to-feature import.

**Decisions:**

- 2026-12-19, Product Owner: option A, pass features in as slots from
  `app/`.
- 2026-12-19, Product Owner: gap 8 (the PWHL mock in the HTTP client) left as
  is.
- 2026-12-19, Product Owner (checkpoint): `lib/pwhlMock.ts` confirmed as the
  one exception, and its test `lib/pwhlMock.test.ts` is allowed with it (it
  checks the mock against the DTOs it fakes). Both are named in
  `react/eslint.config.js`; they still may not import `app/`.
- 2026-12-19, Product Owner: the header gets its feature pieces through a
  shared slots context (`components/HeaderSlots`) that `app/AppHeaderSlots`
  fills, not a header in an `app/` layout route. Twelve feature pages render
  `PageHeader` and features cannot import `app/`, so the scope's
  `app/AppHeader.tsx` became `app/AppHeaderSlots.tsx`; pages are unchanged.
- 2026-12-19, PM (routine implementation choices):
  - `PageHeader` reads the slots and passes them on as props
    (`AccountCorner notifications`, `useHeaderSearch(games)`), so only
    `PageHeader` knows about the context.
  - `useHeaderSearch` takes a `HeaderSearchGame` shape (the five fields it
    reads); the schedule's `ScheduledGame` satisfies it.
  - `lib/teamDna.test.ts` and `lib/teamForm.test.ts` use the lib's own input
    types (`TeamDnaLeagueTeam`, `TeamFormGame`) instead of feature types.
  - The recent-season count (10) moves from `SeasonSelector`'s default to
    `LeaguesPage`, its only caller.

**Scope:**

- `AccountCorner` takes a `notifications` slot; a new `app/AppHeader.tsx`
  composes `PageHeader` with `<NotificationBell />` from
  `after-action-reports`. Pages render the app header the same way they do
  today (same props, same look).
- `useHeaderSearch` takes the searchable games (and anything else it reads
  from `schedule`) as an argument; `app/` passes them in from the schedule
  feature.
- `SeasonSelector` becomes props-driven (current season, season options,
  `onChange`, labels); its callers pass the season state in.
- `lib/pwhlMock.ts` stays; the lint config allows it by name with a comment
  pointing at the gap 8 decision.

**Build steps** (each step leaves the checks green and can be its own worker
task; the PR still lands as one commit):

1. `AccountCorner` slot plus `app/AppHeader.tsx`; move the bell wiring there.
2. `useHeaderSearch` takes its games as input; wire it from `app/`.
3. `SeasonSelector` takes props; update each caller.
4. Allow `lib/pwhlMock.ts` by name in the lint zones; lower the
   `lint:imports` baseline.
5. Update the rules page and the `app/` README.

**Exclusions:** no change to what the header, search or season picker show or do.

**Acceptance:**

- No file in `components/` or `lib/` imports from `features/` or `app/`,
  except `lib/pwhlMock.ts`.
- The header, bell, search and season picker look and work as before
  (screenshots at 375 and 1280, light and dark, unchanged).
- The `lint:imports` baseline is lower by the removed imports.

**Verify:** repo checks, `pnpm lint:imports`; `qa/` specs for the header, search, bell and season picker (sign-in, push-settings, share, league-toggle, leagues-page) unchanged and passing; before/after header screenshots.

**Evidence:** (branch `feature/shared-header-slots`, based on `7d2de07`)

- Repo checks from `react/`: `pnpm tsc` PASS, `pnpm test` PASS (100 files,
  612 tests), `pnpm format:check` PASS, `pnpm build` PASS, `pnpm lint` PASS
  (0 errors, 111 warnings), `pnpm lint:imports` PASS (111, baseline 111).
- Baseline 128 → 111: the 17 shared-to-feature imports are gone (4 removed
  from components, 2 from lib tests, 11 in `pwhlMock` allowed by name); the
  111 left are the feature-to-feature imports for later tickets.
  `eslint src/components src/lib` reports nothing.
- Guard (scratch edit, not committed): a feature import added to
  `components/LoadingState.tsx` and an `app/` import added to
  `lib/pwhlMock.ts` are both reported ("Shared code imports no feature and
  nothing from app/").
- Header screenshots, before (main `7d2de07`) and after, Home and Leagues at
  375 and 1280, light and dark, signed out and signed in (bell and avatar),
  plus the 1280 search dropdown with a team and a schedule game ("bos"):
  16 of 18 byte-identical. The other two (1280 light, signed out) differ in
  10 and 114 pixels and differ the same way between two runs of main, so
  render noise, not this change. PASS.
- `qa/` specs (sign-in, push-settings, share, league-toggle, leagues-page):
  NOT RUN here; they run under Spotter on the pushed branch.
- Spotter: pending on the pushed branch.

**Release follow-ups:** none yet.
