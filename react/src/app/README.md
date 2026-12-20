# app

**Owns:** the app shell: `index.tsx` (root providers: the query client
through `AppQueryProvider`, auth, favorite teams,
After Action Reports through `ReportsProvider`, favorite players, install
prompt capture), `App.tsx` (HashRouter, league
and season providers, the schedule provider, routes; standings, stat
leaders and the team list read their queries where they are shown), `RedirectGate` (old paths),
`GamePreviewRedirect`, `ReportsProvider` (hands the reports provider the
favorite teams' `teamListRevision`), `AppHeaderSlots`, `AppPlayerSlots` (the
favorite star and stats dialog for `components/PlayerSlots`), `MyHockeyRoute`
(home with its slots filled), `TeamRoute` (the team page with its follow
star), `LeaguesPage` and `DraftLotteryBoard`.

**Routes:** every route is declared in `App.tsx`; page paths live in
`config/appRoutes.ts` (`APP_PATHS`).

| Path                                                        | Page                                  |
| ----------------------------------------------------------- | ------------------------------------- |
| `/`                                                         | `app/MyHockeyRoute` (`MyHockeyPage`)  |
| `/leagues`                                                  | `app/LeaguesPage`                     |
| `/leagues/schedule`, `/leagues/standings`, `/leagues/teams` | `schedule`, `standings`, `teams`      |
| `/team/:teamId`                                             | `app/TeamRoute` (`TeamPage`)          |
| `/game/:gameId`                                             | `game-detail` `GameDetailPage`        |
| `/matchup`, `/compare`                                      | `matchup`, `player-compare`           |
| `/weekly-report[/:weekStart]`                               | `favorite-players` `WeeklyReportPage` |
| `/board-game`, `/diagnostics`                               | `board-game`, `diagnostics`           |

**Used by other code:** nothing; `app/` is the top layer.

**Uses:** any feature, to compose pages and mount providers; shared code.

**Shared pieces documented here:** the account (`lib/auth`, `AccountCorner`,
`SignInDialog`), the header and nav (`PageHeader`, `PillNav`,
`LeaguePagesNav`), the share button, and the league toggle (`hooks/LeagueContext`).

**Decisions:** [0001 — Site-wide account](../../../docs/decisions/0001-site-wide-account.md),
[0005 — Leagues page has no visible title](../../../docs/decisions/0005-leagues-page-no-visible-title.md).

## Behavior notes

### Server data client (ARCH-08)

`queryClient.ts` builds the app's one TanStack `QueryClient` from
`config/queryDefaults.ts` (stale time, refetch on focus and reconnect, and
`retry`/`retryDelay` from `lib/retryPolicy.ts` with `READ_RETRY_POLICY`).
`AppQueryProvider`, outermost in `index.tsx`, provides it, subscribes once to
the stats-version check (`hooks/statsVersion`) and then invalidates every
query except those whose `meta` sets `SKIP_STATS_INVALIDATION`, and lazy-loads React Query Devtools only when `import.meta.env.DEV`
(production builds ship none). `index.tsx` also passes `READ_RETRY_POLICY` to
`AuthProvider` (`sessionRetryPolicy`), since `lib/` reads no config.

### Signed-in data in the cache (ARCH-11)

`UserDataScope` (inside `AuthProvider`, around the favorites and reports
providers) watches the session token. When the user signs out or another
account signs in, it removes every query whose `meta` sets `USER_DATA` and
whose key does not hold the current token (`removeOtherSessionsUserData`),
so no favorites, reports or push settings stay in the cache.

### Site-wide account

