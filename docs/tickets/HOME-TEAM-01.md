# HOME-TEAM-01 — Favorite-team card at the top of home

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA

**Goal:** A signed-in fan opens the home page and, above Up next, sees one card
about their primary favorite team that answers the question that matters at
this point of the season: "how is the tank going?" for a lottery team, or
"when do we clinch, and who do we play?" for a playoff team. After the team
clinches, the card becomes a celebratory playoff look with a Clinched badge
and a countdown to Game 1.

**Dependencies:**

- Frontend, done: FAN-01 (tiers), FEED-02 (home keeps only Up next),
  HOME-LOAD-01 (`SectionLoadState`), HOME-LOTTERY-01 (lottery board),
  PREVIEW-01 (matchup previews), WPR-02 (`TeamFormPanel`), AHL-01 (NHL-only
  home parts), AERO-06/07 (aero-md3-core glass and `ds-*` primitives).
- Backend (HockeyStatsAPI), not yet written, only for parts that need new
  data: injuries, top prospect, player birth dates for the young core, and a
  stored primary team if the Product Owner picks that option. Each would get
  its own `API-*` ticket before the frontend part that uses it.
- Follow-up idea, not in this ticket: the "Who's back" tracker on every team
  page once its data source exists.

**Read:** `app/LandingPage.tsx`; `features/my-hockey/components/UpNextStrip.tsx`;
`features/standings/hooks/StandingsContext.tsx` (`draftLotteryOdds`),
`utils/playoffRaceHelper.ts`, `utils/clinchStatus.ts`;
`features/draft-lottery/utils/draftLotterySim.ts`; `lib/teamColor.ts`,
`lib/teamForm.ts`, `lib/teamDna.ts`, `lib/gamePath.ts`; architecture headings
Frontend Standard, My Hockey (FEED-01), Fan categories (FAN-01), Home sections
load on their own (HOME-LOAD-01), League toggle (AHL-01).

**Product Owner checkpoint:** Decide before affected work; screenshots of each
mode at 375 and 1280, light and dark, for experiential acceptance.

1. **Primary team.** Favorites have tiers but no "primary". Options:
   (a) derive it: the first Diehard team in favorites order, else the first
   favorite; (b) a "Make primary" item in `FavoriteCategoryMenu`, stored by the
   API (new field, backend ticket). PM recommends (a) now, (b) later if wanted.
2. **Second card.** With two or more favorites, show a swipeable second card
   (`lib/useHorizontalSwipe`, like HOME-LEAD-02) for the next team, or one
   card only? Recommend one card first, the swipe as a follow-up.
3. **Mode rule.** When is a team in Tanking vs Playoff mode? Options:
   (a) in a playoff spot or within N points of the cutline → Playoff, else
   Tanking; (b) by the existing `PlayoffRaceStatus` (`eliminated` or
   tragic number ≤ X → Tanking); (c) a fixed date split (e.g. Tanking only
   after the trade deadline). Also: what the card shows early in the season
   before standings mean much, and in the off-season (hide, or a last-season
   recap).
