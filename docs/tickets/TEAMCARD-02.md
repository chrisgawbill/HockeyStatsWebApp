# TEAMCARD-02 — Choose the primary team

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA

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
primary option now (Product Owner).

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

**Evidence:** none yet.

**Release follow-ups:** live check against the deployed API.
