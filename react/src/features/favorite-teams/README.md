# favorite-teams

**Owns:** the signed-in fan's favorite teams: the team page star, fan tier and
label, primary team, phone push mute per team, the per-league limit and the
one-time trim notices.

**Routes:** none of its own; the star sits in the `teams` team page header,
and home and the bell read the list.

**Used by other code:** `FavoriteTeamsProvider` (`app/index.tsx`, above the
reports provider), `useFavoriteTeams` (`app/ReportsProvider`,
`app/AppHeaderSlots`, and `my-hockey` as a named exception),
`FavoriteTeamButton` (`app/TeamRoute`, passed to the team page hero). Its types
live in `domain/favoriteTeam`.

**Uses:** shared `lib/` (`apiClient`, `auth`), `config/` (`favoriteTeamRules`,
`league`), `domain/favoriteCategory` and `components/FavoriteCategoryMenu`.

**Data:** `api/favoriteTeamsApi.ts`: `GET /api/favorites` (favorites and trim
notices), `PUT`/`DELETE`/`PATCH /api/favorites/:triCode`,
`PUT /api/favorites/:triCode/push-mute`, `PUT`/`DELETE
/api/favorites/:triCode/primary`, `DELETE /api/favorites/trim-notice`; every
route but the list takes the league query. No local storage.

**Decisions:** [0004 — Up to 3 favorite teams per league](../../../../docs/decisions/0004-three-favorite-teams-per-league.md).

## Behavior notes

### Loading and writes (ARCH-04)

`hooks/FavoriteTeamsContext.tsx` reads `/api/favorites` through
`api/favoriteTeamsQueries.ts` (`favoriteTeamsQueries.snapshot(token)`, keyed
on the session, ARCH-11), the only place that list is fetched; it refreshes
on focus and reconnect once a minute old (picking up another device's
changes) but not on a stats change, and sign-out removes it from the cache.
`hasLoadedFavorites` turns true once that request answers or fails. Every
write (follow, tier and label, primary, push mute, trim notice) is a
`useOptimisticMutation` (`lib/optimisticMutation.ts`): it shows its result at
once, restores the previous favorites and rejects with the existing error
when the save fails, and refetches the list either way. Each saved follow or unfollow raises
`teamListRevision`; `app/ReportsProvider` hands it to the After Action Report
inbox, which refreshes then, because reports follow the followed teams.

### Phone push mute (AAR-02)

The mute is a field of the favorite (`pushMuted`), so it lives here
(Product Owner, 2026-12-19, ARCH-04): `setTeamPushMuted` saves
`PUT /api/favorites/:triCode/push-mute`, optimistic with rollback. The bell's
per-team mute buttons get the favorites and `setTeamPushMuted` as props from
`app/AppHeaderSlots`; the inbox still lists a muted team's reports.

### Favorite team limit (HOME-HUB-05)

Favorite teams are capped per league (API-HUB-01: 3 each,
`config/favoriteTeamRules.ts`, which the card config also reads). `lib/apiClient`
keeps an error response's JSON `body` on `ApiError`; the API's 409
`{ error: "favorite_team_limit", league, limit, message }` becomes
`FavoriteTeamLimitError` (`types/favoriteTeam.ts`) through
`utils/favoriteTeamLimit.ts` `readFavoriteTeamLimit` (falling back to the
attempted league and its rule), and the team page star says "You can follow
up to 3 NHL teams. Unfavorite one first." (`describeFavoriteTeamLimit`).
`readTrimNotices` reads the favorites response's `trimNotices` (none when the
API leaves them out); `dismissTrimNotice` hides one for good, and a 404 means
another device already did.

### Primary team (TEAMCARD-02)

One per league since HOME-HUB-05: a favorite team's menu offers a "Make
primary" toggle above the tiers in each league the rules give a primary
(`hooks/usePrimaryTeamOption.ts`, `allowsPrimaryTeam`; `setTeamPrimary`,
PUT/DELETE `/api/favorites/:triCode/primary` with the league query, other
leagues' primaries untouched, optimistic with rollback through
`utils/favoriteTeamUpdates.ts`). It is hidden while the favorites response
has no `isPrimary` field (the API module keeps it undefined then). The home
team card follows the primary team.
