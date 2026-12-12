# TEAMCARD-02 — Choose the primary team

Delivery rules: [development workflow](../agent-development.md).

**Status:** ACTIVE (started by the Product Owner 2026-12-12)

**Goal:** A user can choose **Make primary** for any NHL favorite team from
the favorite star's menu, and the home card follows it. First release.

**Dependencies:** [API-TEAMCARD-01](API-TEAMCARD-01.md) deployed;
[TEAMCARD-01](TEAMCARD-01.md).

**Read:** [design decision 1](../favorite-team-card-design.md#product-owner-decisions);
[architecture](../architecture.md) "Fan categories (FAN-01)";
`react/src/components/FavoriteCategoryMenu.tsx`,
`features/after-action-reports` favorites API and context.

**Product Owner checkpoint:** position in the menu. Recommendation: "Make
primary" above the tiers (shown as "Primary team ✓" when it already is),
NHL teams only; the primary team's card in My Hockey shows a small
"Primary" badge.

**Decisions:** 2026-12-12: one primary team sets the theme; add a Make
primary option now (Product Owner). API-TEAMCARD-01 merged in HockeyStatsAPI
(PUT/DELETE `/api/favorites/:triCode/primary`, NHL only, 409 for AHL).

**Built to the recommendation; Product Owner 2026-12-12: merge as built,
and keep pressing "Primary team ✓" to clear the flag:** "Make primary" is a full-width toggle above the tiers that
saves at once and closes the menu, like Unfavorite; on the primary team it
reads "Primary team ✓" (pressed) and pressing it clears the flag, so the card
falls back per TEAMCARD-01. The "Your teams" card shows a "Primary" pill (the
pill AHL teams use for "AHL"; `FavoriteCard`'s `leagueTag` prop is now `tag`).

**Scope:** API calls `setPrimaryTeam` / `clearPrimaryTeam` (optimistic with
rollback, like `updateTeamCategory`); the menu item; the badge on the "Your
teams" card; the item is hidden when the API predates the flag (no
`isPrimary` field in the favorites response).

**Exclusions:** no automatic primary choice beyond TEAMCARD-01's fallback.

**Acceptance:** choosing B after A moves the home card to B without reload;
a failed save rolls back with the existing error message; unfavoriting the
primary team falls back per TEAMCARD-01.

**Verify:** unit tests for the optimistic update and rollback; Playwright
against a mocked API for set, switch, failure, and menu keyboard use.

**Evidence:**

- Branch `feature/primary-team` from main ee9e14c. `isPrimary` stays
  undefined when the favorites response lacks it, which hides the item
  (`supportsPrimaryTeam`). Optimistic save and rollback is one tested helper,
  `saveFavoritesWithRollback`, now also used by the tier and push-mute saves.
- Repo checks (`react/`): `pnpm tsc` PASS; `pnpm test` PASS (79 files, 436
  tests; new tests for the primary flag read, set/clear calls, single-primary
  update, rollback); `pnpm format:check` PASS; `pnpm build` PASS.
- `qa/favorite-team-card.spec.mjs`, five "TEAMCARD-02 Verify:" tests (set and
  switch without reload, failure rollback, keyboard, unfavoriting the
  primary, hidden for AHL and an older API): 42 of 42 in the file pass in a
  local Playwright run against a production build with unmatched API calls
  answering 404 (not Spotter). Spotter run: NOT RUN (branch not pushed).
- Product Owner, 2026-12-12: merge to main without the Spotter run. The
  ticket stays ACTIVE until Spotter passes and the live check against the
  deployed API is done.

**Release follow-ups:** live check against the deployed API.
