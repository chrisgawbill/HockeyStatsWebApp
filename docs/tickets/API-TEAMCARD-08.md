# API-TEAMCARD-08 — Last-10-game totals for young players (backend)

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA

**Goal:** The API serves each NHL team's under-23 players' totals over their
last 10 games, so the young core can switch to a last-10 comparison.

**Dependencies:** [API-TEAMCARD-03](API-TEAMCARD-03.md) (birth dates). Owned by
HockeyStatsAPI (copy before starting). Blocks [TEAMCARD-12](TEAMCARD-12.md).

**Read:** [design decision 8 and Still open](../favorite-team-card-design.md#product-owner-decisions)
("Last-10 comparison base").

**Product Owner checkpoint:** none beyond the comparison base (open in the
design; recommendation: last 10 games against this season's rate before
them). This ticket serves both totals so the frontend can apply either.

**Decisions:** 2026-12-12: the young core gets a toggle to compare over the
last 10 games (Product Owner).

**Scope:** find the cheapest source for per-player recent games (expected: the
NHL web API player game log; confirm the route and fields, and whether the
API's cached box scores already hold enough); `GET /team/young-core-recent/:triCode`
returning `{ players: [{ playerId, last10: { gamesPlayed, goals, assists,
points } | goalie { gamesPlayed, saves, shotsAgainst }, seasonBeforeLast10:
same shape }] }` for roster players under 23 at the season start; cached and
refreshed at most nightly (reuse the API-TEAMCARD-04 nightly trigger if
convenient).

**Exclusions:** no frontend; no players 23 and over.

**Acceptance:** totals match the source game logs for sample players; fewer
than 10 games played returns what exists with the real `gamesPlayed`.

**Verify:** mapper and route tests against saved samples; a player with under
10 games; a goalie.

**Evidence:** none yet.

**Release follow-ups:** deploy check.
