# ARCH-05 — Shared code splits by kind: lib, hooks, config, domain

Delivery rules: [development workflow](../agent-development.md).

**Status:** ACTIVE (started 2026-12-19; implementation done, PR open for Spotter and Product Owner review and merge)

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
- 2026-12-19, Product Owner: approved the file-by-file table below (step 1)
  and these placements:
  - `LeagueContext` and `ThemeContext` go to `hooks/`: features read them, so
    not `app/`; `LeagueContext` needs `config/league`, so not `lib/`.
    `auth/` (with `AuthContext`) stays whole in `lib/`.
  - `pwhlMock` stays in `lib/` because `apiClient` loads it; its named lint
    exception also allows it to read `config/pwhlTeamListData`.
  - `league` goes to `config/`, its remembered-league storage helpers
    included: the config tables need its `League` type and `config/` imports
    only `config/`; splitting it would change code.
  - `genAIHandler` moves into `lib/` unchanged; nothing imports it, and
    deleting it is a later cleanup.

**Approved table** (57 source files; 34 tests move with their file; the
ticket's count of 83 predates later files):

| Folder | Files | Why |
| --- | --- | --- |
| `lib/` (18) | `apiClient`; `auth/` (`AuthContext`, `authApi`, `discordAuth`, `googleCredential`, `signInProviders`); `serviceWorker`, `installPrompt`, `displayMode`; `joinClassNames`, `focusInPlace`, `holdInView`, `systemBarColor`; `sharePage`; `dateFormat`; `themeSchedule`; `genAIHandler`; `pwhlMock` | Plumbing with no hockey rules: fetch, sign-in, browser and DOM helpers, generic dates, light or dark by hour; `pwhlMock` is the named exception |
| `hooks/` (9) | `useMediaQuery`, `useMinuteClock`, `useHorizontalSwipe`, `useHasTimePassed`, `useLandOnHashSection`, `useThemeColor`, `statsVersion`, `LeagueContext`, `ThemeContext` | Shared React hooks and the app-wide contexts |
| `config/` (8) | `teamListData`, `ahlTeamListData`, `pwhlTeamListData`, `draftLotteryDates`, `appRoutes`, `homeSections`, `favoriteTeamRules`, `league` | Data tables and settings |
| `domain/` (22) | `clinchScenario`, `clinchScenarioText`, `playoffRace`, `playoffSeries`; `teamDna`, `teamForm`, `teamOffSeason`, `teamCardMode`; `gamePath`, `gameStatus`, `gameOneCountdown`, `nhlGameId`; `injuryStatus`, `injuryIcon`; `statFormat`, `positionName`, `playerHeadshot`; `comparePath`, `favoriteCategory`; `teamColor`, `teamLogo`, `teamScheme` | Pure hockey rules and lookups; `teamScheme` imports React's `CSSProperties` type only, no runtime React |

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

**Evidence:** (branch `feature/shared-code-split`, based on `8b05bc2`)

- Moves done by a script in the ticket's order (config, domain, hooks) with
  `git mv`, rewriting each quoted `@/lib/<file>` specifier (imports,
  `vi.mock`, dynamic `import()`); the checks ran green after each step. No
  code changed inside a moved file; the only other source edits are six
  import statements Prettier rewrapped onto several lines because the longer
  path passed the line width, and one comment's path.
- Repo checks from `react/`: `pnpm tsc` PASS, `pnpm test` PASS (102 files,
  614 tests, the same as main), `pnpm format:check` PASS, `pnpm build` PASS,
  `pnpm lint` PASS (0 errors, 111 warnings), `pnpm lint:imports` PASS (111,
  baseline 111). The baseline stays: no bad import was added or removed.
- Lint zones: one per shared folder in `react/eslint.config.js`. A probe with
  a bad import in each folder raised all 8 expected warnings (`lib/` to
  `domain`, `hooks`, `config`, `components`; `config/` to `lib`, `domain`;
  `domain/` to `hooks`; `hooks/` to `components`), the allowed directions
  raised none, and `pwhlMock`'s `config/` read raised none. Probe removed.
- No behavior change: `pnpm build` on main `8b05bc2` and on this branch gives
  a byte-identical `dist/` (65 asset files, `diff -r` clean). PASS.
- Docs: the rules page gains the shared-folders table, layer line, lint text
  and directory tree; feature and `app/` READMEs, one code comment and the
  Read lists of ARCH-06 and ARCH-08 point at the new paths. Closed tickets
  and design docs keep the paths they were written with.
- `qa/` full run: NOT RUN here; it runs under Spotter on the pushed branch.

**Release follow-ups:** none yet.
