# ARCH-10 — Live game data and My Hockey move to TanStack Query

Delivery rules: [development workflow](../agent-development.md).

**Status:** ACTIVE (Product Owner picked option A, 2026-12-19; in review)

**Origin:** Front end architecture review, Product Owner picks of 2026-12-19,
gap 3 (continued).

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

**Goal:** Live game detail, play-by-play and My Hockey data poll and refresh through
queries, so intervals stop when a game ends or the tab is hidden without
hand-written timers.

**Dependencies:** [ARCH-08](ARCH-08.md); after [ARCH-09](ARCH-09.md) so shared keys exist.

**Read:** `useGameDetail`, `usePlayByPlay`, `useMyHockeyData`, the `api/` folders of game-detail and my-hockey.

**Product Owner checkpoint:** none.

**Decisions:**

- 2026-12-19, Product Owner: option A, TanStack Query for all server data.
- 2026-12-20, Product Owner: every My Hockey read moves, not only the hooks
  with timers or the hand cache: playoff odds, prospects, young core and young
  core last-10 too, so they also refresh on focus once a minute old and when
  the stats version changes.
- 2026-12-20, Product Owner: a final game's boxscore and play-by-play are
  fetched once and never refetched (`staleTime: 'static'`: no focus,
  reconnect or stats-change refetch); a preview game keeps the shared
  defaults, so a return to the tab can turn it live.
- 2026-12-20, Product Owner: the My Hockey feed is one query polled every
  5 minutes whose queryFn reads each schedule, box score and season-totals
  request through its own key (`client.fetchQuery`), so the cards and the
  feed share them in place of the 60-second hand cache.

**Scope:**

- **One owner per concern.** Server data is fetched, cached, polled and
  refreshed only through TanStack Query with the shared defaults; no
  hand-made caches, timers or visibility listeners for server data remain in
  the migrated code.
- Game detail and play-by-play use `refetchInterval` as a function of the game
  state (live: poll at today's rate; final or scheduled: no poll); hidden tabs
  do not poll.
- My Hockey's 60-second hand cache and its 5-minute poll and refocus become
  query `staleTime`, `refetchInterval` and refetch on focus.

**Build steps** (each step leaves the checks green and can be its own worker
task; the PR still lands as one commit):

1. Game detail.
2. Play-by-play (shot map and story read the same key).
3. My Hockey data hooks.
4. Delete the timers and caches; update READMEs.

**Exclusions:** no change to poll rates or what is shown.

**Acceptance:**

- No `setInterval` or `visibilitychange` code remains in game-detail or
  my-hockey for server data.
- A live game updates at today's rate and stops polling when final; My Hockey
  refreshes on focus and every 5 minutes as before.

**Verify:** repo checks; game-detail, shot map, game-link and my-hockey-home `qa/` specs unchanged and passing, including a live-to-final mock.

**Working decisions (PM, 2026-12-20):**

- The team page reads (page data, line combinations, player season stats,
  injuries), named by no ticket, were already moved to Query by ARCH-09
  (its 2026-12-20 decision); nothing is added here for them.
- Play-by-play polls on the boxscore's status (passed in), as before, so the
  shot views stop with the page; it has one caller (`GameShots`), so the game
  flow and shot map read one key. The game story reads the landing payload.
- Live games also refresh on focus once a minute old (shared defaults); the
  poll rate is unchanged.
- The feed keeps the last feed on screen while a changed favorite reloads
  (`placeholderData: keepPreviousData`), and carries its own `loadedAt`.
- `subscribeToStatsChanges` has no feature caller left; `app/` uses it for
  the one stats-version invalidation.

**Evidence** (2026-12-20):

- `pnpm tsc` PASS; `pnpm test` PASS (117 files, 666 tests, with new tests
  for `gameDetailQueries` (live poll, final frozen, preview not polled,
  NHL-only landing) and `myHockeyQueries` (order-free feed key, 5-minute poll,
  shared schedule key, a failed schedule leaves only its team out));
  `pnpm format:check` PASS; `pnpm build` PASS; `pnpm lint` PASS.
- New `qa/game-shots.spec.mjs` test "ARCH-10 Verify: a live game updates
  every 5 minutes and stops polling once final" (Playwright clock).
- Local run against a preview build with a stand-in for the Spotter module
  (no real signed-in session): `game-shots` all PASS, including the new
  live-to-final test. `game-link-league`, `my-hockey-home`,
  `favorite-team-card` and `home-loading` show the same failing tests on
  main as on this branch, so the change adds no failures there; those are
  NOT RUN for acceptance until Spotter runs them on the pushed branch.

**Release follow-ups:** none yet.
