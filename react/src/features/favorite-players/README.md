# favorite-players

**Owns:** favorite players (max 10), the starred headshot, player cards and the
Monday Weekly Player Report.

**Routes:** `/weekly-report`, `/weekly-report/:weekStart`.

**Used by other code:** `FavoritePlayerStar` (`app/AppPlayerSlots`, the star
slot on every `components/PlayerHeadshot`); `FavoritePlayersRow`
(`app/MyHockeyRoute`, home's row slot); `FavoritePlayersContext` (`app/`, and
`my-hockey`, `after-action-reports` as named exceptions). Its types and
`weeklyReportTitle` live in `domain/favoritePlayer`, the card initials and
team line in `domain/playerCardFormat`.

**Uses:** no other feature; the stats dialog comes from the
`components/PlayerSlots` slot, the headshot from `components/PlayerHeadshot`.

**Data:** `api/favoritePlayersApi.ts` (`/api/favorite-players`,
`/api/weekly-player-reports`, `/api/push/weekly-report`), read through
`api/favoritePlayersQueries.ts` (ARCH-11).

## Behavior notes

### Favorite players and Weekly Player Report (WPR-01)

`features/favorite-players` owns favorite players (max 10) and the Monday report. `PlayerHeadshot` is the reusable headshot with a corner `FavoritePlayerStar` button (own button, so tapping the photo keeps the host's behaviour; signed-out and limit messages show as a fixed toast; hidden when the API predates favorite players, i.e. `GET /api/favorite-players` 404s). `FavoritePlayersProvider` (mounted in `index.tsx` beside `AfterActionReportsProvider`) reads favorites, the reports (`/api/weekly-player-reports`) and the one push switch (`/api/push/weekly-report`) through `favoritePlayersQueries`, each keyed on the session and removed from the cache on sign-out (ARCH-11): all refresh on focus and reconnect once a minute old, the report inbox also polls every 15 minutes while the tab is visible and follows stats changes. Favorites, tier and label, push mutes, read marks and the push switch are optimistic mutations (`lib/optimisticMutation.ts`) that roll back when the save fails; a failed read mark shows the report unread again. `hooks/useWeeklyReport.ts` reads one frozen report for the page (a 404 shows the empty state). The bell inbox merges weekly reports with After Action Reports by time and sums both unread counts; the switch sits under the phone-notification controls. `/weekly-report[/:weekStart]` renders the frozen report (opening marks it read) and the favorites list with unstar buttons. Weekly pushes carry `kind: "weekly-report"`; `sw.js` posts the read token and opens `#/weekly-report/<weekStart>` (`wpr-navigate` / `wpr-report-read` messages). The API (HockeyStatsAPI, API-WPR-01) builds reports Monday ~9:00 ET for the previous Monday–Sunday ET week and skips league-break weeks. STAR-01 put the starred headshot on leaderboard dialog and scoring-summary rows and a bare `FavoritePlayerStar` before box-score names (no photos there); the leaderboard dialog hides its Pos column at ≤576px so names fit. `domain/playerHeadshot.ts` holds the NHL default-mug URL the player lists fall back to. Since FEED-02, `FavoritePlayersRow` (originally HOME-FAV-01) appears on My Hockey, with season and last-game lines on each card; since HOME-HUB-04 My Hockey is home. WPR-02 adds a "Favorite teams" section below the players for reports that carry API-WPR-02's frozen `teams[]` (none on older reports): `WeeklyReportTeamCard` shows the week's results and the shared `components/TeamFormPanel` built with `buildTeamForm` from the frozen `formGames`, in fan-tier order and the team's accent color. `TeamFormPanel` (with `PointsPaceSparkline` and `SplitBars`) moved from `features/teams` to `components/`; pages pass placement via `className` and a unique `headingId`.

### Fan categories (FAN-01)

Each favorite team and player carries a display-only `tier` (`diehard` | `fan` | `curious`, default `fan`) and an optional `label` (max 24 graphemes), edited with `PATCH /api/favorites/:triCode` and `/api/favorite-players/:playerId` (`updateTeamCategory` / `updatePlayerCategory`, optimistic with rollback). API modules default a missing `tier`/`label`, so an older API still works. Shared presentation lives outside the features: `domain/favoriteCategory.ts` (tiers, badge text, tier sort, grapheme count), `components/FavoriteCategoryMenu.tsx` (portal popover opened by the starred `FavoriteTeamButton` / `FavoritePlayerStar`), and `components/FavoriteRowSection.tsx` + `FavoriteCard.tsx` (vertical home cards, picture straddling the top border). `favorite-players/FavoritePlayersRow` feeds those and is composed by home (sorted Diehard, Fan, Curious); the "Your teams" row (`FavoriteTeamsRow`) left with HOME-HUB-04, so a team's menu is on its team page star.
