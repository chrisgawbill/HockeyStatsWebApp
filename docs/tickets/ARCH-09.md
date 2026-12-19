# ARCH-09 — Read-only league data moves to TanStack Query

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA (Product Owner picked option A, 2026-12-19; not started)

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

**Evidence:** none yet.

**Release follow-ups:** none yet.
