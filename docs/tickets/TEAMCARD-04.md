# TEAMCARD-04 — Tanking mode: top prospect

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA

**Goal:** In tanking mode the card shows the team's top prospect, and last
year's first-round picks, each with headshot, name, position, current team
and league, and real stats (for example "1.4 pts/game · OHL" or "No. 7 pick,
2026" for a pick with no games yet).

**Dependencies:** [API-TEAMCARD-02](API-TEAMCARD-02.md) and
[API-TEAMCARD-07](API-TEAMCARD-07.md) deployed; [TEAMCARD-03](TEAMCARD-03.md).

**Read:** the two API tickets' recorded contract;
[design decisions 7-8 and Still open](../favorite-team-card-design.md#product-owner-decisions)
("How many prospects the card lists"); `react/src/lib/playerHeadshot.ts`.

**Product Owner checkpoint:** how many rows (open; recommendation: the top
prospect plus any of last year's first-rounders, up to 3); whether to show the
optional "NHL equivalent" number (recommendation: not in the first release).

**Decisions (Product Owner, 2026-12-12):** free sources only; one blended
score from the API ranks the list, and the frontend does not re-rank; last
year's first-round picks are always on the list; the card shows real stats,
not the adjusted numbers.

**Scope:** prospects API module and type in `features/my-hockey/api`; a pure
selector for the rows (rank 1, plus `alwaysListed` prospects, up to the
approved count; unit tested); a pure formatter for the stat line from
`currentSeason`, or the draft slot when there are no games (unit tested);
"Updated <date>" from `updatedAt`; headshot fallback to the default mug; the
section renders nothing when the list is empty or the fetch fails (no card
error for this optional section).

**Exclusions:** no full prospects page; no ranking in the browser; no
adjusted numbers unless the Product Owner turns on the optional one.

**Acceptance:** shows the API's rank-1 prospect and last year's first-rounders
within the row limit; stat lines show real stats; missing fields are left out
rather than shown as blanks.

**Verify:** unit tests for row selection, the stat formatter and missing
fields; Playwright with a mocked prospects response (a first-rounder with no
games, a performance-ranked prospect), an empty list and a failure.

**Evidence:** none yet.

**Release follow-ups:** none.
