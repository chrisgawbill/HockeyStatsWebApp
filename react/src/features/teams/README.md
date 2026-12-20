# teams

**Owns:** the team list and the team page (hero, schedule strip, roster and
lines, player stats dialog, injuries) and the league team list hook.

**Routes:** `/leagues/teams` (`/teamList` redirects there), `/team/:teamId`.

**Used by other code:** `hooks/useListOfTeams` (`matchup` as a named
exception); `TeamPage` (`app/TeamRoute`, which passes the follow star);
`PlayerSeasonStatsDialog` (`app/AppPlayerSlots`, the stats dialog slot);
`hooks/useInjuryRows` (`app/MyHockeyRoute`, home's card injuries).

**Uses:** `schedule` and `standings` context files (named exceptions); shared
`domain/scheduledGame`, `domain/scheduleContract`, `domain/standingsTeam`,
`components/PlayerHeadshot` and `components/PlayerStatsDialog`; the follow star
from `app/`.

**Data:** `api/teamsApi.ts` (`/team/:teamId`, `/team/roster/:triCode`,
`/team/lines/:triCode`, `/team/schedule/:triCode`, player summaries, Corsi
and faceoffs), `api/injuriesApi.ts` (`/team/injuries/:triCode`) and
`api/teamsQueries.ts` (TanStack Query, ARCH-09: `teamsKeys` and
`teamsQueries.list` (one key per league and season, shared by the team list,
team page and matchup, so it is fetched once), `.season` (the team page's
season batch, shaped by `utils/teamSeasonData.ts`), `.lines` (NHL only,
never blocking the roster), `.injuries` (one per team, shared by the team page
and home's card) and `.playerSeasonStats` (the stats dialog)). Query owns caching, retries, refresh on focus and reconnect (once a
minute old), refresh when the API's stats version changes, and Try again
(`refetch`); a failed background refresh keeps what is shown, and a failed
load shows loading again while Try again runs (`lib/queryLoadState`).

## Behavior notes

### Team page injuries (TEAMCARD-09)

Team pages (TEAMCARD-09) show the same list in an "Injuries" section under the roster (`teams` `TeamInjuriesSection`, anchor `#injuries`, current NHL season only): every player through the shared `WhosBackList` (the card's `TeamInjuries` adds its heading and shows three rows, "+N more injured" opening the rest in place through the shared `CardMoreRows` and `WhosBackRowItem`, like Top prospects and Young core; TEAMCARD-16), with its own `SectionLoadState` loading and error with Try again; `useInjuryRows` returns a load state, which the card shows only when ready.
