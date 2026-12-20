# player-compare

**Owns:** comparing two or three skaters or goalies side by side.

**Routes:** `/compare?players=<id>,<id>[,<id>]`; the URL contract is
`domain/comparePath.ts`.

**Used by other code:** `PlayerComparePage` (`app/App.tsx` route only).

**Uses:** no other feature; `components/PlayerHeadshot`,
`domain/playerCardFormat`.

**Data:** `api/playerCompareApi.ts` (`/player/skater/summary`,
`/player/goalie/summary`) and `api/playerCompareQueries.ts` (TanStack Query,
ARCH-09: `playerCompareQueries.seasonPool(season)`, both summaries indexed by
player id, read by `hooks/useSeasonPlayerPool`). Query owns caching, retries, refresh on focus and reconnect (once a
minute old), refresh when the API's stats version changes, and Try again
(`refetch`); a failed background refresh keeps what is shown, and a failed
load shows loading again while Try again runs (`lib/queryLoadState`).

## Behavior notes

### Player comparison (COMPARE-01)

`features/player-compare` owns `/compare?players=<id>,<id>[,<id>]` (plus the app's `season=`), two or three skaters or goalies side by side. `domain/comparePath.ts` is the URL contract (`parseComparePlayerIds`: drops non-numeric/non-positive and repeated ids, max 3; `getComparePath`), shared with the entry point, a "Compare" link beside Close in `teams` `PlayerStatsDialog` (reached from roster rows and favorite player cards), so neither feature imports the other. The page makes two calls, the league-wide `/player/skater/summary` and `/player/goalie/summary` (every player since API-COMPARE-01, with `teamTriCodes`, `shots`, `shootingPct`), which feed both the picker and the table. `utils/compareSlots.ts` turns the URL ids into columns: the first found player sets the group, an id with no season line gets an `unknown` slot and a player from the other group an `otherGroup` slot, each with Remove; picking or removing replaces `players=` (no history entry). `PlayerPicker` is an ARIA combobox over `utils/playerSearch.ts` (2+ letters, accent-insensitive word prefixes, last-name matches first, then games played, 8 results, picked players excluded). `CompareTable` renders `utils/compareStats.ts` rows (skaters GP, G, A, P, PPG = points per game, +/-, SOG, S%, TOI/GP; goalies GP, W, GAA, SV%, SO); `utils/bestValue.ts` marks each row's best (GAA lower, GP never, every tied leader, values compared at displayed rounding, all-tied rows and missing values unmarked). The stat-label column is sticky and a third player scrolls inside the table (`overflow-x: auto`, positioned so hidden "(best)" text is clipped there), never the page. Headshots use `domain/playerHeadshot.ts` `getSeasonHeadshotUrl` with the last listed team; the roster-dialog formatters (`formatSavePct`, `formatGaa`, `formatPlusMinus`, `formatMinutesSeconds`) live in `domain/statFormat.ts`.
