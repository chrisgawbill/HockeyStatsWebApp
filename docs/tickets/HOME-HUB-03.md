# HOME-HUB-03 — The nav becomes Home, Leagues, Rink Quest, and the top bar keeps only Share, Notifications and Sign in

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA (split approved in [HOME-HUB-01](HOME-HUB-01.md); the
Product Owner asked on 2026-12-16 to start the front-end tickets in order).

**How the work is built (Product Owner, 2026-12-16):**

- **Reusable components by design.** One favorite card component for every
  league; league, team and settings are passed in as config or props.
  Nothing league-specific is hard-coded in a shared component.
- **Front end built for reuse** wherever it makes sense; no spaghetti code.
  Follow [code conventions](../code-conventions.md).
- **CSS modules only, no inline styling.** One exception: a `style` prop may
  set a CSS custom property whose value comes from data or a runtime
  measurement (team colors, measured heights), read by the module.
- **Delivery:** its own PR, one squashed commit authored as Chris, with no AI
  or co-author lines; screenshots for the Product Owner before merge.

**Goal:** On a phone the bottom nav has three tabs, Home, Leagues and Rink
Quest, and the top bar holds only Share, Notifications and Sign in (the
avatar when signed in). The desktop header has the same three destinations.
The league toggle and season picker leave the header and live on the Leagues
page.

**Dependencies:** [HOME-HUB-02](HOME-HUB-02.md) (the Leagues page and the
`lib/appRoutes.ts` paths) merged first.

**Read:** HOME-HUB-01 Decisions; `components/PageHeader.tsx` and its
module, `components/useHeaderSearch.ts`, `components/HeaderSearchBox.tsx`,
`components/MobileSearchOverlay.tsx`, `lib/appRoutes.ts`,
`features/my-hockey/components/TankingModeBody.tsx` ("Lottery board"),
`lib/homeSections.ts`.

**Product Owner checkpoint:** screenshots of the header and bottom nav at
375 and 1280, light and dark, before merge.

**Decisions:**

- 2026-12-12, Product Owner: bottom nav Home, Leagues, Rink Quest; Leagues
  takes the Schedule tab's place; Standings and Team List leave the nav. The
  top bar keeps only Share, Notifications and Sign in. The desktop header also
  becomes Home, Leagues, Rink Quest. Search stays site-wide; where it sits is
  the PM's call.
- 2026-12-16, Product Owner (HOME-HUB-01 decision 14): the season picker
  also stays on home, as a dropdown in the title; that is HOME-HUB-04.
- 2026-12-16, PM: search keeps its current places (the desktop header box
  and the phone search button); only the league toggle and season picker
  leave the header.

**Scope:**

- Nav items come from one list built on `APP_PATHS` (Home, Leagues, Rink
  Quest); Rink Quest stays hidden outside the NHL view, as now.
- The Leagues tab is current on `/leagues` and its three sub-pages, and on
  a team or game page reached from them (the existing `activeNavPath` route
  state).
- The header drops `LeagueToggle` and `SeasonSelector`; Share,
  Notifications and Sign in / the avatar stay; nothing else moves.
- Back-button fallbacks and source labels that name Schedule, Standings or
  Team list keep working (they already use `APP_PATHS`).
- The favorite team card's "Lottery board" opens the Leagues page at the
  board (`/leagues#draft-lottery`-style address through the route table,
  landing below the app bar with focus on the board, as TEAMCARD-16 does on
  home).

**Exclusions:** no home change (HOME-HUB-04); no desktop layout rethink
(its own later ticket).

**Acceptance:**

- Phone: three bottom tabs; the top bar shows Share, Notifications and Sign
  in only; no league or season control in the header on any page.
- Desktop: the header shows Home, Leagues, Rink Quest and search; no league
  or season control.
- The Leagues tab is current on `/leagues`, its sub-pages and pages opened
  from them.
- "Lottery board" lands on the Leagues page's board below the app bar with
  focus on it.
- Pages still follow the league and season picked on the Leagues page.

**Verify:** update the specs that pick the league or season in the header
(`league-toggle`, `pwhl-league`, `src/test/fixtures/leaguePicker.mjs`)
to pick them on the Leagues page; `qa/leagues-page.spec.mjs` gains
"HOME-HUB-03 Verify:" tests for the nav and the lottery link.

**Evidence:** none yet.

**Release follow-ups:** none yet.
