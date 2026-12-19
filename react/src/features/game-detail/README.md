# game-detail

**Owns:** the game page: scoreboard, period scores, scoring summary, three
stars, shot map, game flow, team comparison and box score.

**Routes:** `/game/:gameId?gameLeague=<league>`, wrapped by
`app/GamePreviewRedirect` and `GameLeagueScope` (see the
[app README](../../app/README.md#league-toggle-ahl-01)).

**Used by other code:** `GameLeagueScope` (`app/`); `api/gameDetailApi`,
`types/gameBroadcast`, `utils/gameDetailHelper` (`schedule`, for box scores).

**Uses:** `favorite-players` (`PlayerHeadshot`, `FavoritePlayerStar`,
`FavoritePlayerStatsDialog`), `season`.

**Data:** `api/gameDetailApi.ts` (`/schedule/:gameId`, `/schedule/landing/:gameId`,
`/schedule/playbyplay/:gameId`).
