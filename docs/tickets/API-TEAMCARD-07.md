# API-TEAMCARD-07 — Rank a team's prospects (backend)

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA

**Goal:** The prospects route returns each team's prospects in ranked order,
with the reason for each rank, so the card can show a top prospect and say
why.

**Dependencies:** [API-TEAMCARD-02](API-TEAMCARD-02.md) (stored prospects and
per-player details). Owned by HockeyStatsAPI (copy before starting). Blocks
[TEAMCARD-04](TEAMCARD-04.md).

**Read:** [design decision 7 and Still open](../favorite-team-card-design.md#product-owner-decisions)
("Ranking merge and goalies", "Per-league adjustment values");
API-TEAMCARD-02's recorded payload shapes.

**Product Owner checkpoint:**

- Before coding the ranking: the two open items above (merge order and
  goalies; the per-league adjustment table with proposed values).
- Before release: ranked lists for three teams on real data.

**Decisions (Product Owner, 2026-12-12):**

- Free sources only (the NHL web API).
- Prospects drafted within the last year rank by draft position; first-round
  picks from that draft are in automatically.
- After a year, prospects rank by points per game in their current league
  with a simple per-league adjustment; draft position is the fallback.

**Scope:**

1. **Confirm the data first** and record it here: does
   `/v1/player/{id}/landing` `seasonTotals` cover non-NHL leagues (CHL, NCAA,
   European pro and junior leagues, AHL) with games played and points, and
   how are leagues named? Check five prospects across leagues. If coverage
   is missing for some leagues, list them; those prospects use draft
   position.
2. **Adjustment table:** per-league multipliers in API configuration (not
   code), proposed with sources for the values; unlisted leagues fall back
   to draft position.
3. **Ranking (pure function, unit tested):** per the decisions and the
   approved merge rule. "Within the last year" means the draft date is within
   365 days of the ranking date.
4. **Contract:** each prospect gains `rank`, `rankBasis` (`recentDraft` |
   `adjustedPointsPerGame` | `draftPosition`), `currentSeason` (`{ league,
   gamesPlayed, points }` or `null`) and `adjustedPointsPerGame` (or `null`);
   the list is sorted by `rank`. Computed during the weekly refresh.

**Exclusions:** no keyed sources; no change to the refresh schedule.

**Acceptance:** rules hold on fixtures: recent first-rounder ahead per the
merge rule, an older prospect ranked by adjusted PPG, an unlisted league and a
goalie falling back to draft position, an undrafted prospect.

**Verify:** ranking unit tests on fixtures for each case; mapper test for
`seasonTotals` across leagues.

**Evidence:** none yet.

**Release follow-ups:** deploy check; Product Owner sample review.
