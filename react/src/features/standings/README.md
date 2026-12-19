# standings

**Owns:** standings (league, conference, division, wild card), the playoff race
panel, the clinch legend and the standings context.

**Routes:** `/leagues/standings` (`/standings` redirects there).

**Used by other code:** `StandingsContext` (`app/`; `my-hockey`, `teams` as
named exceptions). `StandingsTeam` lives in `domain/standingsTeam`, the clinch
levels in `domain/clinchStatus`.

**Uses:** `schedule` (games context, a named exception, for the playoff race;
race math in `domain/playoffRace.ts`).

**Data:** `api/standingsApi.ts` (`/standings`).
