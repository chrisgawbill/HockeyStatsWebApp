# HockeyStatsWebApp Architecture

The rules every front end change follows. Read this page in full at the start
of a ticket. Feature behavior lives in each feature's `README.md`; dated
Product Owner decisions live in [decisions](decisions/README.md); readability
rules live in [code conventions](code-conventions.md).

## What the app is

An NHL and AHL stats app: a React (Vite) front end that calls the separately
deployed HockeyStatsAPI. This repository holds the front end only; the API
source, its cache, database and AI subprocess live in the `HockeyStatsAPI`
repository, which owns all backend rules.

## Layers

```text
app/                 routes, root providers, page composition
  ↓
features/<feature>/  api/  components/  hooks/  types/  utils/
  ↓
shared code          components/  hooks/  domain/  config/  lib/  styles/
```

An arrow means "may import". Each layer imports only itself and the layers
below it.

## Shared folders

Each shared folder has one rule, so new shared code has one home:

| Folder | Holds | May import (besides itself) |
| --- | --- | --- |
| `components/` | Shared UI primitives, each with its CSS module | any shared folder |
| `hooks/` | Shared React hooks and the app-wide contexts (`LeagueContext`, `ThemeContext`, `SeasonContext`: the season rides on `?season=`), no hockey rules of their own | `domain/`, `config/`, `lib/` |
| `domain/` | Pure hockey rules and the models several features share (`scheduledGame`, `standingsTeam`, `favoriteTeam`, `favoritePlayer`, the schedule contract): no React, no fetch | `config/`, `lib/` |
| `config/` | Data tables and settings (team lists, routes, league labels, favorite-team limits) | nothing |
| `lib/` | Plumbing with no hockey words: `apiClient`, `retryPolicy`, `queryLoadState`, `auth/` (with `AuthContext`), browser and DOM helpers | nothing |

A shared hook that applies a hockey rule calls `domain/` for it. A rule used by
only one feature stays in that feature's `utils/`. `lib/pwhlMock.ts` is the one
exception to `lib/`'s rule: `apiClient` loads it, and it also reads the PWHL
team table in `config/` (Product Owner, ARCH-05, 2026-12-19) and the schedule
contract in `domain/` (ARCH-07).

## Import rules

- A feature imports only itself and shared code, apart from the
  [named exceptions](#named-exceptions).
- Shared code imports no feature and nothing from `app/`.
- Features never import `app/`; `app/` composes features into pages and mounts
  their providers.
- Every feature may read `useLeague()` (`hooks/LeagueContext.tsx`) and
  `useSeason()` (`hooks/SeasonContext.tsx`, helpers in `domain/season.ts`);
  a helper keyed on bare values (a `gameState` string, a date string) goes in
  shared code, not copied and not reached for in another feature.
- Code that shows another feature's piece takes it from `app/` as a prop or
  slot: the header's bell and search games (`components/HeaderSlots`, filled
  by `app/AppHeaderSlots`); the favorite star on every headshot and the
  player stats dialog (`components/PlayerSlots`, filled by
  `app/AppPlayerSlots`); home's favorite players row and card injuries
  (`my-hockey` `MyHockeySlots`, filled by `app/MyHockeyRoute`); the team
  page's follow star (`TeamPage` `renderFavoriteButton`, from
  `app/TeamRoute`).
- Imports use `@/*` (`react/src/*`); no relative climbing (`../../`).
- One shared file is allowed to import features: `lib/pwhlMock.ts` and its
  test fake the features' API DTOs (Product Owner, gap 8 left as is,
  2026-12-19). `react/eslint.config.js` allows them by name; they still may
  not import `app/`, and from shared code they may add only `config/` and
  `domain/`.

### How the rules are checked