4. **Odds model.** Playoff odds, projected seed and simulated Cup odds do not
   exist today: the playoff race is a deterministic points-only model
   (`derivePlayoffRace`). Options: (a) a frontend Monte Carlo over the
   remaining schedule with a simple points-percentage win model, seeded like
   the lottery sim; (b) a backend-computed model cached daily; (c) an outside
   odds feed. The clinch-scenario strip ("Clinch tonight with a win plus a STL
   loss") needs tonight's games and the same tiebreak caveats the playoff race
   already states. Recommend (a), labelled as an estimate.
5. **Light mode.** The brief says the rest of the card stays "the existing dark
   gray"; the app also has a light theme. Recommend the existing card surface
   in each theme, with team color only on the stripe, badge and accents.
6. **Clinched look.** The Aero (glass) treatment for the clinched moment:
   confirm it applies to the whole card or only the badge and countdown, and
   whether the clinched look lasts until Game 1 or through the playoffs.

**Decisions:** none yet.

**Data source options (not chosen; Product Owner decides, each a backend
ticket):**

- *Top prospect:* NHL web API team prospects list (names, positions, no
  ranking); the app's own AHL data (HockeyTech) for affiliate stats, ranked by
  a simple rule; a paid prospect database API (e.g. Elite Prospects); a short
  Product-Owner-curated list per team.
- *Trade deadline* (not on the card yet; needed if a deadline countdown or
  "sellers" note is wanted): a curated deadline date plus manual moves; a paid
  contracts/transactions API (e.g. PuckPedia); NHL.com transaction news.
- *Injuries ("Who's back"):* the app has no injury data today. Options: the
  NHL web API has no official injury feed; a paid sports-data feed (e.g.
  SportsData.io, Rotowire); an unofficial public endpoint (fragile, terms to
  check); a curated list. This also gates the team-page tracker.
- *Young core:* roster birth dates are not in the frontend types; the NHL
  roster payload has them, so this is a mapper change in the API, not a new
  source. "Progress" = this season vs last season per game (points for
  skaters, save % for goalies).

**Scope (proposed, confirm at checkpoint):**

- A new home section rendered by `LandingPage` between the intro and
  `UpNextStrip`, NHL view only, signed in with at least one favorite team;
  signed out, no favorites, or the AHL view: nothing (Up next keeps its own
  signed-out prompt). Its own loading and error through `SectionLoadState`;
  a failed part (e.g. injuries) hides that row only.
- Header for both modes: team logo badge, name, record and league rank, next
  game (linked through `getGamePath`, so a future game opens its preview).
- *Tanking mode:* record and league rank; lottery spot and first-pick odds
  from `draftLotteryOdds` (no new lottery data); top prospect; young core
  (under-23 players and their progress); next game.
- *Playoff mode:* clinch-scenario strip; playoff odds; projected seed; likely
  first-round opponent (linked to the matchup page); simulated Cup odds;
  "Who's back" injury rows; next game.
- *Clinched:* Clinched badge (reusing `CLINCH_STATUS_META` wording) and a
  countdown to Game 1 when the schedule has it, else "Game 1 date TBA"; Aero
  glass treatment per decision 6.
- Styling: Material Design 3 dynamic color generated from the team's color
  (`lib/teamColor`), used only on a thin top stripe, the team badge and small
  accents (chips, odds figures); the card surface, text and borders stay the
  app's existing card styles. Contrast for accents checked in both themes
  (`toDarkModeAccentColor`, `getContrastTextColor`).
- Architecture: the card reads `standings`, `draft-lottery`, `schedule` and
  `my-hockey`/`after-action-reports` favorites. Record the new cross-feature
  exceptions (or move the pure pieces it needs to `lib/`) in the architecture
  Frontend Standard and add a heading for this card when it ships.

**Exclusions:** Do not rebuild what exists: lottery odds and simulation,
playoff race in standings, matchup previews, team form, full schedule,
special-teams ranks (Team DNA), player favoriting. Link to them instead. No
AHL or PWHL card. No push notifications for clinch scenarios. No trade-deadline
row until a source is chosen.

**Acceptance (draft, final at checkpoint):**

- Signed out, no favorite team, or AHL view: no card; home otherwise unchanged.
- Lottery-mode team: lottery spot and first-pick odds match the draft lottery
  board for the same standings.
- Playoff-mode team: the clinch scenario names real games tonight, or is
  hidden when none apply; projected seed and opponent agree with the odds
  model's most likely outcome.
- Clinched team: badge and countdown; countdown ends at the scheduled Game 1
  start without a network call.
- Rows without data (no prospect source yet, no injuries, no Game 1 date) are
  hidden, not shown empty.
- Team color appears only on the stripe, badge and accents; 375 and 1280,
  light and dark, readable with no page horizontal scroll.

**Verify:** unit tests for the mode rule, primary-team choice, lottery-spot
lookup, clinch-scenario builder and odds model (seeded); a
`react/qa/home-team-card.spec.mjs` Playwright spec (`HOME-TEAM-01 Verify:`)
with mocked standings and schedules for each mode, signed out, AHL and a failed
part; Spotter on the pushed branch.

**Evidence:** none yet.

**Release follow-ups:** none yet.
