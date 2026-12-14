# TEAMCARD-01 — Favorite team card shell on the home page

Delivery rules: [development workflow](../agent-development.md).

**Status:** ACTIVE (started by the Product Owner 2026-12-12)

**Goal:** A signed-in user with an NHL favorite team sees a card for their
primary team at the top of the home page, above Up next: team badge, name,
record, league rank and next game, in MD3 colors from the team palette on a
thin stripe, badge and accents only. The card picks tanking or playoff mode
from the nightly playoff odds; the mode bodies come in later tickets.

**Dependencies:** None to start. Uses the primary flag from
[API-TEAMCARD-01](API-TEAMCARD-01.md) when present and falls back without it.
The mode needs [API-TEAMCARD-04](API-TEAMCARD-04.md)'s odds; without them the
card shows the header and next game only. Every other TEAMCARD ticket builds
on this one.

**Read:** [design](../favorite-team-card-design.md) (Experience, Styling,
Already in the app, Code placement, decisions 1-6, 12, 14, 17 and 18);
[architecture](../architecture.md) headings "My Hockey (FEED-01)", "Home
sections load on their own (HOME-LOAD-01)", "Game previews on /matchup
(PREVIEW-01)"; sources `react/src/app/LandingPage.tsx`,
`features/my-hockey/components/UpNextStrip.tsx`,
`features/my-hockey/utils/feedSelection.ts`, `lib/teamColor.ts`,
`lib/teamListData.ts`, `features/standings/hooks/StandingsContext.tsx`.

**Product Owner checkpoint:** Experiential
review before closing: 375 and 1280 screenshots, light and dark, for a
tanking team and a playoff team, including where the secondary accent
appears (proposed at this review).

**Decisions (Product Owner, 2026-12-12):** card on top of home above Up next;
follows the primary favorite team (fallback first Diehard, then earliest
favorite, until API-TEAMCARD-01 deploys); mode by simulated playoff odds,
over 25% playoff, exactly 25% or less tanking; from opening night the odds
are used as they are, labeled as projections; no odds → a neutral card;
hidden in the team's off-season until opening night (a playoff team from
its playoff elimination or Cup win; a team that misses the playoffs keeps
its tanking card, with lottery odds, until the draft lottery is done —
revised by the Product Owner 2026-12-12); "Projections" becomes "Estimates" after the team's 10th
game;
`@material/material-color-utilities` with the stored primary as the seed and
the stored secondary as a custom accent on chips and progress bars (tonal
fallback when too pale); team color only on the stripe, badge and small
accents, the rest the existing dark gray; light mode keeps the normal card
surface with team color on the same set.

**Decision (Product Owner, 2026-12-14, in TEAMCARD-07):** the odds carry
no "Projections" or "Estimates" label in either mode; the tanking caption
reads "12% playoff odds" and playoff mode's odds row is dated "Updated
<night>". This replaces the label rule in the decisions above and scope
item 6 (`getOddsLabel` removed).

**Scope:**

