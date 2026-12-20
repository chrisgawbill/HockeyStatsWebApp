# standings

**Owns:** standings (league, conference, division, wild card), the playoff race
panel, the clinch legend and the standings hook with its league scope.

**Routes:** `/leagues/standings` (`/standings` redirects there).

**Used by other code:** `StandingsContext` (`useStandingsData`; `app/`;
`my-hockey` mounts `StandingsLeagueScope` to pin a card's league; `my-hockey`,
`teams` as named exceptions). `StandingsTeam` lives in `domain/standingsTeam`, the clinch
levels in `domain/clinchStatus`.

**Uses:** `schedule` (games context, a named exception, for the playoff race;
race math in `domain/playoffRace.ts`).

**Data:** `api/standingsApi.ts` (`/standings`) and `api/standingsQueries.ts`
(TanStack Query, ARCH-09: `standingsKeys`, `standingsQueries.season(season,
league)`, which splits the standings into conference, division and lottery
lists with `utils/standingsSlices.ts` in the fetch, so each list keeps its
identity until the standings change). Query owns caching, retries, refresh on focus and reconnect (once a
minute old), refresh when the API's stats version changes, and Try again
(`refetch`); a failed background refresh keeps what is shown, and a failed
load shows loading again while Try again runs (`lib/queryLoadState`). `useStandingsData()` reads the
pinned league of the nearest `StandingsLeagueScope`, else the selected one; a
failed load shows every list empty with "Couldn't load standings.". The draft
lottery board shares this query.
