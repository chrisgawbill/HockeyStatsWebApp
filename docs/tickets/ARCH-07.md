# ARCH-07 — Cross-feature imports resolved; import rules become errors

Delivery rules: [development workflow](../agent-development.md).

**Status:** ACTIVE (built 2026-12-19; awaiting Spotter's `qa/` run and the Product Owner's merge)

**Origin:** Front end architecture review, Product Owner picks of 2026-12-19,
gap 1 (finish), together with gaps 2, 4 and 5.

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

**Goal:** Every feature imports only itself and shared code. The lint import
warnings reach zero, the rules switch to errors, and the baseline and the
exceptions sentence in the old architecture doc are gone.

**Dependencies:** [ARCH-03](ARCH-03.md), [ARCH-04](ARCH-04.md), [ARCH-05](ARCH-05.md) (they remove most of the pairs first).

**Read:** `pnpm lint` output, `eslint.config.js`, `lint-import-baseline.json`, the rules page, the feature READMEs.

**Product Owner checkpoint:** approve the per-pair table (step 1): for each feature pair still
importing, the fix pattern, or a named exception that stays.

**Decisions:**

- 2026-12-19, Product Owner: gap 1 option A, ESLint zones; this ticket ends
  the warning phase.
- 2026-12-19, Product Owner: approved the step 1 table: G1 to G4 as drafted;
  G5 option A (named exception, each context file listed); G6 named exception
  ([decision 0007](../decisions/0007-named-cross-feature-exceptions.md)).
- 2026-12-19, PM, within the approved table: G6 is one new module,
  `game-detail/api/liveGameScore.ts` (box score fetch plus clock label), so the
  schedule imports one file and the clock helper stays in `game-detail`
  instead of moving to `domain/gameClock`; `LIVE_POLL_INTERVAL_MS` moved to
  `config/livePolling.ts`. The schedule DTO's move to `domain/` means
  `lib/pwhlMock.ts` and its test now read `domain/` too (same file, same
  reason, added to its allowance).

**Scope:**

Each remaining pair is fixed with one of three patterns:

- **Shared model or rule:** a type or pure function used by several features
  moves to `domain/` (rules), `config/` (tables) or `components/` (generic UI).
  For example season helpers and team types that many features read.
- **Feature UI inside another feature:** the host takes a slot or render prop
  and `app/` (or the page in `app/`) passes the other feature's component in.
  For example `teams` showing schedule and standings pieces, `my-hockey`
  showing reports and player stars, `schedule` linking to game detail.
- **Named exception:** a pair the Product Owner keeps, listed by name in the
  lint config with the reason.

The review's count at the start was 111 imports across these pairs:
`my-hockey` → `after-action-reports` (12), `favorite-players` (10),
`standings` (7), `season` (6), `schedule` (2); `teams` → `schedule` (10),
`favorite-players` (4), `standings` (4), `season` (3), `after-action-reports`,
`my-hockey` (1 each); `game-detail` → `favorite-players` (6), `season` (1);
`matchup` → `schedule` (6), `season`, `teams` (1 each); `favorite-players` →
`teams` (5), `season` (1); `schedule` → `game-detail` (4), `season` (3);
`after-action-reports` → `favorite-players` (4); `draft-lottery` →
`standings` (3); `player-compare` → `favorite-players`, `season` (3 each);
`stat-leaders` → `favorite-players`, `season` (3 each); `standings` →
`season` (3), `schedule` (1). Recount after ARCH-03 to ARCH-05.

**Step 1 recount (2026-12-19, main at `de70c64`, after ARCH-01 to ARCH-06):**
29 pairs, 111 imports (the same totals as the review, but a different mix:
ARCH-04 added `my-hockey` → `favorite-teams` and `teams` → `favorite-teams`).
Per-pair table, approved by the Product Owner on 2026-12-19:

