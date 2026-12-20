# ARCH-09 — Read-only league data moves to TanStack Query

Delivery rules: [development workflow](../agent-development.md).

**Status:** ACTIVE (started 2026-12-20; built, awaiting Spotter and Product Owner merge)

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

**Goal:** Standings, stat leaders, team lists, seasons, draft lottery, player compare
and diagnostics read through queries, so their contexts hold UI state only.

**Dependencies:** [ARCH-08](ARCH-08.md).

**Read:** the ARCH-08 convention; `StandingsContext`, `StatLeadersContext`, `ListOfTeamsContext`, `SeasonContext`, the `api/` folders of standings, stat-leaders, teams, season, draft-lottery, player-compare and diagnostics.

**Product Owner checkpoint:** none.

**Decisions:**

- 2026-12-19, Product Owner: option A, TanStack Query for all server data.
- 2026-12-20, Product Owner: the team page reads (season data, line
  combinations, the player stats dialog, injuries), named by no ticket, move
  here too.
- 2026-12-20, Product Owner: contexts left holding only data are removed.
  The team list and stat leaders providers go; `teams/hooks/ListOfTeamsContext.tsx`
  becomes `teams/hooks/useListOfTeams.ts` (the matchup named exception now
  names that file; same exception). `StandingsContext.tsx` keeps only the
  league home's other-league cards pin (`StandingsLeagueScope`).
- 2026-12-20, Product Owner: a shared `lib/queryLoadState.ts` decides every
  migrated section's loading and error state, the schedule included: a failed
  load shows loading again while Try again (or a return to the tab) retries.
- 2026-12-20, Product Owner: accepted the differences that come with Query
  (below), and diagnostics as a snapshot fetched on unlock and Refresh only.

**Scope:**

- **One owner per concern.** Server data is fetched, cached, polled and
  refreshed only through TanStack Query with the shared defaults; no
  hand-made caches, timers or visibility listeners for server data remain in
  the migrated code.
- Each feature gets `<feature>Queries.ts`; its context keeps UI state (selected
  season, sort, league) or is removed when nothing is left but data.
- Try again buttons call `refetch`.
- Shared data (seasons, team lists) is read with the same key everywhere, so
  it is fetched once.

**Build steps** (each step leaves the checks green and can be its own worker
task; the PR still lands as one commit):

1. Seasons and team lists (used by many features).
2. Standings and draft lottery.
3. Stat leaders and player compare.
4. Diagnostics.
5. Remove emptied contexts and providers; update READMEs.

**Exclusions:** no live polling (ARCH-10); no writes (ARCH-11).

**Acceptance:**

- None of these features keep a hand cache, `useEffect` fetch or
  visibility listener for server data.
- Pages load and recover from errors as before; seasons and team lists are
  requested once per key.

**Verify:** repo checks; standings, leaders, compare, leagues-page and draft `qa/` specs unchanged and passing.

**Working decisions (PM, 2026-12-20):**

- Seasons have no endpoint: `SeasonContext` is URL state only, so step 1 is
  the team list alone, and `SeasonContext` stays as it is.
- Standings are split into their lists inside the fetch, not a `select`, so
  each list keeps its identity until the standings change (the draft lottery
  restarts when its list changes).
- `useRefreshOnStatsChange` lost its last caller and is removed;
  `my-hockey` keeps `subscribeToStatsChanges` until ARCH-10.
- Differences that come with Query: standings, stat leaders, the team list,
  the team page, injuries and the compare player pool refresh on focus and
  reconnect once a minute old and when the stats version changes (standings
  and injuries did not refresh on stats changes before); a failed background
  refresh keeps what is shown; Try again on stat leaders keeps shown
  categories instead of clearing them; the removed root providers no longer
  fetch standings, stat leaders and the team list on every page, so each is
  fetched where it is shown (and cached for the next page).
- Not changed: `useDiagnostics` tells a wrong passphrase by
  `error.response.status`, which `ApiError` (which carries `status`) never
  sets, so a 401 shows the generic fetch error rather than the passphrase
  error. Kept as is (behavior does not change); a follow-up can fix it.

**Evidence** (2026-12-20):

- `pnpm tsc` PASS; `pnpm test` PASS (115 files, 656 tests, including new
  tests for `queryLoadState`, standings slicing, and the standings, stat
  leaders, teams and diagnostics query options); `pnpm format:check` PASS;
  `pnpm build` PASS; `pnpm lint` PASS (no new exceptions or disables).
- `qa/leagues-page.spec.mjs`: NOT RUN (Spotter, on the pushed branch). The
  standings, leaders, compare and draft specs named under Verify do not
  exist; the Leagues page, `home-loading`, `team-page-sections` and
  `team-page-injuries` specs cover the same pages.

**Release follow-ups:** none yet.
