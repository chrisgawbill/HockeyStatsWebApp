# API-TEAMCARD-04 — Nightly playoff odds, seeds and Cup odds (backend)

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA

**Goal:** Once a night, after the last game, the API simulates the rest of the
season and the playoffs and serves the same cached estimates to everyone:
each NHL team's playoff odds, projected seed, likely first-round opponents and
Stanley Cup odds. The card uses the playoff odds to choose its mode.

**Dependencies:** None. Owned by HockeyStatsAPI (copy before starting). Blocks
[TEAMCARD-01](TEAMCARD-01.md)'s mode body (the card shows header and next
game without it) and [TEAMCARD-07](TEAMCARD-07.md).

**Read:** [design decisions 2, 4, 12 and 14](../favorite-team-card-design.md#product-owner-decisions)
and [Still open](../favorite-team-card-design.md#still-open) ("No odds
available"); [architecture](../architecture.md) "After Action Reports" (the
hosted API sleeps, so timed work is triggered by the `notifier` service, as
for push dispatch); frontend `react/src/features/standings/utils/playoffRaceHelper.ts`
(the app's simplified points-only race; do not contradict its
clinched/eliminated statuses without saying so).

**Product Owner checkpoint:** the simulation model below before
implementation; review one night's output for the current season before
release (do the numbers look believable next to the standings?).

**Decisions (Product Owner, 2026-12-12):**

- Simulate on the API once a night after the last game; cache; serve the same
  odds to everyone. No browser simulation.
- Label the numbers as estimates.
- The card's mode switches at playoff odds over 25%.

**Scope:**

1. **Model (recommended, confirm at checkpoint):** Monte Carlo of the
   remaining regular season from cached standings and the season schedule:
   per-game home win probability from the teams' points percentages with a
   home-ice edge; a fixed share of games reach overtime (loser gets a point).
   Seeding by the NHL format (division top 3, two wild cards per conference)
   with tiebreakers as far as cached data allows (points, games played,
   regulation wins, points percentage); record which are approximated.
   Bracket simulation for Cup odds with a series win probability from the
   same strength. Seeded randomness so tests are reproducible.
2. **Nightly run:** a secured dispatch route the `notifier` calls on its
   schedule; it runs the simulation only once per night, when every game of
   that NHL day is final (or none were scheduled), and otherwise returns
   without work. A failed run keeps the previous night's result.
3. **Route:** `GET /standings/playoff-odds` returning `{ simulatedAt,
   basedOnGamesThrough, runs, teams: [{ triCode, playoffOdds, seedOdds:
   { [seed]: pct }, projectedSeed, firstRoundOpponents: [{ triCode, pct }],
   cupOdds }] }` from the stored result; requests never trigger a
   simulation. Before the first run it returns `simulatedAt: null` and
   `teams: []`, not an error.
4. **Season over:** odds are 100/0 from actual standings; no simulation.

**Exclusions:** no frontend; no in-game win probability; no clinch-tonight
scenarios ([TEAMCARD-06](TEAMCARD-06.md)); no notifier code beyond adding the
call to its schedule.

**Acceptance:** 16 playoff spots per run; each team's seed odds sum to its
playoff odds; Cup odds sum to 100; eliminated teams 0, clinched 100; one run
per night; requests served from the stored result.

**Verify:** unit tests on a small league fixture with seeded randomness; the
invariants above; dispatch tests (games still live → no run; all final → one
run; second call same night → no run; failure keeps the previous result);
a timing note for a full-season run.

**Evidence:** none yet.

**Release follow-ups:** deploy check; notifier schedule updated; Product Owner
reviews the first night's output.
