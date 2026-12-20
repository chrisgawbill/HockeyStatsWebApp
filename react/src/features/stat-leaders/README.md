# stat-leaders

**Owns:** skater and goalie stat leaders and the leaderboard dialog.

**Routes:** none of its own; shown on `/leagues`.

**Used by other code:** `LeagueStatLeaders` (`app/`).

**Uses:** no other feature; `components/PlayerHeadshot`,
`domain/playerCardFormat`.

**Data:** `api/statLeadersApi.ts` (`/player/skater/statLeaders/:stat`,
`/player/goalie/statLeaders/:stat`) and `api/statLeadersQueries.ts` (TanStack
Query, ARCH-09: one `statLeadersQueries.category` query per category in
`STAT_CONFIG`, keyed by player type, stat, league and season).
`hooks/useStatLeaders.ts` (`useSkaterLeaderData`, `useGoalieLeaderData`)
combines a group's categories: loading while any loads, an error only when
every category failed, and Try again refetches them all; a category with no
leaders is left out. Query owns caching, retries, refresh on focus and reconnect (once a
minute old), refresh when the API's stats version changes, and Try again
(`refetch`); a failed background refresh keeps what is shown, and a failed
load shows loading again while Try again runs (`lib/queryLoadState`).

## Behavior notes

### Stat leaders on the Leagues page (HOME-LEAD-01)

The Leagues page's stat leaders (HOME-LEAD-01; on home until HOME-HUB-02) render `StatLeaderCard` as a stat variant of the shared `FavoriteCard` (category, big value, name, TEAM · POS; the star is its own button, the card body opens `StatsLeaderModal`): phones get one "Stat leaders" section with a Skaters / Goalies switch over a 2×2 grid, which a horizontal swipe also switches (`hooks/useHorizontalSwipe`), from 768px both groups show under their own headings (`StatLeadersSection`, `hooks/useMediaQuery`).