`react/eslint.config.js` turns the three layer rules above into
`import/no-restricted-paths` zones, plus one zone per shared folder for the
directions in [shared folders](#shared-folders); the feature list is read from
`src/features/`, so a new feature is covered without editing the config.
Breaking a rule is an error on the import line in the editor and in
`pnpm lint`, which is one of the repository checks.

### Named exceptions

The cross-feature imports the Product Owner kept
([decision 0007](decisions/0007-named-cross-feature-exceptions.md)), each named
by file in `NAMED_EXCEPTIONS` in `react/eslint.config.js`. Any other file of
the same feature is still an error. A new exception needs Product Owner
approval and a line here.

| Importer | May import | Why |
| --- | --- | --- |
| `after-action-reports` | `favorite-players/hooks/FavoritePlayersContext.tsx` | The bell lists the weekly player reports |
| `matchup` | `schedule/hooks/ScheduleContext.tsx`, `teams/hooks/useListOfTeams.ts` | Head-to-head games and both teams' DNA |
| `my-hockey` | the context files of `after-action-reports`, `favorite-players`, `favorite-teams`, `schedule`, `standings` | Home shows the fan's favorites and reports, and mounts a league's own standings and games providers for a card of another league |
| `schedule` | `game-detail/api/liveGameScore.ts` | Live games refresh their score and clock from the box score |
| `standings` | `schedule/hooks/ScheduleContext.tsx` | The playoff race reads the season's games |
| `teams` | `schedule/hooks/ScheduleContext.tsx`, `standings/hooks/StandingsContext.tsx` | The team page and list read standings and the league schedule |

Shared code to feature: none. `lib/pwhlMock.ts` and its test are the allowed
exception above.

`features/board-game` is self-contained: it imports no other feature, and only
its streak sync makes network calls. Its internal layering is in its
[README](../react/src/features/board-game/README.md).

## API boundary

The front end calls the deployed API through `VITE_API_URL`. Every call goes
through a feature's `api/` module over `lib/apiClient` (fetch, typed
`ApiError`). `get()` makes one attempt with a 15s timeout; writes (`post`,
`put`, `patch`, `del`) make one attempt too. TanStack Query owns read retries:
the budget (3 retries after 1s, 2s and 4s, about 70s for the API to wake) and
the retryable statuses live in `config/queryDefaults.ts`, and the one retry
rule in `lib/retryPolicy.ts`. Reads that Query does not run (the session
check in `lib/auth`, the stats-version check, the board game's streak sync)
call `getWithRetry(READ_RETRY_POLICY, ...)`, which applies the same rule, so
no read is retried twice. API modules take a `league` argument and send it only for a league
other than the NHL, so NHL requests are unchanged. The design library has no
API or network dependency.

Logo and headshot addresses are built only by `config/assetUrls.ts`
(`teamLogoUrl`, `playerHeadshotUrl`, `defaultHeadshotUrl`), from hosts set by
`VITE_NHL_ASSET_HOST` and `VITE_LEAGUESTAT_ASSET_HOST` (defaults in
`react/.env.example`). Team tables hold a logo file name, not an address; no
component or helper writes an image host. Addresses the API sends are used as
they are.

## Data flow

- **Fetching** lives in a feature's `api/`, one function per endpoint.
- **Server data** is owned by TanStack Query: caching, retries, polling,
  refresh on focus and reconnect, and Try again. The one `QueryClient` lives
  in `app/` (`app/queryClient.ts`, provided by `app/AppQueryProvider`) with
  defaults from `config/queryDefaults.ts`. Each feature has
  `api/<feature>Queries.ts` with a key factory (`<feature>Keys`) and
  `queryOptions(...)` builders (`<feature>Queries.x(args)`); hooks call
  `useQuery(<feature>Queries.x(args))`, and components never build keys.
  Errors show the section's existing error state, and Try again calls the
  query's `refetch`; hooks read a query's loading and error state through
  `lib/queryLoadState`, so only a load with nothing to show is an error and
  a failed load shows loading again while it is retried. When the API's stats version changes, `app/` invalidates
  every query once (`invalidateQueriesOnStatsChange`), except queries whose
  `meta` sets `SKIP_STATS_INVALIDATION` (data that never changes once
  fetched, such as a finished game's boxscore). Live data polls with a
  `refetchInterval` that is a function of the game state, so polling stops
  when a game ends; hidden tabs do not poll.
  `schedule` (ARCH-08), `standings`, `stat-leaders`, `teams`,
  `draft-lottery` (through standings), `player-compare` and `diagnostics`
  (ARCH-09), `game-detail` and `my-hockey` (ARCH-10), and `favorite-teams`,
  `favorite-players` and `after-action-reports` (ARCH-11) are on Query.
  A context left holding only data is removed: its hook reads the query.
- **Writes** to cached server data are `useMutation`s built by
  `lib/optimisticMutation` (`useOptimisticMutation`): `onMutate` shows the
  change at once, `onError` restores the previous data (the caller shows its
  existing message), `onSuccess` shows the API's answer and `onSettled`
  refetches. A write whose result cannot be guessed (turning phone push on,
  which asks for permission) shows a busy state instead.
- **Signed-in data** (favorites, reports, push settings) is keyed on the
  session token and sets `meta` `USER_DATA`; `app/UserDataScope` removes
  every such query of another session when the user signs out or changes
  (Product Owner, ARCH-11, 2026-12-20), so no user data stays in the cache.
- **UI state** (a chosen day, a filter, a notice dismissed) stays in hooks
  and contexts.
- **Mapping and pure calculation** live in `utils/` (feature-only) or shared
  code (used by more than one feature), with no React and no fetch.
- **Components render** what hooks and utils give them. Each section shows its
  own loading and error state, and Try again re-runs only that fetch.
- Data flows one way: API → hooks → utils → components.

## Components and styling

- **Reusable by design.** A component gets its configuration through props or a
  config object; nothing league-, team- or host-specific is hard-coded in
  shared code.
- **CSS modules only.** Each component keeps its styles in a colocated
  `*.module.css`; tokens and the reset live in `styles/`; the design system's
  `.ds-*` classes are used as they are.
- **No inline styling.** The one exception: a `style` prop may set a CSS custom
  property whose value comes from data or a runtime measurement (team colors,
  measured heights), read by the module.
- **No spaghetti code.** Small named functions, one-directional data flow, no
  reaching across layers; see [code conventions](code-conventions.md).

## Tests

- Unit tests: Vitest (`cd react && pnpm test`), `*.test.ts` next to the code,
  configured in `react/vite.config.ts`. Fixtures and coverage:
  [test documentation](../react/src/test/README.md).
- Browser specs: Playwright `.spec.mjs` in `react/qa/`, named after the flow,
  with test titles that start with the ticket ID and "Verify:"; Spotter runs
  them against a pushed branch ([workflow](agent-development.md#verification)).

## Directory tree

```text
react/src/
├── app/               # Root providers, QueryClient, HashRouter, routes, Leagues page (README)
├── components/        # Shared UI primitives, each with its own CSS module
├── features/          # One folder per feature, each with a README
│   ├── <feature>/     # after-action-reports, board-game, diagnostics, draft-lottery,
│   │   │              # favorite-players, favorite-teams, game-detail, install-prompt,
│   │   │              # matchup, my-hockey, player-compare, schedule, standings,
│   │   │              # stat-leaders, teams
│   │   ├── api/       # Typed endpoints over @/lib/apiClient; <feature>Queries.ts (keys, queryOptions)
│   │   ├── components/# Feature UI + colocated CSS modules
│   │   ├── hooks/     # Contexts and domain hooks
│   │   ├── types/     # Domain models and contracts
│   │   └── utils/     # Mappers and pure calculations
├── hooks/             # Shared React hooks, LeagueContext, ThemeContext, SeasonContext
├── domain/            # Pure hockey rules (no React, no fetch)
├── config/            # Data tables and settings (team lists, routes, league, query defaults)
├── lib/               # Plumbing: apiClient, auth/, browser and DOM helpers
├── styles/            # Global tokens, reset, design system setup
├── test/              # Shared fixtures (README)
└── types/             # Ambient type declarations
```

## Where new facts go

- A rule every folder follows: this page, with Product Owner approval.
- How a feature behaves: that feature's `README.md`, in the same pull request
  as the change.
- A dated Product Owner decision that outlives its ticket: a new file in
  [decisions](decisions/README.md).
- Ticket history, evidence and working decisions: the ticket.