1. **Placement and visibility:** new component files in
   `features/my-hockey/components/`, rendered by `LandingPage` between the
   intro and `UpNextStrip`, NHL view only. Hidden when signed out, while
   auth is restoring, with no NHL favorite, and in the team's off-season
   (pure, unit-tested rule, until the next regular season's first game):
   a playoff team from its last playoff game as the eliminated team or Cup
   winner; a team that misses the playoffs from the end of the draft
   lottery. Between its elimination (NHL standings' eliminated indicator)
   and the lottery, that team stays in tanking mode whatever its odds.
   Lottery end: a per-season draft lottery date in `lib/` (hidden from the
   day after), unless an NHL API field that marks the lottery as run is
   found; record which was used (design, Still open).
2. **Primary team (pure, unit tested):** the favorite with `isPrimary`, else
   the first Diehard, else the earliest favorite; NHL favorites only.
   `FavoriteTeam` gains optional `isPrimary` (missing reads as false).
3. **Team scheme:** add `@material/material-color-utilities`; a `lib/`
   helper builds the scheme from the team's `primary` (seed) and `secondary`
   (custom color) for the current theme and returns stripe, badge, accent,
   secondary (chips and progress bars) and on-accent colors. When the
   secondary fails AA against the card surface (white or pale secondaries)
   or is missing, the secondary role falls back to a tonal shade from the
   scheme. Unit tests check contrast in both themes for several teams,
   including dark-colored ones and white/pale secondaries.
4. **Header:** `TeamLogo` badge, name, W-L-OTL and points, league rank from
   the standings context, linking to `/team/<triCode>`.
5. **Next game:** reuse the my-hockey team games fetch and `selectNextGame`;
   link through `lib/gamePath.ts`; "No games scheduled" when none.
6. **Odds and mode:** a `my-hockey` API module for
   `GET /standings/playoff-odds` (shared with TEAMCARD-07) and a pure mode
   rule in `lib/` (`playoffOdds > 25` → playoff), unit tested at 25 and
   just above. The odds carry a "Projections" label through the team's
   10th game and "Estimates" from the 11th (unit tested at 10 and 11). No odds → the **neutral card**: header
   and next game, no mode body or mode tag.
7. **Mode body slots** that render nothing until TEAMCARD-03 / -06 fill them.
8. **Load states:** `SectionLoadState` with Try again; the card holds its
   space while loading; a failed card never hides Up next.
9. **Docs:** record the card and the new cross-feature read (`my-hockey`
   reads `standings` `useStandingsData`) in `architecture.md`.

**Exclusions:** mode content; the Make primary menu item (TEAMCARD-02); the
second strip (TEAMCARD-11); the playoff series card (TEAMCARD-13).

**Acceptance:** card above Up next for a signed-in user; follows the primary
or fallback team; team color only on stripe, badge and accents in both
themes; mode follows the odds threshold; next game link opens the preview or
game page; no horizontal scroll at 375; one failed fetch shows the card's own
error only.

**Verify:** unit tests for primary resolution, mode threshold, scheme and
contrast; Playwright `react/qa/favorite-team-card.spec.mjs` against a mocked
API ("TEAMCARD-01 Verify: …" titles): placement, hidden states incl. the
off-season for a playoff team, a lottery team before and after the
lottery date, odds 25 vs 26, neutral card with no odds, projection label,
colors limited to stripe/badge/accents, a pale-secondary team, error and
retry, 375/1280 light/dark.

**Evidence:**

- Repo checks (`react/`), branch `feature/favorite-team-card`: `pnpm tsc`
  PASS; `pnpm test` PASS (76 files, 394 tests; new unit tests for primary
  resolution, mode threshold and eliminated override, odds label, off-season,
  scheme and contrast); `pnpm format:check` PASS; `pnpm build` PASS.
- `qa/favorite-team-card.spec.mjs`: syntax checked. Spotter run NOT RUN:
  skipped at the Product Owner's call (2026-12-12) to merge without it.
- Lottery end: no NHL API field marks the lottery as run, so
  `lib/draftLotteryDates.ts` (per-season date) is used; the 2025-26 date
  must be confirmed.
- Fix 2026-12-12 (Product Owner report from the live site, PHI primary):
  the card showed no record or rank. Cause: the card, its lottery spot
  (TEAMCARD-03) and its clinch strip (TEAMCARD-06) matched standings rows
  by the numeric NHL team id, but `StandingsTeam.id` is the tri-code (the
  team page matches it that way); the browser spec's mocks used the same
  wrong shape, so they passed. Fixed to match by tri-code
  (`findStandingsRow`, unit tested); the spec's standings mocks now use the
  tri-code. The corrected spec fails 19 of 37 tests on main 338d0aa and
  passes 37 of 37 with the fix (local Playwright run against a production
  build, not Spotter).
- Product Owner experiential review: pending. Choices still open from the
  screenshots: the fidelity scheme for black-primary teams (PIT, BOS, OTT);
  the darker tonal shade for pale secondaries (PIT gold); the Lottery chip
  without odds for a team eliminated before the playoffs; hiding the card
  when a past season is selected; calling the odds endpoint before
  API-TEAMCARD-04 deploys (a 404 gives the neutral card).
- Merged to main without the Spotter run or the experiential review, at the
  Product Owner's call (2026-12-12); the ticket stays ACTIVE until both.

**Release follow-ups:** none.
