# Favorite team card design

Intended behavior for the favorite-team card at the top of the home page. The
tickets listed at the end own scope, state and evidence; this document owns
what the card should do. Current behavior lives in
[architecture](architecture.md) once each ticket ships.

**Status:** IDEA. Requested by the Product Owner 2026-12-12; open questions
decided 2026-12-12 (see [Product Owner decisions](#product-owner-decisions)),
with the items under [Still open](#still-open) left undecided. Recording
this design does not start any ticket.

## Experience

A signed-in fan opens the home page and sees one card about their team before
anything else: is the season about the draft or the playoffs, and what happens
next. The card follows the user's **primary** favorite team. It is colorful in
the team's colors without being loud.

- **Placement:** on the landing page, below the intro and above the Up next
  strip. NHL view only (the AHL view hides it, as it hides Up next). Hidden
  when signed out, with no NHL favorite team, and in the off-season; the Up
  next sign-in prompt stays the signed-out entry point.
- **Primary team:** one favorite team is primary and sets the card's colors.
  The user picks it with **Make primary** in the favorite star's menu.
- **Second card:** a user with a second NHL favorite can swipe to a second
  card for it, in that team's own colors (first release).
- **Always shown:** team logo badge, team name, record (W-L-OTL, points) and
  league rank, and the next game (linked through `lib/gamePath.ts`, like the
  Up next rows).
- **Mode:** by the team's simulated playoff odds: **over 25% → playoff
  mode**, 25% or less → tanking mode (a pure, unit-tested rule).

### Tanking mode

- Record and league rank (shared header above).
- Lottery spot and odds at the first pick: the team's position in the
  existing `useStandingsData().draftLotteryOdds` list and its
  `draftLotteryOdds` value. Links to the draft lottery section. No new
  lottery data.
- Top prospect: one prospect with name, position, current team/league and
  why they rank first (draft slot, or adjusted points per game), from the
  free NHL web API and the ranking rule in decision 7.
- Young core: the team's under-23 players and their growth against last
  season, with a toggle to compare over the last 10 games instead.
- Next game.

### Playoff mode

- Clinch-scenario strip: one line for tonight, for example "Clinch tonight
  with a win plus a STL loss", or "Clinched" / "Eliminated" / no strip when
  nothing can change tonight. The strip also shows playoff odds.
- Playoff odds, projected seed and the likely first-round opponent.
- Simulated Stanley Cup odds. All odds are labeled as estimates.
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
  accents only.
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
| Prospects | API-TEAMCARD-02, API-TEAMCARD-07 (ranking) | Free sources only (decided 2026-12-12): api-web.nhle.com `/v1/prospects/{team}` plus per-player lookups for draft details and current club, cached weekly. `/v1/draft/rankings/now` lists draft-eligible players, kept for a later idea. Elite Prospects is not used. |
| Player ages | API-TEAMCARD-03 | `/team/roster/:triCode` has no birth date today. |
| Last-10-game player totals | API-TEAMCARD-08 | For the young core's last-10 toggle. |
| Playoff odds, seed, opponent, Cup odds | API-TEAMCARD-04 | Simulated nightly on the API; also drives the mode. |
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

Decided by the Product Owner 2026-12-12 (relayed from a linked session).
Tickets carry these forward; do not reopen them.

1. **Primary team:** add a **Make primary** option now. It needs the API
   flag (API-TEAMCARD-01). Until that deploys, the card falls back to the
   first Diehard, then the earliest favorite.
2. **Mode switch:** by simulated playoff odds; over 25% is playoff mode,
   25% or less is tanking mode.
3. **Off-season:** hide the card. Early season and the playoffs are not
   decided (see [Still open](#still-open)).
4. **Odds:** simulated on the API once a night after the last game, cached,
   and the same odds served to everyone. No simulation in the browser.
   Labeled as estimates.
5. **Colors:** `@material/material-color-utilities`. The app's stored team
   primary color is the seed; the secondary color is a custom accent.
6. **Light mode:** the normal card surface, team color on accents only.
7. **Top prospect:** free sources only (the NHL web API).
   - Prospects drafted within the last year rank by draft position;
     first-round picks from that draft are in automatically.
   - After a year, prospects rank by points per game in their current league
     with a simple per-league adjustment; draft position is the fallback.
   - Confirm that `/v1/player/{id}/landing` `seasonTotals` covers non-NHL
     leagues (API-TEAMCARD-07, first step).
8. **Young core:** under-23 players' growth against last season, with a
   toggle to compare over the last 10 games.
9. **Clinched look:** Aero glass only on the Clinched badge and the Game 1
   countdown; the rest stays MD3.
10. **Second card and team-page "who's back":** both are built in the first
    release.

Earlier decisions: injury and trade deadline sources are still the Product
Owner's pick from the options listed in API-TEAMCARD-05 and API-TEAMCARD-06.

### Still open

Each has a PM recommendation for the Product Owner; affected tickets wait on
them only where they say so.

- **Early season:** what the card shows before the odds mean much.
  *Recommend:* use the odds from the first night like any other; add an
  "early" note under them until each team has played 10 games.
- **During the playoffs:** what the card shows once Game 1 starts, and for a
  team that did not make it or was knocked out. *Recommend:* next game and a
  plain "Playoffs" label until the team is out, then hide the card as in the
  off-season; a series tracker is a future idea.
- **Off-season boundaries:** *Recommend:* from the end of the Stanley Cup
  Final until the team's first regular-season game.
- **No odds available** (API not deployed, or the night's run failed):
  *Recommend:* show the last cached odds with their date; with none at all,
  show the header and next game only, with no mode body.
- **Ranking merge and goalies (top prospect):** how last year's draftees and
  older prospects combine into one order, and what goalies rank by.
  *Recommend:* last year's first-rounders first by draft position, then
  every other prospect by adjusted points per game, using draft position
  for anyone without a usable current-league line (including goalies, and
  players under 10 games).
- **Per-league adjustment values:** *Recommend:* a small table in API
  configuration (AHL, KHL, SHL, Liiga, NCAA, the three CHL leagues, USHL and
  the main European junior leagues), proposed by the API agent and approved
  by the Product Owner on samples; an unlisted league uses draft position.
- **Last-10 comparison base:** *Recommend:* the last 10 games' rate against
  this season's rate before them.
- **Second card layout:** *Recommend:* swipe on phones, both cards side by
  side from 1024px; the second team is the next favorite in tier order.
- **Team-page placement:** *Recommend:* a "Who's back" section after the
  roster, with its own anchor.
- **Where the secondary accent appears:** *Recommend:* proposed at the
  TEAMCARD-01 screenshot review.

## Tickets

Frontend: [TEAMCARD-01](tickets/TEAMCARD-01.md) through
[TEAMCARD-12](tickets/TEAMCARD-12.md). Backend (HockeyStatsAPI):
[API-TEAMCARD-01](tickets/API-TEAMCARD-01.md) through
[API-TEAMCARD-08](tickets/API-TEAMCARD-08.md). Order is in the
[ticket index](agent-ticket-index.md#dependency-outline).
