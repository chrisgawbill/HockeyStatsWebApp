# after-action-reports

**Owns:** the After Action Report inbox and bell, browser alerts, and phone
push (opt-in; the per-team mute buttons in the bell, whose state is the
favorite's, in `favorite-teams`).

**Routes:** none of its own; opening a report goes to `/game/:gameId`.

**Used by other code:** `AfterActionReportsProvider` (`app/ReportsProvider`,
which passes it `teamListRevision` from `favorite-teams`),
`useAfterActionReports` (`my-hockey`), `NotificationBell` (`app/AppHeaderSlots`,
the header's notifications slot, which passes it the favorite teams as
`teams` and `setTeamPushMuted` as `onTeamPushMutedChange`),
`utils/pushNotifications` (`app/`).

**Uses:** `favorite-players` (its context only, a named exception, to merge
Weekly Player Reports into the bell); `domain/favoritePlayer` (report types,
`weeklyReportTitle`); shared `lib/` and `components/`.

**Data:** `api/afterActionReportsApi.ts` (`/api/after-action-reports`),
`api/pushApi.ts` (`/api/push/config`,
`/api/push/subscriptions`, `/api/push/notifications`).

## Behavior notes

### After Action Reports

`features/after-action-reports` keeps a signed-in user's inbox of reports, one per completed game a favorite team (`favorite-teams`) plays from the time it was favorited (a game that started up to 12 hours earlier still counts). The API computes reports on request from cached schedules (the hosted API sleeps, so nothing runs on an in-process timer); the frontend reads the inbox through `api/afterActionReportsQueries.ts` (keyed on the session, removed from the cache on sign-out; ARCH-11), polling every 5 minutes while a tab is visible and refreshing on refocus and on a stats change. Read marks are optimistic mutations (`lib/optimisticMutation.ts`) that roll back when the save fails. Opening a report (inbox row or browser alert) marks it read and routes to `/game/:gameId`. Browser alerts use the Notification API only while a tab is open, require an explicit opt-in click, and alert each game once per browser. Phone push (AAR-02): the site is an installable PWA (`public/manifest.json`, generated HS icons in `public/icons/` via `react/scripts/generate-icons.mjs`) with a hand-written `public/sw.js` (push + notification click only, no fetch/offline caching) registered at `BASE_URL + sw.js?api=<API origin>` with scope `BASE_URL`. `hooks/usePushNotifications.ts` + `utils/pushNotifications.ts` read `GET /api/push/config` (once per page load) and the account switch through `afterActionReportsQueries`; turning the switch on or off is one mutation with a busy state and the existing failure message, not optimistic, since turning on asks for permission first. They derive on/off/denied/iOS-install-hint state from the device's real `PushSubscription`, and subscribe/unsubscribe via `/api/push/subscriptions`; sign-out deletes this device's subscription. Following or unfollowing a team refreshes the inbox: `AfterActionReportsProvider` takes `teamListRevision` and invalidates the inbox query when it changes. The bell inbox hosts the opt-in and the per-team mute buttons, which show the `teams` prop and call `onTeamPushMutedChange` (the favorite's `pushMuted`, saved by `favorite-teams`); with push on, tab-only browser alerts are suppressed. Tapping a notification posts its read token to `/api/push/read`, focuses or opens `#/game/<gameId>`, and tells open tabs to refresh the inbox. Push timing and delivery (API-PUSH-02, owned by HockeyStatsAPI): a push lands ~5–10 minutes after the final horn. Each report pushes once per user (a sent ledger seeded at opt-in, so nothing old is pushed); all-muted games are recorded without sending; no quiet hours.
