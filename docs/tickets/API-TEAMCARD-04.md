# API-TEAMCARD-04 — Simulated playoff odds, seeds and Cup odds (backend)

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA

**Goal:** For every NHL team, the API serves simulated playoff odds, a
projected seed, likely first-round opponents and Stanley Cup odds, so playoff
mode can show them.

**Dependencies:** None. Owned by HockeyStatsAPI (copy before starting). Blocks
[TEAMCARD-07](TEAMCARD-07.md).

**Read:** [design: playoff mode, decision 8](../favorite-team-card-design.md#product-owner-decisions);
frontend `react/src/features/standings/utils/playoffRaceHelper.ts` (the
app's current, deliberately simplified points-only race; do not contradict
its clinch/eliminated statuses without saying so).

**Product Owner checkpoint:** the model (decision 8) before implementation;
review sample output for the current season before release (do the numbers
look believable next to the standings?).

**Decisions:** 2026-12-12: simulated Cup odds, playoff odds, projected seed
and likely first-round opponent are wanted (Product Owner request).

**Scope (recommended model, confirm at checkpoint):**

- Monte Carlo of the remaining regular season from the cached standings and
  season schedule: per-game home win probability from the teams' points
  percentages with a home-ice edge; a fixed share of games reach overtime
  (loser gets a point). Seeding by the NHL format (division top 3, two wild
  cards per conference) and tiebreakers as far as cached data allows
  (points, then games played, regulation wins, then points percentage);
  record which are approximated.
- Bracket simulation for Cup odds with a series win probability from the
  same team strength.
- `GET /standings/playoff-odds` (current season) returning
  `{ simulatedAt, runs, teams: [{ triCode, playoffOdds, seedOdds: { [seed]:
  pct }, projectedSeed, firstRoundOpponents: [{ triCode, pct }], cupOdds }] }`.
- Runs once per standings refresh and is cached; requests never trigger a
  fresh simulation. Seeded randomness so a run is reproducible in tests.
- Season over: odds are 100 / 0 from actual standings; no simulation.

**Exclusions:** no frontend; no in-game win probability; no clinch-tonight
scenarios (that is [TEAMCARD-06](TEAMCARD-06.md)).

**Acceptance:** odds sum to the right totals (16 playoff spots per run; each
team's seed odds sum to its playoff odds; Cup odds sum to 100); a mathematically
eliminated team shows 0; a clinched team 100; runtime within the API's
request budget for a cached refresh.

**Verify:** unit tests on a small fixed league fixture with seeded randomness;
invariant tests above; a timing note for a full-season run.

**Evidence:** none yet.

**Release follow-ups:** deploy check; Product Owner sample review.
