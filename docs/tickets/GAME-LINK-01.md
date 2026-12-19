# GAME-LINK-01 — Game links open the game in its own league

Delivery rules: [development workflow](../agent-development.md).

**Status:** ACTIVE (started by the Product Owner 2026-12-19: "Build the game
link fix").

**Goal:** A game opened from home, a report, a notification, search or the
matchup page loads as a game of its own league, whatever league the visitor
last picked on the Leagues page, and that pick stays.

**Dependencies:** [HOME-HUB-04](HOME-HUB-04.md) (home shows NHL games
whichever league is picked, which exposed the bug).

**Read:** `lib/gamePath.ts`, `lib/LeagueContext.tsx`, `app/App.tsx` game
route, `app/GamePreviewRedirect.tsx`; game links in `my-hockey`,
`favorite-players` (weekly report), `after-action-reports` (bell, alerts,
push), `matchup` `PuckDropStatus`, `components/useHeaderSearch.ts`;
`public/sw.js`.

**Product Owner checkpoint:** none; the fix keeps every page's look.

**Decisions:**

- 2026-12-19, Product Owner ("Build the game link fix"): game links carry
  their own league, so the game page loads that league without changing the
  league remembered on the Leagues page.
- 2026-12-19, implementation: the link names the league in its own query key,
  `?gameLeague=<league>` (`GAME_LEAGUE_PARAM`), always, NHL included, so a
  shared link opens the right league on any device. The app's `?league=`
  still means the app's league and is left alone. The game page shows the
  named league through `LeagueScope`, which changes neither the app's league
  nor the remembered one.
- 2026-12-19, implementation: weekly report game links used `?league=ahl`,
  which switched the app to the AHL; they now name the league with
  `?gameLeague=` like every other game link, so opening an AHL game from the
  report no longer changes the visitor's league.

**Scope:**

- `lib/gamePath.ts`: `GAME_LEAGUE_PARAM`, `getGamePagePath(gameId, league)`,
  `readGameLeague(search)`, `MATCHUP_LEAGUE`; `getGamePath` takes the league
  from every caller (no default).
- `lib/LeagueContext.tsx` `LeagueScope`; `game-detail` `GameLeagueScope`
  around the game page; `GamePreviewRedirect` skips its season-list check
  when the link names another league than the list's.
- Every game link passes its source's league as config: the card's team
  league, the feed's `FEED_LEAGUE`, `AFTER_ACTION_REPORT_LEAGUE` (bell,
  browser alert, push message and `public/sw.js`), `MATCHUP_LEAGUE`, the
  weekly report entry's league, and the shown league for schedule, team
  schedule strip and search.

**Exclusions:** no change to which leagues home or the feed show; no change to
links that are not game links.

**Acceptance:**

- With the AHL picked on the Leagues page, tapping an NHL game on home opens
  it as an NHL game (no "Game data unavailable"), and the Leagues page still
  shows the AHL afterwards.
- `#/game/<id>?gameLeague=nhl` opens the NHL game on a device that last
  picked the AHL.
- AHL game links from the weekly report open the AHL game.

**Verify:** `lib/gamePath.test.ts` (link builder and reader);
`serviceWorker.test.ts` (push opens the game with its league);
`qa/game-link-league.spec.mjs` "GAME-LINK-01 Verify:" tests; the weekly
report specs' link checks.

**Evidence:**

- Branch `claude/game-link-league` from main de46554.
- Repo checks (`react/`): `pnpm tsc` PASS; `pnpm test` PASS (100 files, 612
  tests); `pnpm format:check` PASS; `pnpm build` PASS; coverage 90.8%
  statements.
- Browser specs in a local Playwright stand-in for Spotter (synthetic routes,
  no recorded fixtures): `game-link-league` 2 of 2 PASS, and both FAIL on main
  (the game opens with `?league=ahl` and shows "Game data unavailable").
  With `game-shots`, `game-player-links`, `my-hockey-home`,
  `favorite-team-card`, `league-toggle`, `share`, the weekly report,
  `push-settings`, `team-page-injuries` and `matchup` specs: all PASS but the
  two known stand-in failures, TEAMCARD-10's Game 1 countdown (fails the same
  way on main) and AHL-01 standings (needs recorded NHL standings).
- Spotter: NOT RUN (skipped by the Product Owner).
- Product Owner acceptance: pending.

**Release follow-ups:** after deploy, open an NHL game from home with the AHL
picked on the Leagues page on the live site (Product Owner).
