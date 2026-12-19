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

**Data:** `api/scheduleApi.ts` (`/schedule/`, the season schedule).

## Behavior notes

### Schedule game status (SCHED-STATUS-01)

`ScheduleContext`'s backfill fetches the boxscore of past games missing a score or a final state and takes the score, `gameState` and period type from it.
