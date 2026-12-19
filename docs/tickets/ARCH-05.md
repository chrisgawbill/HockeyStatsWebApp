# ARCH-05 — Shared code splits by kind: lib, hooks, config, domain

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA (Product Owner picked option A, 2026-12-19; not started)

**Origin:** Front end architecture review, Product Owner picks of 2026-12-19,
gap 5 ("lib/ is an 83-file mix of plumbing, hooks, data tables and hockey rules", option A).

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

**Goal:** Each shared folder has one plain rule, so the next agent knows where new
code goes: `lib/` plumbing with no hockey words, `hooks/` shared React hooks,
`config/` data tables and settings, `domain/` pure hockey rules.

**Dependencies:** [ARCH-02](ARCH-02.md) (zones extended to the new folders); after [ARCH-03](ARCH-03.md) and [ARCH-04](ARCH-04.md) so fewer imports move twice.

**Read:** `react/src/lib/` (all files), `react/tsconfig.json`, `eslint.config.js`, the rules page.

**Product Owner checkpoint:** approve the file-by-file table (step 1) before anything moves, including
where the app-wide contexts (`LeagueContext`, `ThemeContext`) go.

**Decisions:**

- 2026-12-19, Product Owner: option A, split by kind into `lib`, `hooks`,
  `config` and `domain`.

**Scope:**

- Folder rules (written on the rules page and enforced by lint zones):
  - `lib/`: plumbing with no hockey words (`apiClient`, `auth/`,
    `serviceWorker`, `joinClassNames`, `sharePage`, `focusInPlace`,
    `holdInView`, `systemBarColor`). Imports only `lib/`.
  - `hooks/`: shared React hooks with no hockey rules (`useMediaQuery`,
    `useMinuteClock`, `useHorizontalSwipe`, `useHasTimePassed`,
    `useLandOnHashSection`, `useThemeColor`). Imports `lib/`, `config/`,
    `domain/`.
  - `config/`: data and settings, lookups only (`teamListData`,
    `ahlTeamListData`, `pwhlTeamListData`, `draftLotteryDates`, `appRoutes`,
    `homeSections`, `favoriteTeamRules`). Imports only `config/`.
  - `domain/`: pure hockey rules, no React, no fetch (`clinchScenario`,
    `clinchScenarioText`, `playoffRace`, `playoffSeries`, `teamDna`,
    `teamForm`, `injuryStatus`, `gamePath`, `gameStatus`, `teamOffSeason`,
    `teamCardMode`, `gameOneCountdown`, `nhlGameId`, `statFormat`, …).
    Imports `config/` and `lib/`.
- Tests move with their files. No `../` imports; no re-export shims.

**Build steps** (each step leaves the checks green and can be its own worker
task; the PR still lands as one commit):

1. Draft the classification table for all 83 files (proposed folder and a
   one-line reason); the Product Owner approves it.
2. Move `config/` files (fewest dependencies first), rewrite imports with a
   script, run the checks.
3. Move `domain/`, then `hooks/`, then whatever stays in `lib/`, running the
   checks after each.
4. Extend the lint zones to the four folders and their allowed directions.
5. Update the rules page directory tree and the feature READMEs' paths.

**Exclusions:** no code changes inside the moved files beyond import paths.

**Acceptance:**

- `lib/` holds no hockey-domain file; every file is in the folder the
  approved table names, with its test beside it.
- The lint zones enforce the folder directions; checks pass; no behavior
  change.

**Verify:** repo checks, `pnpm lint:imports`; a full `qa/` run unchanged.

**Evidence:** none yet.

**Release follow-ups:** none yet.
