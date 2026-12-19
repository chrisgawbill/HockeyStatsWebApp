# ARCH-08 — TanStack Query foundation, schedule as the pilot

Delivery rules: [development workflow](../agent-development.md).

**Status:** ACTIVE (started 2026-12-19; built, awaiting Spotter and Product Owner merge)

**Origin:** Front end architecture review, Product Owner picks of 2026-12-19,
gap 3 ("Server data is cached, polled and refreshed by hand in every context", option A).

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

**Goal:** One library owns server data: caching, retries, polling, refresh on focus
and Try again. This ticket adds it, sets the shared defaults and conventions,
and moves the schedule over as the pattern the next three tickets copy.

**Dependencies:** [ARCH-07](ARCH-07.md) (feature boundaries settled, so query modules land in their final homes).

**Read:** `lib/apiClient.ts` (retry and timeout), `features/schedule/` (`ScheduleContext`, `scheduleApi`), `app/index.tsx`, `hooks/statsVersion.ts`, `docs/code-conventions.md`.

**Product Owner checkpoint:** confirm the retry owner: Query retries reads (with the current backoff
budget, about 70 seconds for the API to wake) and `apiClient` makes a single
attempt with its timeout, so retries are not doubled.

**Decisions:**

- 2026-12-19, Product Owner: option A, TanStack Query for all server data.
- 2026-12-19, Product Owner (retry checkpoint): Query owns read retries,
  phased. The backoff budget (3 retries at 1s, 2s and 4s, 15s timeout per
  attempt, about 70s) lives in `config/queryDefaults.ts`; `apiClient.get()`
  makes a single attempt with its timeout. Features not yet on Query keep the
  same policy through an opt-in retry wrapper that reads the same config, so
  no behavior changes and no read is retried twice; ARCH-09 to ARCH-11 drop
  the wrapper as each feature moves.

**Scope:**

- Add `@tanstack/react-query`; one `QueryClient` created in `app/` with
  defaults from `config/queryDefaults.ts` (stale time, retry count and delay,
  refetch on focus and reconnect).
- `apiClient` keeps the request, timeout and error mapping; read retries move
  to Query (per the checkpoint).
- Convention, written in `docs/code-conventions.md` and the rules page: each
  feature has `api/<feature>Queries.ts` with a key factory and
  `queryOptions(...)`; hooks call `useQuery(feature.queries.x(args))`;
  components never build keys. Errors show the existing error state, and Try
  again calls `refetch`.
- The stats-version check invalidates queries through the client instead of
  each context listening for it.
- Schedule moves to Query: `ScheduleContext` keeps UI state (selected date,
  league) and reads games through queries; its own cache, timers and
  visibility code go.
- React Query Devtools in development builds only.

**Build steps** (each step leaves the checks green and can be its own worker
task; the PR still lands as one commit):

1. Add the dependency, `config/queryDefaults.ts` and the provider in `app/`.
2. Move read retries from `apiClient` to Query; keep its timeout; adjust its
   tests.
3. Add `scheduleQueries.ts` and move `ScheduleContext` reads onto it; delete
   the hand cache and polling.
4. Wire stats-version invalidation through the client.
5. Write the convention in `docs/code-conventions.md`, the rules page and the
   schedule README.

**Exclusions:** other features stay on their current fetching until ARCH-09 to ARCH-11.

**Acceptance:**

- Schedule data loads, refreshes on focus and recovers from a slow API wake
  as before, with no hand cache or timer left in `schedule`.
- One retry policy, set in `config/queryDefaults.ts`.
- The convention is written down for the next tickets.

**Verify:** repo checks; unit tests for query options and the retry policy; schedule, home and game-link `qa/` specs unchanged and passing.

**Working decisions (PM, 2026-12-19):**

- A stats-version change invalidates every query, so features join as they
  move; queries whose `meta` sets `SKIP_STATS_INVALIDATION` (a finished game's
  boxscore) are skipped, so a final score does not refetch every backfilled
  past game.
- `game-detail` `fetchLiveGameScore` (used only by the schedule) makes one
  attempt and Query retries it; the game page's `GetGameDetails` keeps
  `getWithRetry`. `AuthProvider` takes the session read's retry policy as a
  prop, since `lib/` reads no config.
- Small differences that come with Query, all within the goal: the schedule
  refreshes on focus and reconnect once a minute old and on stats changes; a
  failed background refresh keeps the games shown; live polling pauses while
  the tab is hidden and catches up on focus; each failed attempt logs once.

**Evidence** (branch `feature/tanstack-query-foundation`, 2026-12-19):

- `pnpm tsc` PASS; `pnpm test` PASS (109 files, 639 tests, including the new
  retry policy, query client, schedule query options, score merge and
  stats-invalidation tests); `pnpm format:check` PASS; `pnpm build` PASS
  (no devtools code in `dist/`); `pnpm lint` PASS (no new exceptions or
  disables).
- `qa/` schedule, home and game-link specs: NOT RUN (Spotter, on the pushed
  branch).

**Release follow-ups:** none yet.
