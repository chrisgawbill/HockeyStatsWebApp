# teams

**Owns:** the team list and the team page (hero, schedule strip, roster and
lines, player stats dialog, injuries) and the league team list context.

**Routes:** `/leagues/teams` (`/teamList` redirects there), `/team/:teamId`.

**Used by other code:** `ListOfTeamsContext` (`app/`, `matchup`);
`PlayerStatsDialog`, `api/teamsApi` and player-stats helpers (`favorite-players`).

**Uses:** `schedule` (games, API, model, helpers), `standings` (context,
`StandingsTeam`), `favorite-players` (headshot, stats dialog),
`after-action-reports` (`FavoriteTeamButton`), `my-hockey` (`useInjuryRows`),
`season`.

**Data:** `api/teamsApi.ts` (`/team/:teamId`, `/team/roster/:triCode`,
`/team/lines/:triCode`, `/team/schedule/:triCode`, player summaries, Corsi
and faceoffs).

## Behavior notes

### Team page injuries (TEAMCARD-09)

Team pages (TEAMCARD-09) show the same list in an "Injuries" section under the roster (`teams` `TeamInjuriesSection`, anchor `#injuries`, current NHL season only): every player through the shared `WhosBackList` (the card's `TeamInjuries` adds its heading and shows three rows, "+N more injured" opening the rest in place through the shared `CardMoreRows` and `WhosBackRowItem`, like Top prospects and Young core; TEAMCARD-16), with its own `SectionLoadState` loading and error with Try again; `useInjuryRows` returns a load state, which the card shows only when ready.
