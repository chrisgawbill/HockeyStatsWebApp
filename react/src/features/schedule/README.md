# schedule

**Owns:** the league schedule page (day cards, calendar, filters) and the
season games context.

**Routes:** `/leagues/schedule` (`/schedule` redirects there).

**Used by other code:** `ScheduleContext` (`app/`, which also passes the games
to the header search; `matchup`, `my-hockey`, `standings`, `teams` as named
exceptions). The game model lives in `domain/scheduledGame`, the API contract
and its mapper in `domain/scheduleContract`, `hasScore` in `domain/gameStatus`.

**Uses:** `game-detail` `api/liveGameScore` (live scores and clock, a named
exception).

**Data:** `api/scheduleApi.ts` (`/schedule/`, the season schedule) and
`api/scheduleQueries.ts` (TanStack Query, ARCH-08: the `scheduleKeys` factory
and the `scheduleQueries.season`, `.liveGameScore` and `.pastGameScore`
options). Query owns caching, retries, refresh on focus and reconnect, live
polling and Try again; `ScheduleContext` keeps only the chosen day's games
and merges refreshed scores with `utils/liveGameScores.ts`.

## Behavior notes

### Season games on Query (ARCH-08)

`ListOfGamesProvider` reads the season through `useQuery(scheduleQueries.season(season, league))`
(keyed by league and season, so a pinned `league` prop gets its own cache
entry) and keeps its public shape: `loadingListOfGamesData` is the query's
first load (also after Try again from an error), `errorListOfGamesData` is
"Couldn't load the schedule." only when the load failed with nothing to show
(then `listOfGamesData` is empty; a failed background refresh keeps the games
shown), and `refetchGames` clears the chosen day and calls `refetch`. The
chosen day's games reset when the league or season changes. The season
refreshes when the tab regains focus or the network returns once it is a
minute old, and when the API's stats version changes (`app/` invalidates
every query; the fetch-once past-game scores opt out with
`SKIP_STATS_INVALIDATION`).

### Live scores and game status (SCHED-STATUS-01, ARCH-08)

Each game's boxscore score is its own query (`scheduleKeys.liveGame`, over
`game-detail` `fetchLiveGameScore`, one attempt per request, Query retrying),
chosen by `planScoreRefreshes`: an in-progress game polls every
`LIVE_POLL_INTERVAL_MS` (`config/livePolling.ts`) until its boxscore says it
is no longer live (polling pauses while the tab is hidden, and focus
refreshes it); a past game missing a score or a final state fetches its
boxscore once (`staleTime: Infinity`, no refetch on focus or reconnect).
`mergeLiveGameUpdates` swaps the score, `gameState`, period type and clock
into the season's games.
