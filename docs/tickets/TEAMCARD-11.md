# TEAMCARD-11 — Second favorite as a slim strip

Delivery rules: [development workflow](../agent-development.md).

**Status:** ACTIVE (started 2026-12-13 at the Product Owner's request: "Start it"; screenshots reviewed and merge approved 2026-12-13; Spotter not run)

**Goal:** A user with two or more NHL favorite teams sees a slim strip for
their second team under the main card: logo, record, a mode tag ("Playoff
race" or "Lottery") and one stat, in that team's own colors.

**Dependencies:** [TEAMCARD-01](TEAMCARD-01.md). Run after the mode tickets
that edit the card's shell, not in parallel with them.

**Read:** [design decisions 11, 15 and 23, Still open](../favorite-team-card-design.md#product-owner-decisions)
`components/TeamLogo`; TEAMCARD-01's mode
rule, scheme helper and odds module.

**Product Owner checkpoint:** screenshots before closing, including the PM
default for the playoffs (the strip shows the series score).

**Decisions (Product Owner, 2026-12-12):** build it in the first release; a
slim strip with logo, record, mode tag and one stat: playoff odds in playoff
mode, the lottery spot in tanking mode; tapping the strip opens that team's
page.

**Scope:** the second team is the next NHL favorite after the primary in tier
order (then earliest favorite); a strip component in `features/my-hockey/components/`
using the second team's scheme (stripe or badge accent, the mode tag as a
chip in the secondary role); the mode from the same rule and odds as the main
card (no mode tag on a neutral strip; hidden in that team's off-season, by the same rule as the main card);
the whole strip is one link to `/team/<triCode>`; loads after the main
card; its failure hides only the strip; hidden with one
NHL favorite.

**Exclusions:** more than one strip; mode bodies on the strip.

**Acceptance:** strip shows the right team, record, tag and stat; its colors
are its own team's; the main card is unaffected by a strip failure.

**Verify:** unit tests for second-team selection and the stat per mode;
Playwright at 375/1280 light/dark, a failing strip, one favorite only.

**Decisions (Product Owner, 2026-12-13, after the screenshots):** "Strip
alone, then merge":

- **Playoffs stat:** the series score, as the PM default proposed, counted
  from the team's own final playoff games in its latest round (the same
  count the off-season rule uses, so no API change): "Round 1 vs BOS"
  before a game is final, then "Up 3-2 vs BOS", "Down 1-2", "Tied 2-2", and
  "Won 4-2 vs BOS" until the next round's games are scheduled.
- **Strip alone:** when the main card hides for the primary team's
  off-season, the strip stays on its own while the second team has a season
  to show (for example, a second team still in the playoffs). It still
  waits for the card's standings and schedule, and hides with the card when
  signed out, for a past season or on a card error.

**Built to the recommendations:**

- **Stat wording:** "62% playoff odds" in playoff mode and "Lottery spot
  No. 4" in tanking mode, as the main card words them; a tanking team
  outside the lottery list, or a neutral strip, has no stat.
- **Second team:** the next NHL favorite after the primary in tier order,
  the earliest favorite first within a tier (`selectSecondTeam`).
- **Look:** one row, under the card and the same width: a 4px stripe on the
  left and a 36px badge ring in the team's colors, its name and "W-L-OTL ·
  N pts", then the mode chip in the team's secondary role over the stat in
  its accent. Its own landmark, "Your second team", outside the card's.
- **Superseded by TEAMCARD-15 (2026-12-15):** the strip is now the collapsed
  state of an accordion (`components/CollapsedTeamCard.tsx`): a button that
  expands that team's card in place, no longer a link to its team page.

**Evidence:**

- Branch `feature/team-card-second-team` from main 92981a1. New
  `lib/playoffSeries.ts` (series count shared with `lib/teamOffSeason.ts`),
  `selectSecondTeam` and `describeStripStat` in
  `utils/favoriteTeamCard.ts`, `components/SecondTeamStrip.tsx`;
  `toTeamColorProperties` moved to `lib/teamScheme.ts` for both.
- Repo checks (`react/`): `pnpm tsc` PASS; `pnpm test` PASS (90 files, 527
  tests; new tests for second-team selection, the stat per mode and the
  series score); `pnpm format:check` PASS; `pnpm build` PASS.
- `qa/favorite-team-card.spec.mjs`, ten "TEAMCARD-11 Verify:" tests (team,
  record, tag, odds, own colors and the team-page link; one NHL favorite
  shows no strip; tanking shows the lottery spot; playoffs show the series
  score; the strip alone in the primary team's off-season; a failing
  schedule hides only the strip; 375/1280 light/dark with no horizontal
  scroll): 69 of 69 in the file pass in a local Playwright run
  against a production build (not Spotter). Spotter: NOT RUN. Live data:
  NOT RUN.
- Screenshots: 375 and 1280, light and dark, plus the tanking and series
  strips, taken locally for the Product Owner checkpoint.

**Release follow-ups:** none.
