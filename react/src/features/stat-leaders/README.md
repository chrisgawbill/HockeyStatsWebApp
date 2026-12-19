# stat-leaders

**Owns:** skater and goalie stat leaders and the leaderboard dialog.

**Routes:** none of its own; shown on `/leagues`.

**Used by other code:** `LeagueStatLeaders`, `StatLeadersContext` (`app/`).

**Uses:** no other feature; `components/PlayerHeadshot`,
`domain/playerCardFormat`.

**Data:** `api/statLeadersApi.ts` (`/player/skater/statLeaders/:stat`,
`/player/goalie/statLeaders/:stat`).

## Behavior notes

### Stat leaders on the Leagues page (HOME-LEAD-01)

The Leagues page's stat leaders (HOME-LEAD-01; on home until HOME-HUB-02) render `StatLeaderCard` as a stat variant of the shared `FavoriteCard` (category, big value, name, TEAM · POS; the star is its own button, the card body opens `StatsLeaderModal`): phones get one "Stat leaders" section with a Skaters / Goalies switch over a 2×2 grid, which a horizontal swipe also switches (`hooks/useHorizontalSwipe`), from 768px both groups show under their own headings (`StatLeadersSection`, `hooks/useMediaQuery`).
