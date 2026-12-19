# ARCH-10 — Live game data and My Hockey move to TanStack Query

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

**Goal:** Live game detail, play-by-play and My Hockey data poll and refresh through
queries, so intervals stop when a game ends or the tab is hidden without
hand-written timers.

**Dependencies:** [ARCH-08](ARCH-08.md); after [ARCH-09](ARCH-09.md) so shared keys exist.

**Read:** `useGameDetail`, `usePlayByPlay`, `useMyHockeyData`, the `api/` folders of game-detail and my-hockey.

**Product Owner checkpoint:** none.

**Decisions:**

- 2026-12-19, Product Owner: option A, TanStack Query for all server data.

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

**Evidence:** none yet.

**Release follow-ups:** none yet.
