# season

**Owns:** the app-wide season (`SeasonContext`: `SeasonProvider`,
`useSeason()`, `CurrentSeasonScope`) and season helpers (`utils/seasonHelper`).

**Routes:** none; the season rides on `?season=`.

**Used by other code:** nearly every feature, `app/` and
`components/SeasonSelector` read `useSeason()` or the season helpers.

**Uses:** nothing outside itself.

**Data:** none.
