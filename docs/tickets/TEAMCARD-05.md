# TEAMCARD-05 — Tanking mode: young core

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA

**Goal:** In tanking mode the card lists the team's under-23 players and how
each is progressing compared with last season.

**Dependencies:** [API-TEAMCARD-03](API-TEAMCARD-03.md) deployed;
[TEAMCARD-03](TEAMCARD-03.md).

**Read:** [design decision 7](../favorite-team-card-design.md#product-owner-decisions);
`react/src/features/teams/api/teamsApi.ts` (`GetTeamRoster`,
`GetSkaterSummary`), `features/my-hockey/api` season totals fetches,
`components/FavoriteCard` / `PlayerHeadshot` (player favoriting exists;
reuse the star, do not rebuild it).

**Product Owner checkpoint:** decision 7 (progress measure, age cut-off),
and how many players to show (recommendation: up to 4, sorted by this
season's points per game, with a "+N more" link to the team roster).

**Decisions:** 2026-12-12: young core = under-23 players' progress (Product
Owner request).

**Scope:** roster with `birthDate`; this and last season's skater/goalie
summaries (existing routes, season parameter); pure young-core builder in
`features/my-hockey/utils` (age at season start, minimum games, up/down/new
trend) with tests; compact rows with headshot and star, value and a trend
arrow with a text label (not color alone). Players with no last-season line
show "First season".

**Exclusions:** no new API fields beyond API-TEAMCARD-03.

**Acceptance:** only players under 23 at season start; trend matches the
agreed measure; section hidden when no player qualifies.

**Verify:** unit tests for age boundaries (22 vs 23 on the cut-off date),
minimum games, goalies, first-season players; Playwright screenshot.

**Evidence:** none yet.

**Release follow-ups:** none.