Sign-in is optional and shared by every page. `lib/auth/AuthContext.tsx` (`AuthProvider`/`useAuth`, mounted in `app/index.tsx`) owns the app session token; `lib/auth/authApi.ts` exchanges Google Identity Services credentials for it. Discord sign-in (API-AUTH-02) is OAuth code plus PKCE in `lib/auth/discordAuth.ts`: `useAuth().signInWithDiscord()` keeps the state and verifier in sessionStorage (every access guarded) and leaves for Discord; on return to the app root `AuthProvider` removes `code`/`state` from the URL, checks the state, and posts `/api/auth/discord`; a cancel, deny or mismatched state leaves the user signed out. The global header (`components/AccountCorner.tsx`) shows `SignInIconButton` when signed out (SIGNIN-01: the bell's glass circle with a person figure, opening `SignInDialog` with Google and Discord; `lib/auth/signInProviders.ts` hides a provider whose `VITE_*_CLIENT_ID` was not set at build time) and its `notifications` slot (the After Action Report bell) plus avatar menu when signed in. The home Up next strip's signed-out prompt uses `components/SignInButton.tsx` (a "Sign in" text button opening the same `SignInDialog`); Rink Quest's pre-game screen opens `SignInDialog` from a pixel-style `GameButton` "Sign in". `GoogleSignInButton` is used only inside the dialog. Features react to `useAuth().token` for their own sync; nothing else stores credentials. `useAuth().isRestoring` is true while a saved token is being checked on load, so signed-out prompts (the home Up next strip's sign-in line) do not flash for returning users. Service worker access goes through `lib/serviceWorker.ts` `getServiceWorkerContainer()`: Firefox private windows keep `navigator.serviceWorker` but set it to undefined, and the root favorites providers crashed the whole app on it.

### Leagues page and app routes (HOME-HUB-02)

