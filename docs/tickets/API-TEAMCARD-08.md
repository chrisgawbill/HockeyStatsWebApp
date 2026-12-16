# API-TEAMCARD-08 — Last-10-game totals for young players (backend)

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA

**Goal:** The API serves each NHL team's young core's (25 and under) totals over their
last 10 games, so the young core can switch to a last-10 comparison.

**Dependencies:** [API-TEAMCARD-03](API-TEAMCARD-03.md) (birth dates). Owned by
HockeyStatsAPI (copy before starting). Blocks [TEAMCARD-12](TEAMCARD-12.md).

**Read:** [design decision 9](../favorite-team-card-design.md#product-owner-decisions)
("Last-10 comparison base").

**Product Owner checkpoint:** none.

**Decisions (Product Owner, 2026-12-12):** the young core gets a toggle that
compares a player's last 10 games with their own season average. The season
average comes from the existing season summaries, so this ticket serves only
the last-10 totals.

**Scope:** find the cheapest source for per-player recent games (expected: the
NHL web API player game log; confirm the route and fields, and whether the
API's cached box scores already hold enough); `GET /team/young-core-recent/:triCode`
returning `{ players: [{ playerId, last10: { gamesPlayed, goals, assists,
points } | goalie { gamesPlayed, saves, shotsAgainst } }] }` for roster players 25 and under at the season start; cached and
refreshed at most nightly (reuse the API-TEAMCARD-04 nightly trigger if
convenient).

**Decision (Product Owner, 2026-12-13):** the young core is players 25 and under, not under
23 ("Make the young core 25 and under", TEAMCARD-05).

**Exclusions:** no frontend; no players over 25.

**Acceptance:** totals match the source game logs for sample players; fewer
than 10 games played returns what exists with the real `gamesPlayed`.

**Verify:** mapper and route tests against saved samples; a player with under
10 games; a goalie.

**Evidence:** none yet.

**Release follow-ups:** deploy check.
