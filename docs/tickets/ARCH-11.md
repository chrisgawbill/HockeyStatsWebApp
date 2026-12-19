# ARCH-11 — Favorites, reports and push move to TanStack Query with mutations

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA (Product Owner picked option A, 2026-12-19; not started)

**Origin:** Front end architecture review, Product Owner picks of 2026-12-19,
gap 3 (finish).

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

**Goal:** Signed-in data (favorite teams, favorite players, reports, push settings,
weekly reports) reads through queries and writes through mutations with
optimistic updates and rollback, so every write follows one pattern.

**Dependencies:** [ARCH-04](ARCH-04.md) (favorite-teams feature), [ARCH-10](ARCH-10.md).

**Read:** `FavoriteTeamsContext` (from ARCH-04), `FavoritePlayersContext`, `AfterActionReportsContext`, `pushApi`, the weekly report hooks, `lib/auth/`.

**Product Owner checkpoint:** confirm the optimistic pattern for a refused write (for example the
favorites limit): roll back and show the existing message.

**Decisions:**

- 2026-12-19, Product Owner: option A, TanStack Query for all server data.

**Scope:**

- **One owner per concern.** Server data is fetched, cached, polled and
  refreshed only through TanStack Query with the shared defaults; no
  hand-made caches, timers or visibility listeners for server data remain in
  the migrated code.
- Keys include the signed-in user; signing out removes them from the cache.
- Writes are `useMutation` with `onMutate` (optimistic), `onError` (rollback
  plus the existing message) and `onSettled` (invalidate).
- Report polling and refresh on focus use query options, not timers.
- Contexts keep only UI state (notices dismissed, panel open).

**Build steps** (each step leaves the checks green and can be its own worker
task; the PR still lands as one commit):

1. Favorite teams: query plus mutations (add, remove, tier, primary, trim
   notice).
2. Favorite players.
3. Reports and read marks; report polling.
4. Push settings and weekly reports.
5. Sign-out clears user keys; remove leftover timers; update READMEs.

**Exclusions:** no API changes; no new features.

**Acceptance:**

- No hand cache, timer or visibility listener remains in these features.
- Each write updates the screen at once and rolls back with the existing
  message when refused.
- After sign-out no user data stays in the cache.

**Verify:** repo checks; favorites, limit, sign-in, push-settings, weekly report and my-hockey-home `qa/` specs unchanged and passing.

**Evidence:** none yet.

**Release follow-ups:** none yet.
