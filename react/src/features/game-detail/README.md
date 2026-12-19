# game-detail

**Owns:** the game page: scoreboard, period scores, scoring summary, three
stars, shot map, game flow, team comparison and box score.

**Routes:** `/game/:gameId?gameLeague=<league>`, wrapped by
`app/GamePreviewRedirect` and `GameLeagueScope` (see the
[app README](../../app/README.md#league-toggle-ahl-01)).

**Used by other code:** `GameLeagueScope` (`app/`); `api/liveGameScore`
(`schedule`, live scores and clock, a named exception). The broadcast type lives
in `domain/gameBroadcast`, the live poll interval in `config/livePolling`.

**Uses:** no other feature; `components/PlayerHeadshot` and the
`components/PlayerSlots` star and stats dialog.

**Data:** `api/gameDetailApi.ts` (`/schedule/:gameId`, `/schedule/landing/:gameId`,
`/schedule/playbyplay/:gameId`).