| Group | Pairs (imports) | Pattern | What moves |
| --- | --- | --- | --- |
| G1 Season | `favorite-players`, `game-detail`, `matchup` (1 each), `my-hockey` (6), `player-compare`, `schedule`, `standings`, `stat-leaders`, `teams` (3 each) → `season` = 24 | Shared | `SeasonContext` → `hooks/SeasonContext.tsx`; `seasonHelper` → `domain/season.ts`; the `season` feature folder goes |
| G2 Models and rules | `draft-lottery` → `standings` (3); `teams` → `standings` `StandingsTeam` (2); `my-hockey` → `standings` `clinchStatus` (4); `matchup` → `schedule` `ScheduledGame` (5); `teams` → `schedule` model, DTO, mapper, `hasScore` (9); `schedule` → `game-detail` broadcast type, clock helpers (3); `my-hockey` → `favorite-teams` types (8); `my-hockey`, `game-detail`, `teams`, `after-action-reports` → `favorite-players` types, `weeklyReportTitle` (10); `player-compare`, `stat-leaders` → `playerCardFormat` (3) | Shared | `domain/`: `standingsTeam`, `clinchStatus`, `scheduledGame` (+ schedule DTO and `ConvertContractsToGames`), `gameBroadcast`, `gameClock`, `favoriteTeam`, `favoritePlayer`, `playerCardFormat`; `hasScore` joins `domain/gameStatus` |
| G3 Player star, headshot, stats dialog | `game-detail` (5), `stat-leaders` (2), `player-compare` (1), `teams` (3), `my-hockey` `YoungCore` (1) → `favorite-players`; `favorite-players` → `teams` (5) | Slot | `PlayerHeadshot` → `components/` with a star slot; `teams/PlayerStatsDialog` → `components/`; the per-player stats loader moves into `teams`; `app/` fills a `PlayerSlots` context (star, stats dialog), like `HeaderSlots` |
| G4 Other feature UI | `teams` → `favorite-teams` `FavoriteTeamButton` (1); `my-hockey` → `favorite-players` `FavoritePlayersRow` (1); `teams` → `my-hockey` `useInjuryRows` (1) | Slot | `app/` passes the button and row in; injuries (API, hook, rows) move to `teams`, and `my-hockey` gets its injuries panel from `app/` |
| G5 Data contexts | `my-hockey` → `standings` (3), `schedule` (2), `favorite-teams` (4), `favorite-players` (2), `after-action-reports` (1); `teams` → `standings` (2), `schedule` (1); `matchup` → `schedule` (1), `teams` (1); `standings` → `schedule` (1); `after-action-reports` → `favorite-players` (1) = 19 | Product Owner decision (option A or B) | A: named exception, only each feature's context file (`useX` and its provider), listed in the lint config. B: `app/` reads the contexts and passes data and providers down |
| G6 Live score fetch | `schedule` → `game-detail` `GetGameDetails` (1) | Product Owner decision | Named exception (recommended), or `app/` passes the loader into `ListOfGamesProvider` |

**Build steps** (each step leaves the checks green and can be its own worker
task; the PR still lands as one commit):

1. Recount pairs; draft the per-pair table with the pattern for each; the
   Product Owner approves it.
2. Move shared models and rules (one PR step per target folder), lowering the
   baseline each time.
3. Convert feature-inside-feature UI to slots, page by page.
4. Name the approved exceptions in the lint config.
5. Switch the zones to `error`, delete `lint-import-baseline.json` and the
   `lint:imports` script, keep `pnpm lint` in the repo checks.
6. Update the rules page and the READMEs ("uses" lists).

**Exclusions:** no behavior or look changes.

**Acceptance:**

- `pnpm lint` passes with the zones at `error` and no import warnings.
- The only cross-feature imports are the approved, named exceptions.
- All checks and the full `qa/` run pass.

**Verify:** repo checks, `pnpm lint`; full `qa/` run; screenshots only if a page moved its pieces (375 and 1280, light and dark, unchanged).

**Evidence:**

- Import errors: 111 → 0 (G1 and G2 → 42, G3 and G4 → 25, of which 20 became
  named exceptions; the 2 `pwhlMock` `domain/` reads were added to its
  allowance). Zones are `error`; `lint-import-baseline.json`,
  `scripts/lint-import-baseline.mjs` and `lint:imports` are gone. A probe
  confirmed that another file of an excepted feature (`teams` →
  `schedule/api/scheduleApi`) and an unlisted pair (`draft-lottery` →
  `ScheduleContext`) are still errors.
- `pnpm tsc` PASS, `pnpm test` PASS (624 tests; the `weeklyReportTitle` check
  moved to `domain/favoritePlayer.test.ts`), `pnpm format:check` PASS,
  `pnpm lint` PASS, `pnpm build` PASS.
- Bundle: the home and team routes stay lazy chunks (`MyHockeyRoute`,
  `TeamRoute`, same sizes); the entry chunk grows by 15.6 kB (5.2 kB gzip),
  because `app/AppPlayerSlots` loads the favorite star and the stats dialog
  with the app shell instead of with each page. Lazy-loading the dialog was
  tried and reverted: without precaching it would add a fetch on first open.
- Full `qa/` run: NOT RUN here (no API access in this environment); for Spotter.
- Screenshots: not needed, no page moved its pieces on screen.

**Release follow-ups:** none yet.
