# API-TEAMCARD-07 — Rank a team's prospects with one blended score (backend)

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA

**Goal:** The prospects route returns each team's prospects ranked by one
blended score, with their real current-league stats, so the card can show the
top prospect and last year's first-round picks.

**Dependencies:** [API-TEAMCARD-02](API-TEAMCARD-02.md) (stored prospects and
per-player details). Owned by HockeyStatsAPI (copy before starting). Blocks
[TEAMCARD-04](TEAMCARD-04.md).

**Read:** [design decisions 7-8, 19-22 and Still open](../favorite-team-card-design.md#product-owner-decisions)
(PM defaults for goalie minimum games, phase-in weights and leagues
missing from the table);
API-TEAMCARD-02's recorded payload shapes.

**Product Owner checkpoint:**

- Before release: ranked lists for three teams on real data, with the PM
  defaults (goalie minimum, phase-in weights, uncovered leagues) shown so
  the Product Owner can confirm or change them.

**Decisions (Product Owner, 2026-12-12):**

- Free sources only (the NHL web API).
- One blended score ranks every prospect. Last year's first-round picks are
  always on the list; after their first year a prospect's score is
  performance based.
- League adjustment uses Rob Vollman's NHLe, behind the scenes for ranking
  only.
- First-year prospects are scored mostly by draft position, with stats
  phased in.
- Goalie prospects are scored by save percentage, with a minimum of games
  played.
- The card lists the top 5. Clients show real stats; an "NHL equivalent"
  number is optional.
- 2026-12-12: `currentSeason` also carries goalies' save percentage
  (`savePct`), so the card can show it (from TEAMCARD-04's review).

**Scope:**

1. **Confirm the data first** and record it here: does
   `/v1/player/{id}/landing` `seasonTotals` cover non-NHL leagues (CHL, NCAA,
   European pro and junior leagues, AHL) with games played and points, and
   how are leagues named? Check five prospects across leagues. Leagues
   without coverage are listed; their prospects fall back per the approved
   score rule.
2. **Equivalency table:** store Rob Vollman's NHLe factors in API
   configuration (not code), with the publication and date used, mapped to
   the NHL API's league names. Record which leagues it lacks; those score by
   draft position. Do not invent factors.
3. **Blended score (pure function, unit tested):** one scale for every
   prospect. First year (within 365 days of the draft date): mostly draft
   position, with stats phased in by games played (PM default: stats reach
   half the score at about 40 games). After that: skaters by NHLe-adjusted
   points per game; goalies by save percentage with at least 10 games in the
   current league (PM default), fewer games falling back to the first-year
   rule. Undrafted prospects score from stats only. Last year's first-round picks get an `alwaysListed: true`
   flag.
4. **Contract:** each prospect gains `rank`, `score`, `rankBasis`
   (`draftPosition` | `performance`), `alwaysListed`, `currentSeason`
   (`{ league, gamesPlayed, goals, assists, points, savePct }` or `null`,
   the real stats; `savePct` is the goalie's save percentage as a fraction,
   e.g. 0.915, from the landing's `savePctg`, and `null` for skaters or when
   the source lacks it) and optional `nhlEquivalentPoints` (per 82 games, or `null`); the
   list is sorted by `rank`. Computed during the weekly refresh.

**Exclusions:** no keyed sources; no change to the refresh schedule; the
equivalency factors are never exposed as the main stat.

**Acceptance:** on fixtures: a first-year first-rounder is listed and scored
mostly by draft position; stats move a first-year score as games grow; an
older prospect is scored by performance; a goalie under the minimum and an
uncovered league fall back; an undrafted prospect gets a
score; `currentSeason` holds unadjusted numbers.

**Verify:** score unit tests on fixtures for each case; mapper test for
`seasonTotals` across leagues; config test that every factor names a source.

**Evidence:** none yet.

**Release follow-ups:** deploy check; Product Owner sample review.
