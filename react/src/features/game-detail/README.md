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
`/schedule/playbyplay/:gameId`), read through TanStack Query in
`api/gameDetailQueries.ts` (`gameDetailKeys`, `gameDetailQueries.game` for the
boxscore and landing together, `gameDetailQueries.playByPlay` for the game
flow and shot map, fetched once the game has started). A live game polls every
`LIVE_POLL_INTERVAL_MS` and stops once it is final; hidden tabs do not poll; a
failed poll keeps what is shown. A final game's data is `'static'`: it is not
refetched on focus, reconnect or a stats change. A preview game refreshes on
return to the tab once a minute old, so it can turn live. The play-by-play
route answering 404 hides the shot views; another failure shows Try again,
which calls `refetch` (ARCH-10).
