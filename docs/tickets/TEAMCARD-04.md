# TEAMCARD-04 — Tanking mode: top prospect

Delivery rules: [development workflow](../agent-development.md).

**Status:** BLOCKED on API-TEAMCARD-07 for release (frontend built
2026-12-12; the section stays hidden until the API ranks prospects)

**Goal:** In tanking mode the card lists the team's top 5 prospects (last
year's first-round picks always among them), each with headshot, name, position, current team
and league, and real stats (for example "1.4 pts/game · OHL" or "No. 7 pick,
2026" for a pick with no games yet).

**Dependencies:** [API-TEAMCARD-02](API-TEAMCARD-02.md) and
[API-TEAMCARD-07](API-TEAMCARD-07.md) deployed; [TEAMCARD-03](TEAMCARD-03.md).

**Read:** the two API tickets' recorded contract;
[design decisions 7-8 and 22](../favorite-team-card-design.md#product-owner-decisions)
`react/src/lib/playerHeadshot.ts`.

**Product Owner checkpoint:** whether to show the optional "NHL equivalent"
number (recommendation: not in the first release); screenshots before
closing.

**Decisions (Product Owner, 2026-12-12):** free sources only; one blended
score from the API ranks the list, and the frontend does not re-rank; last
year's first-round picks are always on the list; the card shows the top 5;
real stats, not the adjusted numbers.

**Scope:** prospects API module and type in `features/my-hockey/api`; a pure
selector for 5 rows (every `alwaysListed` prospect, then the rest by `rank`,
shown in rank order; unit tested); a pure formatter for the stat line from
`currentSeason`, or the draft slot when there are no games (unit tested);
"Updated <date>" from `updatedAt`; headshot fallback to the default mug; the
section renders nothing when the list is empty or the fetch fails (no card
error for this optional section).

**Exclusions:** no full prospects page; no ranking in the browser; no
adjusted numbers unless the Product Owner turns on the optional one.

**Acceptance:** shows 5 prospects (fewer when the team has fewer) in rank
order, including every one of last year's first-rounders; stat lines show real stats; missing fields are left out
rather than shown as blanks.

**Verify:** unit tests for row selection, the stat formatter and missing
fields; Playwright with a mocked prospects response (a first-rounder with no
games, a performance-ranked prospect), an empty list and a failure.

**API contract as merged (HockeyStatsAPI 5d37f1e, API-TEAMCARD-02):**
`{ updatedAt, prospects: [{ playerId, name, position, birthDate, headshot,
currentTeam, currentLeague, draftYear, draftRound, draftOverall, draftDate }] }`,
forwards then defensemen then goalies, unranked. `draftDate` is always null
in practice; `currentTeam` is the club with the most regular-season games in
the latest season; UTA, DET and VAN have no prospects now (empty list).
API-TEAMCARD-07's fields (`rank`, `score`, `rankBasis`, `alwaysListed`,
`currentSeason`, `nhlEquivalentPoints`) are typed as optional and read when
present.

**Decisions (Product Owner, 2026-12-12, after the first build):**

- Until API-TEAMCARD-07 deploys the section stays hidden (an unranked list
  is treated like an empty one); no interim draft-order list.
- Goalies show their save percentage: API-TEAMCARD-07's `currentSeason`
  gains `savePct`, and the goalie line reads ".915 SV% · 12 GP" ("12 GP"
  while `savePct` is missing).
- No "NHL equivalent" number in the first release.

**Decision (Product Owner, 2026-12-13):** "Do the same thing with
prospects where we can show max of 10 but we have that +5 more link just
like young core does." The card still shows five; "+N more prospects" drops
the next best by rank open in place, up to ten in all, and "Show fewer"
closes them (`selectMoreProspects`, shared `CardMoreRows`).

**PM layout (accepted with the above):** name; "C · London Knights · OHL"
(position, club, league); "1.4 pts/game · 25 GP" for skaters (one decimal,
as in the design's example; the league sits on the detail line so it is not
shown twice); "No. 7 pick, 2026" without games this season. No rank number;
the list is ordered.

**Evidence:**

- Branch `feature/team-card-prospects` from main ee9e14c.
- Repo checks (`react/`): `pnpm tsc` PASS; `pnpm test` PASS (79 files, 439
  tests; new tests for row selection, the stat line, missing fields and the
  updated date); `pnpm format:check` PASS; `pnpm build` PASS.
- `qa/favorite-team-card.spec.mjs`, four "TEAMCARD-04 Verify:" tests (five
  in rank order with a first-rounder that has no games and a
  performance-ranked list, goalie and missing fields, fewer rows, empty /
  unranked / failed list hidden without a card error, no request in playoff
  mode): 41 of 41 in the file pass in a local Playwright run against a
  production build with unmatched API calls answering 404 (not Spotter).
  Spotter run: NOT RUN (branch not pushed). Real data: NOT RUN (ranking not
  deployed).
- After main with TEAMCARD-02 (33da362) was merged in: `pnpm test` 445
  tests and the other repo checks PASS; the card spec 46 of 46 locally.
- Product Owner, 2026-12-12: merge to main without the Spotter run, with
  the section hidden until API-TEAMCARD-07 ships; goalie save percentage
  added to API-TEAMCARD-07's scope (recorded there).
- Product Owner screenshots: pending (local 375px light and dark captured
  with mocked ranked data).

**Release follow-ups:** none.
