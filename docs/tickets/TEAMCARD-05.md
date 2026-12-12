# TEAMCARD-05 — Tanking mode: young core against last season

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA

**Goal:** In tanking mode the card lists the team's under-23 players and their
growth against last season.

**Dependencies:** [API-TEAMCARD-03](API-TEAMCARD-03.md) deployed;
[TEAMCARD-03](TEAMCARD-03.md). The last-10 toggle is
[TEAMCARD-12](TEAMCARD-12.md).

**Read:** [design decision 9](../favorite-team-card-design.md#product-owner-decisions);
`react/src/features/teams/api/teamsApi.ts` (`GetTeamRoster`,
`GetSkaterSummary`), `features/my-hockey/api` season totals fetches,
`components/FavoriteCard` / `PlayerHeadshot` (player favoriting exists;
reuse the star, do not rebuild it).

**Product Owner checkpoint:** how many players to show (recommendation: up to
4, by this season's points per game, with a "+N more" link to the team
roster).

**Decisions (Product Owner, 2026-12-12):** under-23 players' growth against
last season, with a toggle to compare over the last 10 games (TEAMCARD-12).

**Scope (measures are PM recommendations from the design; flag at review if
they read wrong):** roster with `birthDate`; this and last season's
skater/goalie summaries (existing routes, season parameter); a pure builder
in `features/my-hockey/utils`: age at the season's start date, points per
game for skaters (min 10 GP each season), save percentage for goalies,
up/down/new trend; compact rows with headshot and star, value, and a trend
arrow with a text label (not color alone); "First season" when there is no
last-season line. Leave room in the section heading for TEAMCARD-12's toggle.

**Exclusions:** the last-10 toggle; new API fields beyond API-TEAMCARD-03.

**Acceptance:** only players under 23 at season start; trends match the
measure; section hidden when no player qualifies.

**Verify:** unit tests for age boundaries (22 vs 23 on the cut-off date),
minimum games, goalies, first-season players; Playwright screenshot.

**Evidence:** none yet.

**Release follow-ups:** none.
