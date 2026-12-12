# Favorite team card design

Intended behavior for the favorite-team card at the top of the home page. The
tickets listed at the end own scope, state and evidence; this document owns
what the card should do. Current behavior lives in
[architecture](architecture.md) once each ticket ships.

**Status:** IDEA. Requested by the Product Owner 2026-12-12. Recording this
design does not start any ticket; open choices are under
[Product Owner decisions](#product-owner-decisions).

## Experience

A signed-in fan opens the home page and sees one card about their team before
anything else: is the season about the draft or the playoffs, and what happens
next. The card follows the user's **primary** favorite team. It is colorful in
the team's colors without being loud.

- **Placement:** on the landing page, below the intro and above the Up next
  strip. NHL view only (the AHL view hides it, as it hides Up next). Hidden
  when signed out or with no NHL favorite team; the Up next sign-in prompt
  stays the signed-out entry point.
- **Primary team:** one favorite team is primary and sets the card's colors.
  A second favorite may get a swipeable second card (see decisions).
- **Always shown:** team logo badge, team name, record (W-L-OTL, points) and
  league rank, and the next game (linked through `lib/gamePath.ts`, like the
  Up next rows).
- **Mode:** the card shows one of two modes, chosen by a pure, unit-tested
  rule (see decisions).

### Tanking mode

- Record and league rank (shared header above).
- Lottery spot and odds at the first pick: the team's position in the
  existing `useStandingsData().draftLotteryOdds` list and its
  `draftLotteryOdds` value. Links to the draft lottery section. No new
  lottery data.
- Top prospect: one prospect with name, position, current team/league and
  draft slot (source decided in API-TEAMCARD-02).
- Young core: the team's under-23 players and their progress (this season's
  points per game against last season's, goalies by save percentage).
- Next game.

### Playoff mode

- Clinch-scenario strip: one line for tonight, for example "Clinch tonight
  with a win plus a STL loss", or "Clinched" / "Eliminated" / no strip when
  nothing can change tonight. The strip also shows playoff odds.
- Playoff odds, projected seed and the likely first-round opponent.
- Simulated Stanley Cup odds, labeled as simulated.
- "Who's back": injured players and their expected return.
- Next game.

### Clinched look

Once the team has clinched (NHL `clinchingIndicator` in standings, not the
simulation), playoff mode switches to a playoff look: a Clinched badge, a
countdown to Game 1 when the playoff schedule has it ("Game 1 date TBD"
otherwise), and the Aero treatment from `@chrisgawbill/aero-md3-core`
(`.ds-aero-glass` translucent surface tinted by the team color) for that
moment only.

## Styling

- Material Design 3 dynamic color: a tonal scheme generated from the team's
  primary color (`lib/teamListData.ts`).
- Team color appears **only** on a thin top stripe, the team badge (logo
  ring or chip) and small accents (key numbers, the strip's leading icon,
  links). Card surface, text and dividers stay the existing dark gray
  surface tokens. Colorful, not loud.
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
| Swipe between cards | `lib/useHorizontalSwipe`, `components/SlidingToggle` (as HOME-LEAD-02) |
| Favorites and tiers | `after-action-reports` favorites context, `lib/favoriteCategory.ts` |
| Player favoriting | `favorite-players` `PlayerHeadshot` / `FavoritePlayerStar` |
| Per-section loading | `components/SectionLoadState` (HOME-LOAD-01) |

## New data

| Need | Owner | Notes |
| --- | --- | --- |
| Primary favorite team | API-TEAMCARD-01 | Not stored today; favorites carry `tier` and `label` only. |
| Prospects | API-TEAMCARD-02 | Free sources only (decided 2026-12-12): api-web.nhle.com `/v1/prospects/{team}` plus per-player lookups for draft details and current club, cached weekly. `/v1/draft/rankings/now` lists draft-eligible players, kept for a later idea. Elite Prospects is not used. |
| Player ages | API-TEAMCARD-03 | `/team/roster/:triCode` has no birth date today. |
| Playoff odds, seed, opponent, Cup odds | API-TEAMCARD-04 | Simulation; nothing in the app computes this. |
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
generation lives in `lib/`.

## Product Owner decisions

Each has a recommendation; affected tickets name which ones block them.

1. **Primary team choice.** (a) Explicit "Primary team" flag set from the
   favorite star's category menu, stored by the API; until it deploys, fall
   back to the first Diehard, then the earliest favorite. (b) No new data:
   always the first Diehard. *Recommend (a).*
2. **Mode rule.** (a) Tanking when the playoff race status is `eliminated`,
   or after 25 games played when the team is 8+ points below the wild-card
   cutline; otherwise playoff. (b) Tanking whenever the team is outside a
   playoff spot. (c) (a) plus a small switch so the user can flip modes.
   *Recommend (a); (c) later if fans ask.*
3. **Off-season and in-playoffs.** *Recommend:* season over and out → tanking
   (lottery); after Game 1 starts → playoff look with next game only (a
   series tracker is a future idea); off-season → card hidden.
4. **Light mode.** The request names the dark gray surface. *Recommend:* the
   light theme keeps its existing light surface with the same stripe, badge
   and accents.
5. **Dynamic color implementation.** (a) Add Google's
   `@material/material-color-utilities` and derive MD3 tones from the team
   color. (b) No dependency: reuse `lib/teamColor` lightening (not true MD3
   tones). (c) Add a generic seed-to-scheme helper to aero-md3-core (its own
   ticket and release). *Recommend (a).*
6. **Top prospect definition.** The NHL prospects list has no ranking.
   *Recommend:* best (lowest) overall draft pick, newest draft first on
   ties; confirmed on samples in API-TEAMCARD-02.
7. **Young core progress measure.** *Recommend:* points per game this season
   vs last (skaters, min 10 GP each), save percentage for goalies; age is
   the player's age on the season's start date (the convention for
   "under-23"), so a player stays in the list all season.
8. **Simulation model and placement** (API-TEAMCARD-04). *Recommend:* the API
   runs a cached Monte Carlo of the remaining regular season and the bracket
   (win probability from points percentage with home ice; NHL tiebreakers
   modeled as far as the standings payload allows), refreshed with standings,
   rather than running in the browser.
9. **Injury source** (API-TEAMCARD-05) and **trade deadline source**
   (API-TEAMCARD-06): the Product Owner picks from the listed options.
10. **Second card.** Swipeable second card for the next favorite on phones
    and a side-by-side pair from 1024px, or primary only. *Recommend:*
    build it last (TEAMCARD-11), after the single card is accepted.
11. **Who's back on team pages.** *Recommend:* yes, as its own ticket
    (TEAMCARD-09) reusing the card's component.

## Tickets

Frontend: [TEAMCARD-01](tickets/TEAMCARD-01.md) through
[TEAMCARD-11](tickets/TEAMCARD-11.md). Backend (HockeyStatsAPI):
[API-TEAMCARD-01](tickets/API-TEAMCARD-01.md) through
[API-TEAMCARD-06](tickets/API-TEAMCARD-06.md). Order is in the
[ticket index](agent-ticket-index.md#dependency-outline).
