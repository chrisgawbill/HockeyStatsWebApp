# after-action-reports

**Owns:** favorite teams (team page star, tier, label, primary, per-league
limit), the After Action Report inbox and bell, browser alerts, and phone push
(opt-in, per-team mute).

**Routes:** none of its own; opening a report goes to `/game/:gameId`.

**Used by other code:** `AfterActionReportsContext` and the `afterActionReport`
types (`app/`, `my-hockey`), `NotificationBell` (`app/AppHeaderSlots`, the header's notifications slot),
`FavoriteTeamButton` (`teams` `TeamHero`), `utils/pushNotifications` (`app/`).

**Uses:** `favorite-players` (its context, API, types and weekly report format,
to merge Weekly Player Reports into the bell); shared `lib/` and `components/`.

**Data:** `api/afterActionReportsApi.ts` (`/api/favorites`, `/api/favorites/trim-notice`,
`/api/after-action-reports`), `api/pushApi.ts` (`/api/push/config`,
`/api/push/subscriptions`, `/api/push/notifications`).

**Decisions:** [0004 — Up to 3 favorite teams per league](../../../../docs/decisions/0004-three-favorite-teams-per-league.md).

## Behavior notes

### After Action Reports

`features/after-action-reports` lets a signed-in user favorite teams (team page star) and keeps an inbox of reports, one per completed game a favorite plays from the time it was favorited (a game that started up to 12 hours earlier still counts). The API computes reports on request from cached schedules (the hosted API sleeps, so nothing runs on an in-process timer); the frontend refreshes every 5 minutes while a tab is visible and on refocus. Opening a report (inbox row or browser alert) marks it read and routes to `/game/:gameId`. Browser alerts use the Notification API only while a tab is open, require an explicit opt-in click, and alert each game once per browser. Phone push (AAR-02): the site is an installable PWA (`public/manifest.json`, generated HS icons in `public/icons/` via `react/scripts/generate-icons.mjs`) with a hand-written `public/sw.js` (push + notification click only, no fetch/offline caching) registered at `BASE_URL + sw.js?api=<API origin>` with scope `BASE_URL`. `hooks/usePushNotifications.ts` + `utils/pushNotifications.ts` read `GET /api/push/config`, derive on/off/denied/iOS-install-hint state from the device's real `PushSubscription`, and subscribe/unsubscribe via `/api/push/subscriptions`; sign-out deletes this device's subscription. The bell inbox hosts the opt-in and per-team mute (`PUT /api/favorites/:triCode/push-mute`); with push on, tab-only browser alerts are suppressed. Tapping a notification posts its read token to `/api/push/read`, focuses or opens `#/game/<gameId>`, and tells open tabs to refresh the inbox. Push timing and delivery (API-PUSH-02, owned by HockeyStatsAPI): a push lands ~5–10 minutes after the final horn. Each report pushes once per user (a sent ledger seeded at opt-in, so nothing old is pushed); all-muted games are recorded without sending; no quiet hours.

### Favorite team limit

Favorite teams are capped per league (HOME-HUB-05, API-HUB-01: 3 each, `lib/favoriteTeamRules.ts`, which the card config also reads): `lib/apiClient` keeps an error response's JSON `body` on `ApiError`, the API's 409 `{ error: "favorite_team_limit", league, limit, message }` becomes `FavoriteTeamLimitError` with `after-action-reports` `utils/favoriteTeamLimit.ts` `readFavoriteTeamLimit` (falling back to the attempted league and its rule), and the team-page star says "You can follow up to 3 NHL teams. Unfavorite one first." (`describeFavoriteTeamLimit`).

### Primary team

Primary team (TEAMCARD-02; one per league since HOME-HUB-05): a favorite team's menu offers a "Make primary" toggle above the tiers in each league the rules give a primary (`allowsPrimaryTeam`; `setTeamPrimary`, PUT/DELETE `/api/favorites/:triCode/primary` with the league query, other leagues' primaries untouched, optimistic with rollback through `utils/favoriteTeamUpdates.ts`); it is hidden while the favorites response has no `isPrimary` field (the API module keeps it undefined then). The home team card follows the primary team.
