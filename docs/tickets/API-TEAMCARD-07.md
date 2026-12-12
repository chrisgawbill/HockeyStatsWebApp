# API-TEAMCARD-07 — Rank a team's prospects with one blended score (backend)

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA

**Goal:** The prospects route returns each team's prospects ranked by one
blended score, with their real current-league stats, so the card can show the
top prospect and last year's first-round picks.

**Dependencies:** [API-TEAMCARD-02](API-TEAMCARD-02.md) (stored prospects and
per-player details). Owned by HockeyStatsAPI (copy before starting). Blocks
[TEAMCARD-04](TEAMCARD-04.md).

**Read:** [design decisions 7-8 and Still open](../favorite-team-card-design.md#product-owner-decisions)
("Blended score details", "Which equivalency table");
API-TEAMCARD-02's recorded payload shapes.

**Product Owner checkpoint:**

- Before coding the score: the two open items above. Step 2 lists published
  NHL equivalency tables for the Product Owner to pick from.
- Before release: ranked lists for three teams on real data.

**Decisions (Product Owner, 2026-12-12):**

- Free sources only (the NHL web API).
- One blended score ranks every prospect. Last year's first-round picks are
  always on the list; after their first year a prospect's score is
  performance based.
- League adjustment uses a published NHL equivalency table, behind the
  scenes for ranking only. Clients show real stats; an "NHL equivalent"
  number is optional.

**Scope:**

1. **Confirm the data first** and record it here: does
   `/v1/player/{id}/landing` `seasonTotals` cover non-NHL leagues (CHL, NCAA,
   European pro and junior leagues, AHL) with games played and points, and
   how are leagues named? Check five prospects across leagues. Leagues
   without coverage are listed; their prospects fall back per the approved
   score rule.
2. **Equivalency table:** list published NHL equivalency (NHLe) tables with
   author, date and the leagues they cover; after the Product Owner's pick,
   store the chosen factors in API configuration (not code) with their
   source, mapped to the NHL API's league names. Do not invent factors.
3. **Blended score (pure function, unit tested):** per the decisions and the
   approved details; "first year" means within 365 days of the prospect's
   draft date. Last year's first-round picks get an `alwaysListed: true`
   flag.
4. **Contract:** each prospect gains `rank`, `score`, `rankBasis`
   (`draftPosition` | `performance`), `alwaysListed`, `currentSeason`
   (`{ league, gamesPlayed, goals, assists, points }` or `null`, the real
   stats) and optional `nhlEquivalentPoints` (per 82 games, or `null`); the
   list is sorted by `rank`. Computed during the weekly refresh.

**Exclusions:** no keyed sources; no change to the refresh schedule; the
equivalency factors are never exposed as the main stat.

**Acceptance:** on fixtures: a first-year first-rounder is listed and scored
by draft position; an older prospect is scored by performance; an uncovered
league and a goalie follow the approved fallback; an undrafted prospect gets a
score; `currentSeason` holds unadjusted numbers.

**Verify:** score unit tests on fixtures for each case; mapper test for
`seasonTotals` across leagues; config test that every factor names a source.

**Evidence:** none yet.

**Release follow-ups:** deploy check; Product Owner sample review.