`config/appRoutes.ts` holds the app's page paths (`APP_PATHS`): `/leagues`, and Schedule, Standings and Team list at `/leagues/schedule`, `/leagues/standings` and `/leagues/teams`. Links, nav items, back-button fallbacks and source-page labels use it instead of path strings; API paths are not in it. `app/LeaguesPage` (`/leagues`) shows the pill row, then the league toggle and season picker (the app-wide league and season; since HOME-HUB-03 the only place to switch league), which stand in for a visible title (HOME-HUB-06; the h1 "Leagues" is visually hidden), then stat leaders and, in the NHL view, the draft lottery board. The pill row is `components/PillNav` (a list of `{ label, path }` links on the design system's `.ds-nav-link`, the current page marked `aria-current="page"`, tighter on phones so four pills fit at 375px), given `LEAGUE_PAGE_LINKS` (Overview for `/leagues` itself, then Schedule, Standings and Team list; HOME-HUB-06) by `components/LeaguePagesNav`, which renders it first in the page, with its own spacing, on the Leagues page and the three sub-pages, so the row never moves between them and every sub-page leads back to the Leagues page. `app/RedirectGate`, above `LeagueProvider` in `App`, sends the old `/schedule`, `/standings` and `/teamList` (and unknown `/leagues/…` pages, to `/leagues`) to their new paths with the query and hash kept and the history entry replaced (`getRedirectPath`, `buildRedirectTarget`); it sits above the providers so their `?league=`/`?season=` upkeep never runs on the old address. A `#<id>` hash on the Leagues page (the card's `#draft-lottery`) is landed below the app bar and focused by `hooks/useLandOnHashSection.ts`.

### Home sections load on their own (HOME-LOAD-01)

The Leagues page's skater leaders, goalie leaders, the draft lottery and standings each show their own state through `components/SectionLoadState` (the shared `LoadingState` spinner, or `ErrorState` with Try again re-running only that fetch, in space held at about the loaded height; the section heading stays outside it). Leader groups load and fail separately; the lottery and standings share the one standings fetch, so they error and recover together. The stat leaders and the lottery board are shared components (`stat-leaders/components/LeagueStatLeaders`, `app/DraftLotteryBoard`); since HOME-HUB-04 only the Leagues page renders them (`qa/home-loading.spec.mjs` checks them there).

### App nav (HOME-HUB-03)

`components/PageHeader` has three nav items: Home, Leagues and Rink Quest (desktop header and phone bottom nav, same list). The Leagues tab is current on `/leagues` and its sub-pages (`config/appRoutes.ts` `isPathInSection`; Home is current only on `/`), shown by `aria-current="page"` on the design system's nav link. The header holds no league or season control: the league toggle and season picker live on the Leagues page. The share button, bell, avatar (or sign-in button) and the phone back arrow (all `.ds-icon-button` glass circles) share one size, `--header-control-size` on `.nav-bar` in `PageHeader.module.css` (36px on desktop, 40px on phones, where they sit together at the right of the top row), read by each control's own CSS module.

### Header slots (ARCH-03)

The header is shared code and imports no feature: `app/AppHeaderSlots` (inside `ListOfGamesProvider` in `App`) fills `components/HeaderSlots` with the After Action Report `NotificationBell` (given the favorite teams and `setTeamPushMuted` from `favorite-teams`) and the loaded season's games, and `PageHeader`, wherever a page renders it, passes them on as props: the bell to `AccountCorner`'s `notifications` slot, the games to `useHeaderSearch(games)` (completed games only; teams come from `getTeamList(league)`). With no provider (unit tests) the corner has no bell and search lists teams only. `components/SeasonSelector` is props-driven (season, season ids, `onChange`, label format); `LeaguesPage` passes it the app-wide season and the last ten seasons.

### Share the page (SHARE-01)

`components/ShareButton` sits in `PageHeader`'s phone top bar (`nav-secondary-utility`, so it never renders in the desktop header) before the account controls, styled like the bell; hidden on `/diagnostics`. `lib/sharePage.ts` shares `location.href` as is (hash routes rebuild the view, `season=` included) with the title `<first h1> · Hockey Stats`: `navigator.share` when present (and `canShare` agrees), else the link is copied; a closed share sheet (`AbortError`) is silent, a blocked one (`NotAllowedError`) falls back to copying, anything else shows an error. Messages go through one `role="status"` live region portalled to `body`, shown as a toast under the top bar ("Link copied" for 3s, errors 6s).

### League toggle (AHL-01)

`hooks/LeagueContext.tsx` holds the shown league (`nhl` default, `ahl`), with its pure helpers in `config/league.ts`; it lives in shared `hooks/` rather than a feature because every feature reads it. `LeagueProvider` (inside HashRouter, around `SeasonProvider`) reads `?league=ahl`; NHL URLs carry no league, so NHL requests and links are unchanged. The device remembers the last choice (`localStorage`), and a bare navigation in the AHL view gets `league=ahl` back. The Leagues page's `LeagueToggle` switches in place, or moves to the team list, schedule or home when the page has no twin in the other league (`getLeagueSwitchPath`). Every feature may read `useLeague()` like `useSeason()`; `LeagueScope` shows another league to everything under it without changing the app's league or the remembered one. Game links name their game's league as the game page's own `?gameLeague=` (GAME-LINK-01; `domain/gamePath.ts` `GAME_LEAGUE_PARAM`, `getGamePagePath`, `readGameLeague`), and `game-detail` `GameLeagueScope` wraps the game page in `LeagueScope` for it, so a game opened from home, a report, the bell, a push, search or the matchup page loads its own league whichever league the visitor last picked, and the Leagues page keeps that pick. Each link's league comes from its source: the card's team, the feed's `FEED_LEAGUE`, `AFTER_ACTION_REPORT_LEAGUE` (also in `public/sw.js`), `MATCHUP_LEAGUE`, the report entry, or the shown league for schedule and search. API modules take a `league` argument and send it only for the AHL (`getLeagueQueryValue`). AHL team lookups use `config/ahlTeamListData.ts` (2026-27 HockeyTech ids, codes, logos; no colors) through `getTeamList(league)`, so an AHL `TOR` is never the Maple Leafs. The AHL view hides NHL-only parts: the matchup page and game previews (AHL game links always open `/game/:id`), shot map and game flow, scoring summary and three stars, real lines, Corsi and faceoff categories, playoff race, playoff line, clinch legend, draft lottery, player comparison, and Rink Quest. Boxscore fields the AHL lacks are `null` in the types and left out of tables and totals. Favorites (AHL-02, API-AHL-03) are one list across both leagues: each `FavoriteTeam` and `FavoritePlayer` carries `league` (missing reads as `nhl`), the contexts key every favorite by league plus tri-code or player id, and the favorites API calls add `?league=ahl` for AHL ones (`withLeagueQuery`). Stars and the team button use the shown league; My Hockey cards use the favorite's own league, link with an explicit `?league=` and show an "AHL" tag on AHL ones. After Action Reports, push mutes, the weekly report and the My Hockey games feed read NHL favorites only.
