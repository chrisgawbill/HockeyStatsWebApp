# ARCH-11 — Favorites, reports and push move to TanStack Query with mutations

Delivery rules: [development workflow](../agent-development.md).

**Status:** ACTIVE (Product Owner picked option A, 2026-12-19; in review)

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
- 2026-12-20, Product Owner (checkpoint): every refused write rolls back and
  shows its existing message; writes with no message today (After Action
  and Weekly Player Report read marks) roll back too, so the unread badge
  comes back. No new messages are added.
- 2026-12-20, Product Owner: signed-in data (favorite teams, favorite
  players, the account and weekly-report push switches) uses the shared
  defaults (refresh on focus and reconnect once a minute old) and skips the
  stats-version refresh; the report inboxes keep it, since a finished game
  brings a report.
- 2026-12-20, Product Owner: turning phone notifications on or off keeps its
  busy state (one mutation, the existing failure message, a refetch), not
  an optimistic flip, since turning on asks for permission first. The weekly
  Monday switch and the per-team and per-player mutes stay optimistic.
- 2026-12-20, Product Owner: sign-out clears user data by a `USER_DATA`
  query `meta` flag (`config/queryDefaults`); `app/UserDataScope` removes
  every flagged query of another session. Recorded on the rules page.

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

**Working decisions (PM, 2026-12-20):**

- Signed-in keys hold the session token (as the diagnostics key holds its
  passphrase); a new sign-in starts from empty keys.
- One shared write pattern, `lib/optimisticMutation.ts`
  (`useOptimisticMutation`), replaces `saveFavoritesWithRollback` and the
  hand-written rollbacks.
- `teamListRevision` stays: it is a signal, not server data, and the inbox
  now invalidates its query when it changes.
- The push config is server configuration fetched once per page load
  (`staleTime: 'static'`), as before.
- The weekly report page reads its report through a new
  `hooks/useWeeklyReport.ts`.
- `getWithRetry` stays only for reads Query does not run (session check,
  stats-version check, board game streak), outside this ticket.

**Evidence** (2026-12-20):

- `pnpm tsc` PASS; `pnpm test` PASS (122 files, 673 tests, with new tests
  for `optimisticMutation` (optimistic, saved, refused rolls back),
  `UserDataScope` (sign-out leaves no user data; an account switch keeps
  only the active session's), and the three feature query files (session
  keys, `USER_DATA`, inbox poll rates, stats-refresh opt-outs));
  `pnpm format:check` PASS; `pnpm build` PASS; `pnpm lint` PASS.
- No `setInterval`, `visibilitychange` listener or `getWithRetry` remains
  in favorite-teams, favorite-players or after-action-reports.
- Favorites, limit, sign-in, push-settings, weekly report and
  my-hockey-home `qa/` specs: NOT RUN here; for Spotter on the pushed
  branch.

**Release follow-ups:** none yet.
