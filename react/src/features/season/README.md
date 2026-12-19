# season

**Owns:** the app-wide season (`SeasonContext`: `SeasonProvider`,
`useSeason()`, `CurrentSeasonScope`) and season helpers (`utils/seasonHelper`).

**Routes:** none; the season rides on `?season=`.

**Used by other code:** nearly every feature and `app/` read `useSeason()` or
the season helpers; `app/LeaguesPage` passes them to `components/SeasonSelector`.

**Uses:** nothing outside itself.

**Data:** none.
