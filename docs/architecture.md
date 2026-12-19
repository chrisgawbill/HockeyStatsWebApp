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
| `hooks/` | Shared React hooks and the app-wide contexts (`LeagueContext`, `ThemeContext`), no hockey rules of their own | `domain/`, `config/`, `lib/` |
| `domain/` | Pure hockey rules: no React, no fetch | `config/`, `lib/` |
| `config/` | Data tables and settings (team lists, routes, league labels, favorite-team limits) | nothing |
| `lib/` | Plumbing with no hockey words: `apiClient`, `auth/` (with `AuthContext`), browser and DOM helpers | nothing |

A shared hook that applies a hockey rule calls `domain/` for it. A rule used by
only one feature stays in that feature's `utils/`. `lib/pwhlMock.ts` is the one
exception to `lib/`'s rule: `apiClient` loads it, and it also reads the PWHL
team table in `config/` (Product Owner, ARCH-05, 2026-12-19).

## Import rules

- A feature imports only itself and shared code.
- Shared code imports no feature and nothing from `app/`.
- Features never import `app/`; `app/` composes features into pages and mounts
  their providers.
- Every feature may read `useLeague()` (`hooks/LeagueContext.tsx`) and
  `useSeason()`; a helper keyed on bare values (a `gameState` string, a date
  string) goes in shared code, not copied and not reached for in another
  feature.
- Shared code that shows a feature's piece takes it from `app/` as a prop or
  slot (the header's bell and search games: `components/HeaderSlots`, filled
  by `app/AppHeaderSlots`).
- Imports use `@/*` (`react/src/*`); no relative climbing (`../../`).
- One shared file is allowed to import features: `lib/pwhlMock.ts` and its
  test fake the features' API DTOs (Product Owner, gap 8 left as is,
  2026-12-19). `react/eslint.config.js` allows them by name; they still may
  not import `app/`, and from shared code they may add only `config/`.

### How the rules are checked

`react/eslint.config.js` turns the three layer rules above into
`import/no-restricted-paths` zones, plus one zone per shared folder for the
directions in [shared folders](#shared-folders); the feature list is read from
`src/features/`, so a new feature is covered without editing the config.
Breaking a rule shows a warning on the import line in the editor and in
`pnpm lint`. `pnpm lint:imports` fails when the warning count differs from
`react/lint-import-baseline.json`: a new bad import raises it, and a pull
request that removes an exception lowers the baseline with
`pnpm lint:imports --update`. The warnings are the temporary exceptions below
and become errors once they are gone (ticket ARCH-07).

### Temporary exceptions

These imports break the rules today. They are recorded, not allowed: no new
import may join this list, and each entry is removed by moving the shared piece
into shared code or passing the other feature's component in from `app/`.

Feature to feature (29 pairs, 111 imports):

| Importer | Imports from |
| --- | --- |
| `after-action-reports` | `favorite-players` (context, API, types, weekly report format) |
| `draft-lottery` | `standings` (`StandingsTeam`) |
| `favorite-players` | `teams` (`PlayerStatsDialog`, API, player-stats helpers), `season` |
| `game-detail` | `favorite-players` (`PlayerHeadshot`, `FavoritePlayerStar`, stats dialog, types), `season` |
| `matchup` | `schedule` (games context, `ScheduledGame`), `teams` (`ListOfTeamsContext`), `season` |
| `my-hockey` | `favorite-teams` (context, types), `after-action-reports` (context), `favorite-players` (context, types, row, star), `standings` (context, `clinchStatus`), `schedule` (games context), `season` |
| `player-compare` | `favorite-players` (`PlayerHeadshot`, `playerCardFormat`), `season` |
| `schedule` | `game-detail` (box score API, broadcast type, helpers), `season` |
| `standings` | `schedule` (games context), `season` |
| `stat-leaders` | `favorite-players` (`PlayerHeadshot`, `playerCardFormat`), `season` |
| `teams` | `schedule` (games, API, model, helpers), `standings` (context, `StandingsTeam`), `favorite-players` (headshot, stats dialog, types), `favorite-teams` (`FavoriteTeamButton`), `my-hockey` (`useInjuryRows`), `season` |

Shared code to feature: none (ARCH-03). `lib/pwhlMock.ts` and its test are
the allowed exception above, not a temporary one.

`features/board-game` is self-contained: it imports no other feature, and only
its streak sync makes network calls. Its internal layering is in its
[README](../react/src/features/board-game/README.md).

## API boundary

The front end calls the deployed API through `VITE_API_URL`. Every call goes
through a feature's `api/` module over `lib/apiClient` (fetch, 15s timeout,
typed `ApiError`). API modules take a `league` argument and send it only for a
league other than the NHL, so NHL requests are unchanged. The design library
has no API or network dependency.

Logo and headshot addresses are built only by `config/assetUrls.ts`
(`teamLogoUrl`, `playerHeadshotUrl`, `defaultHeadshotUrl`), from hosts set by
`VITE_NHL_ASSET_HOST` and `VITE_LEAGUESTAT_ASSET_HOST` (defaults in
`react/.env.example`). Team tables hold a logo file name, not an address; no
component or helper writes an image host. Addresses the API sends are used as
they are.

## Data flow

- **Fetching** lives in a feature's `api/`, one function per endpoint.
- **Loading, caching and refresh** live in the feature's `hooks/` (contexts and
  hooks), which own their load state.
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
├── app/               # Root providers, HashRouter, routes, Leagues page (README)
├── components/        # Shared UI primitives, each with its own CSS module
├── features/          # One folder per feature, each with a README
│   ├── <feature>/     # after-action-reports, board-game, diagnostics, draft-lottery,
│   │   │              # favorite-players, favorite-teams, game-detail, install-prompt,
│   │   │              # matchup, my-hockey, player-compare, schedule, season, standings,
│   │   │              # stat-leaders, teams
│   │   ├── api/       # Typed endpoints over @/lib/apiClient
│   │   ├── components/# Feature UI + colocated CSS modules
│   │   ├── hooks/     # Contexts and domain hooks
│   │   ├── types/     # Domain models and contracts
│   │   └── utils/     # Mappers and pure calculations
├── hooks/             # Shared React hooks, LeagueContext, ThemeContext
├── domain/            # Pure hockey rules (no React, no fetch)
├── config/            # Data tables and settings (team lists, routes, league)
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
