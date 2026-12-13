# TEAMCARD-05 — Tanking mode: young core against last season

Delivery rules: [development workflow](../agent-development.md).

**Status:** BLOCKED on API-TEAMCARD-03 for release (frontend built
2026-12-13 at the Product Owner's request; the section stays hidden until
roster players carry `birthDate`)

**Goal:** In tanking mode the card lists the team's players 25 and under and their
growth against last season.

**Dependencies:** [API-TEAMCARD-03](API-TEAMCARD-03.md) deployed;
[TEAMCARD-03](TEAMCARD-03.md). The last-10 toggle is
[TEAMCARD-12](TEAMCARD-12.md).

**Read:** [design decision 9](../favorite-team-card-design.md#product-owner-decisions);
`react/src/features/teams/api/teamsApi.ts` (`GetTeamRoster`,
`GetSkaterSummary`), `features/my-hockey/api` season totals fetches,
`components/FavoriteCard` / `PlayerHeadshot` (player favoriting exists;
reuse the star, do not rebuild it).

**Product Owner checkpoint:** how many players to show (decided 2026-12-13:
up to 4, by this season's points per game, with a "+N more" link to the team
roster).

**Decisions (Product Owner, 2026-12-12):** under-23 players' growth against
last season, with a toggle to compare over the last 10 games (TEAMCARD-12).

**Decisions (Product Owner, 2026-12-13):** one young players section, and
this is it: "Make the young core 25 and under". The cut-off is 25 and under,
with no rookie or games limit, matching API-TEAMCARD-07's young players
(established players such as Hughes or Celebrini count). A separate Young
players section (a TEAMCARD-14 draft, never merged) is dropped.

**Scope (measures are PM recommendations from the design; flag at review if
they read wrong):** roster with `birthDate`; this and last season's
skater/goalie summaries (existing routes, season parameter); a pure builder
in `features/my-hockey/utils`: age at the season's start date, points per
game for skaters (min 10 GP each season), save percentage for goalies,
up/down/new trend; compact rows with headshot and star, value, and a trend
arrow with a text label (not color alone); "First season" when there is no
last-season line. Leave room in the section heading for TEAMCARD-12's toggle.

**Exclusions:** the last-10 toggle; new API fields beyond API-TEAMCARD-03.

**Acceptance:** only players 25 and under at season start; trends match the
measure; section hidden when no player qualifies.

**Verify:** unit tests for age boundaries (25 vs 26 on the cut-off date),
minimum games, goalies, first-season players; Playwright screenshot.

**Decisions (Product Owner, 2026-12-13, answering the open questions):**

1. Source: "Everyone": every NHL roster player 25 and under, trades
   included, from the roster route (not API-TEAMCARD-07's `youngPlayers`,
   which lists only the team's own picks).
2. Measure: "Growth since last season" stays (the last-10 toggle is
   TEAMCARD-12).
3. Rows: up to 4, as recommended at the checkpoint.
4. Modes: tanking mode only.

**Implementation choices (for Product Owner review):**
- Ages are taken on the regular season's first day (2026-09-29 this
  season), as the API counts its young core; a birthday that day already
  counts (Product Owner, 2026-12-13: "Fix it", after a first build used
  September 15). The card reads the day from the league schedule's earliest
  regular-season game (Eastern date), or the team's own schedule while the
  league's is missing.
- At least 10 games this season to be listed. Last season needs 10 games
  too; with fewer the row reads "First full season", and with no line at
  all "First season".
- Last season's lines are read league-wide, so a player traded in keeps
  his comparison. This season's are the team's.
- Rows: skaters by points per game, then goalies by save percentage, up to
  4. "+N more on the roster" drops the rest open in place, in the same
  order and row style, and "Show fewer" closes them (Product Owner,
  2026-12-13: "a modal ... or an animated drop down"; the in-place drop-down
  was chosen as it suits the card on phones). The drop-down animates in
  and stays still with reduced motion. Top prospects uses the same shared
  `CardMoreRows` (TEAMCARD-04). Each row has
  the player star. The trend is in words ("Up 0.25", "Down .008", "Same as
  last season"); the arrow only repeats it.
- Until API-TEAMCARD-03 ships, the roster has no birth dates: the card asks
  for the roster only, gets no ages, and shows nothing. No season lines are
  requested then.

**Evidence:**
- `pnpm tsc`, `pnpm test` (88 files, 485 tests; new
  `features/my-hockey/utils/youngCore.test.ts`), `pnpm format:check`,
  `pnpm build`: pass.
- `qa/favorite-team-card.spec.mjs`: four "TEAMCARD-05 Verify:" tests (order,
  trend words and "+2 more" with a 26-year-old left out and a traded
  player found league-wide; no birth dates hides the section with no season
  requests; failed season lines hide it with no card error; playoff mode has
  none): 58 of 58 pass in a local Playwright run with mocked responses.
  Spotter and live data: not run.
- Screenshots at 375 and 1280, light and dark, taken locally.

**Release follow-ups:** none.
