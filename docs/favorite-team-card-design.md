# Favorite team card design

Intended behavior for the favorite-team card at the top of the home page. The
tickets listed at the end own scope, state and evidence; this document owns
what the card should do. Current behavior lives in
[architecture](architecture.md) once each ticket ships.

**Status:** IDEA. Requested by the Product Owner 2026-12-12; open questions
decided 2026-12-12 in three rounds (see
[Product Owner decisions](#product-owner-decisions)); the PM defaults under
[Still open](#still-open) are confirmed at the named reviews. Recording
this design does not start any ticket.

## Experience

A signed-in fan opens the home page and sees one card about their team before
anything else: is the season about the draft or the playoffs, and what happens
next. The card follows the user's **primary** favorite team. It is colorful in
the team's colors without being loud.

- **Placement:** on the landing page, below the intro and above the Up next
  strip. NHL view only (the AHL view hides it, as it hides Up next). Hidden
  when signed out, with no NHL favorite team, and in the team's off-season
  (a playoff team: from its playoff elimination or Cup win; a team that
  misses the playoffs: from the end of the draft lottery; until opening
  night); the Up
  next sign-in prompt stays the signed-out entry point.
- **Primary team:** one favorite team is primary and sets the card's colors.
  The user picks it with **Make primary** in the favorite star's menu.
- **Second card:** a user with a second NHL favorite gets a slim strip for
  it under the main card: logo, record, a mode tag ("Playoff race" or
  "Lottery") and one stat, in that team's own colors (first release).
- **Up to three teams per league (TEAMCARD-17):** the league's favorites
  form one accordion, the primary open and a slim strip per other team in
  tier order. One card component serves every league; `lib/leagueCardConfig.ts`
  sets each league's team limit, primary and sections (only the NHL is
  switched on).
- **Always shown:** team logo badge, team name, record (W-L-OTL, points) and
  league rank, and the next game (linked through `lib/gamePath.ts`, like the
  Up next rows).
- **Mode:** by the team's simulated playoff odds: **over 25% → playoff
  mode**, 25% or less → tanking mode (a pure, unit-tested rule). From
  opening night the card uses that night's odds, with no label (2026-12-14).
  With no odds at all it shows a **neutral card**: header and next game, no
  mode body.

### Tanking mode

- Record and league rank (shared header above).
- Lottery spot and odds at the first pick: the team's position in the
  existing `useStandingsData().draftLotteryOdds` list and its
  `draftLotteryOdds` value. Links to the draft lottery section. No new
  lottery data.
- Top prospect: name, position, current team/league and their real stats
  (for example "1.4 pts/game · OHL"), ranked by the API's blended score
  (decision 7). The card lists the top 5; last year's first-round picks are
  always on the list.
- Young core: every roster player 25 and under, trades included
  (2026-12-13; was under 23), up to 4, and their growth against last
  season, with a toggle to compare their last 10 games with their own
  season average.
- Next game.

### Playoff mode

- Clinch-scenario strip: one line for tonight, for example "Clinch tonight
  with a win plus a STL loss", or "Clinched" / "Eliminated" / no strip when
  nothing can change tonight. The strip also shows playoff odds.
- Playoff odds, projected seed and the likely first-round opponent.
- Simulated Stanley Cup odds, dated "Updated <night>" (no estimates
  label, 2026-12-14).

### Playoff series

Once the team's first playoff game starts, the card becomes a series card:
opponent, series score and next game, until the team is eliminated or wins
the Cup (then the off-season hides it).
- "Who's back": injured players and their expected return.
- Next game.

### Clinched look

Once the team has clinched (NHL `clinchingIndicator` in standings, not the
simulation), playoff mode adds a Clinched badge and a countdown to Game 1
when the playoff schedule has it ("Game 1 date TBD" otherwise). Only the
badge and the countdown use the Aero glass treatment from
`@chrisgawbill/aero-md3-core` (`.ds-aero-glass`, tinted by the team color);
the rest of the card stays MD3 as in the other modes.

## Styling

- Material Design 3 dynamic color through Google's
  `@material/material-color-utilities`: the team's stored **primary** color
  (`lib/teamListData.ts`) is the scheme seed; its stored **secondary** color
  is an MD3 custom color (a second accent role). A team without a secondary
  uses the scheme's own roles.
- Team color appears **only** on a thin top stripe, the team badge (logo
  ring or chip) and small accents (key numbers, the strip's leading icon,
  links). Card surface, text and dividers stay the existing dark gray
  surface tokens. Colorful, not loud.
- Light mode: the normal light card surface, with team color on the same
  set as dark: stripe, badge and small accents.
- The **secondary** color appears on chips (such as the mode tag) and
  progress bars (such as odds bars). When it is too pale for AA contrast on
  the surface (white or near-white secondaries), a tonal shade from the
  scheme replaces it.
- Text on team color meets WCAG AA (reuse `getContrastTextColor` or the
  scheme's on-color role).
- Motion uses the shared `.ds-enter`; reduced motion respected.

## Already in the app (reuse, do not rebuild)

| Need | Existing source |
| --- | --- |
| Lottery odds | `features/standings` `StandingsContext` `draftLotteryOdds`; `features/draft-lottery` |
| Playoff race, magic/tragic numbers | `features/standings/utils/playoffRaceHelper.ts` (points-only, simplified) |
| Clinch indicator | `StandingsTeam.clinchingIndicator`, `standings/utils/clinchStatus.ts` |
| Matchup previews | `/matchup` via `lib/gamePath.ts` |
| Team form | `lib/teamForm.ts`, `components/TeamFormPanel` |
| Full schedule, next game | `my-hockey` `fetchTeamGames`, `utils/feedSelection.ts` `selectNextGame` |
| Special-teams ranks | `lib/teamDna.ts`, `components/TeamDna` |
| Team colors and logos | `lib/teamColor.ts`, `lib/teamLogo.ts`, `components/TeamLogo` |
| Toggles | `components/SlidingToggle` (young core Season / Last 10) |
| Favorites and tiers | `after-action-reports` favorites context, `lib/favoriteCategory.ts` |
| Player favoriting | `favorite-players` `PlayerHeadshot` / `FavoritePlayerStar` |
| Per-section loading | `components/SectionLoadState` (HOME-LOAD-01) |

## New data

| Need | Owner | Notes |
| --- | --- | --- |
| Primary favorite team | API-TEAMCARD-01 | Not stored today; favorites carry `tier` and `label` only. |
| Prospects | API-TEAMCARD-02, API-TEAMCARD-07 (blended ranking) | Free sources only (decided 2026-12-12): api-web.nhle.com `/v1/prospects/{team}` plus per-player lookups for draft details and current club, cached weekly. `/v1/draft/rankings/now` lists draft-eligible players, kept for a later idea. Elite Prospects is not used. |
| Player ages | API-TEAMCARD-03 | `/team/roster/:triCode` has no birth date today. |
| Last-10-game player totals | API-TEAMCARD-08 | For the young core's last-10 toggle. |
| Playoff odds, seed, opponent, Cup odds | API-TEAMCARD-04 | Simulated nightly on the API; also drives the mode. |
| Playoff series score | none | Derived from the season schedule's playoff games (TEAMCARD-13). |
| Injuries ("who's back") | API-TEAMCARD-05 | No source in the app; source is a Product Owner choice. |
| Trade deadline | API-TEAMCARD-06 | Source still open; options listed, none picked. |

API keys (any paid feed) live in HockeyStatsAPI
configuration only, never in the frontend build.

## Code placement (PM recommendation)

The card lives in `features/my-hockey` (it already owns the home Up next
strip and reads the favorites contexts), in its own component files. It adds
one cross-feature read, `standings` `useStandingsData`, recorded in
architecture when it ships. Playoff-race math the card shares with
`StandingsPage` moves to `lib/` with structural input types (as `teamDna`
did) rather than being imported from `standings` or copied. Team-scheme
generation (material-color-utilities) lives in `lib/`.

## Product Owner decisions

Decided by the Product Owner 2026-12-12 in three rounds (relayed from a linked
session). Tickets carry these forward; do not reopen them.

1. **Primary team:** add a **Make primary** option now. It needs the API
   flag (API-TEAMCARD-01). Until that deploys, the card falls back to the
   first Diehard, then the earliest favorite.
2. **Mode switch:** by simulated playoff odds; over 25% is playoff mode.
   Exactly 25% counts as tanking.
3. **Off-season:** (playoff teams; see decision 17 for the rest) from the
   team's elimination (or Cup win) until opening
   night; the card is hidden.
4. **Odds:** simulated on the API once a night after the last game, cached,
   and the same odds served to everyone. No simulation in the browser.
   Labeled as estimates (superseded 2026-12-14: no label; dated "Updated
   <night>", TEAMCARD-07).
5. **Colors:** `@material/material-color-utilities`. The app's stored team
   primary color is the seed; the secondary color is a custom accent, used
   on chips and progress bars, falling back to a tonal shade when its
   contrast is too low (white or pale secondaries).
6. **Light mode:** the normal card surface; team color on the stripe, badge
   and small accents, the same set as dark.
7. **Top prospect:** free sources only (the NHL web API). One blended score
   ranks every prospect. Last year's first-round picks are always on the
   list; after their first year a prospect's score is performance based.
   Confirm that `/v1/player/{id}/landing` `seasonTotals` covers non-NHL
   leagues (API-TEAMCARD-07, first step).
8. **League adjustment:** a published NHL equivalency table, used behind
   the scenes for ranking only. The card shows real stats; an "NHL
   equivalent" number is optional.
9. **Young core:** players 25 and under (changed from under 23 on
   2026-12-13), their growth against last season, with a
   toggle that compares their last 10 games with their own season average.
10. **Clinched look:** Aero glass only on the Clinched badge and the Game 1
    countdown; the rest stays MD3.
11. **First release** includes the second card and the team-page "who's
    back" tracker.
12. **Early season:** use the odds from opening night (no neutral card),
    clearly labeled as projections (superseded 2026-12-14: no label,
    TEAMCARD-07).
13. **Playoffs:** a series card with opponent, series score and next game.
14. **No odds available:** show a neutral card.
15. **Second card:** a slim strip with logo, record, mode tag (for example
    "Playoff race" or "Lottery") and one stat.
16. **Team-page "who's back":** a section under the roster for now.
17. **Off-season for teams that miss the playoffs** (revised by the
    Product Owner the same day, after hearing that hiding at elimination
    would drop the lottery card in March): they keep their tanking card,
    with lottery odds, until the draft lottery is done; then the card hides
    until opening night. Playoff teams are unchanged: hidden from their
    playoff elimination or Cup win.
18. **Projections label:** "Projections" switches to "Estimates" after the
    team's 10th game. Superseded 2026-12-14 (TEAMCARD-07): neither label;
    the odds row is dated "Updated <night>".
19. **First-year prospects:** scored mostly by draft position, with stats
    phased in.
20. **Goalie prospects:** scored by save percentage, with a minimum of games
    played.
21. **Equivalency table:** Rob Vollman's NHLe.
22. **Prospects on the card:** the top 5.
23. **Second strip:** shows playoff odds in playoff mode or the lottery spot
    in tanking mode; tapping it opens that team's page.

Earlier decisions: injury and trade deadline sources are still the Product
Owner's pick from the options listed in API-TEAMCARD-05 and API-TEAMCARD-06.

### Still open

PM defaults, applied unless the Product Owner changes them at the named
review:

- **Strip stat during the playoffs:** the series score (TEAMCARD-11
  screenshots).
- **Goalie minimum games:** 10 games in the current league; fewer uses the
  first-year rule (API-TEAMCARD-07 sample review).
- **Phase-in weights for first-year stats:** the stats' share grows with
  games played, reaching half the score at about 40 games; exact weights
  proposed with the samples (API-TEAMCARD-07 sample review).
- **Leagues missing from Vollman's table:** scored by draft position
  (API-TEAMCARD-07 sample review).
- **How the card knows the lottery is done:** a per-season draft lottery
  date in `lib/` (updated each season; the card hides from the day after),
  unless the TEAMCARD-01 agent finds an NHL API field that marks the lottery
  as run (TEAMCARD-01 screenshots). After elimination a lottery team stays
  in tanking mode whatever its odds. TEAMCARD-01 found no such field (the
  NHL web API reference lists draft picks and rankings, nothing marking the
  lottery as run; the frontend also reaches the NHL only through
  HockeyStatsAPI), so the card uses the per-season date table in `lib/`.

## Future ideas

- **Team page redo:** move "who's back" near the top of the team page as
  part of a later team page redesign (Product Owner, 2026-12-12).
- **Draft-eligible players:** a "who could we draft" view from
  `/v1/draft/rankings/now` (see API-TEAMCARD-02).

## Tickets

Frontend: [TEAMCARD-01](tickets/TEAMCARD-01.md) through
[TEAMCARD-13](tickets/TEAMCARD-13.md). Backend (HockeyStatsAPI):
[API-TEAMCARD-01](tickets/API-TEAMCARD-01.md) through
[API-TEAMCARD-08](tickets/API-TEAMCARD-08.md). Order is in the
[ticket index](agent-ticket-index.md#dependency-outline).
