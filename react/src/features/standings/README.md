# standings

**Owns:** standings (league, conference, division, wild card), the playoff race
panel, the clinch legend and the standings context.

**Routes:** `/leagues/standings` (`/standings` redirects there).

**Used by other code:** `StandingsContext` (`app/`, `my-hockey`, `teams`);
`StandingsTeam` (`draft-lottery`, `teams`); `utils/clinchStatus` (`my-hockey`).

**Uses:** `schedule` (games context, for the playoff race; race math in
`domain/playoffRace.ts`), `season`.

**Data:** `api/standingsApi.ts` (`/standings`).
