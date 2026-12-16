# HOME-HUB-02 — A Leagues page holds league-wide content, with Schedule, Standings and Team list under it

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA (split approved by the Product Owner 2026-12-16 in
[HOME-HUB-01](HOME-HUB-01.md); not started).

**How the work is built (Product Owner, 2026-12-16):**

- **Reusable components by design.** Pass configuration in as props: the
  pill list, the redirect table and the page sections are data, not
  hard-coded branches. Nothing league-specific is hard-coded in a shared
  component.
- **Front end built for reuse** wherever it makes sense; no spaghetti code.
  Follow [code conventions](../code-conventions.md).
- **CSS modules only, no inline styling.** One exception: a `style` prop may
  set a CSS custom property whose value comes from data or a runtime
  measurement, read by the module.
- **Delivery:** one squashed commit authored as Chris, with no AI or
  co-author lines.

**Goal:** A fan opens `/leagues` and finds the league-wide content in one
place. At the top are the league toggle, the season picker and pills to
Schedule, Standings and Team list. Below are stat leaders and the NHL draft
lottery. Schedule, Standings and Team list now live at `/leagues/schedule`,
`/leagues/standings` and `/leagues/teams`, and old links still land on them.

**Dependencies:** [HOME-HUB-01](HOME-HUB-01.md) (decisions). None blocking;
this is the first child ticket. HOME-HUB-03 (navigation; not written yet,
see HOME-HUB-01's split) follows and adds the Leagues tab.

**Read:** [HOME-HUB-01](HOME-HUB-01.md) Decisions; `react/src/app/App.tsx`
routes; `react/src/app/LandingPage.tsx` (stat leaders and lottery blocks);
`components/PageHeader.tsx` (`NAV_ITEMS`, back-button fallbacks),
`components/LeagueToggle.tsx`, `components/SeasonSelector.tsx`,
`lib/LeagueContext.tsx`, `features/season/hooks/SeasonContext.tsx`,
`lib/homeSections.ts`; [architecture](../architecture.md) "Home sections
load on their own (HOME-LOAD-01)".

**Product Owner checkpoint:** screenshots of `/leagues` at 375 and 1280,
light and dark, before merge (pill row and page order).

**Decisions:**

- 2026-12-16, Product Owner (HOME-HUB-01 decisions 7, 9, 10): `/leagues`;
  pills at the top of the page, not in the nav bar, route to
  `/leagues/schedule`, `/leagues/standings` and `/leagues/teams`. Old links
  redirect to the matching new page where there is one, otherwise to
  `/leagues`.
- 2026-12-12, Product Owner: the Leagues page holds stat leaders and draft
  lottery odds (NHL only for now), the league toggle and the season picker.
  Schedule, Standings and Team list follow the league and season picked
  there and have no controls of their own.
- 2026-12-16, Product Owner (decision 16): one shared season across home and
  Leagues. The season and league stay app-wide state (`?season=`,
  `?league=`), as today.
- 2026-12-16, PM: this ticket leaves home and the header unchanged. Home
  keeps stat leaders, the lottery and standings until HOME-HUB-04, and the
  header keeps its toggle, picker and nav items until HOME-HUB-03. This
  ticket only points the existing Schedule, Standings and Team List nav
  items at their new paths, so their active highlight still works.

**Scope:**

- **Route paths in one place:** a `lib/appRoutes.ts` (or similar) holds the
  app's page paths (`/leagues`, `/leagues/schedule`, `/leagues/standings`,
  `/leagues/teams`) and the redirect table from the old paths. Every link,
  nav item and back-button fallback that points at Schedule, Standings or
  Team list uses it, not a string literal. API paths are not app routes and
  do not change.
- **Leagues page (`/leagues`):** the page header with the league toggle and
  season picker (the same components and contexts as the header, so picking
  in either place gives the same result), then a reusable pill row (`items`
  of label and path, current pill marked with `aria-current="page"`), then
  stat leaders and, in the NHL view, the draft lottery board. Each section
  still loads on its own and the board keeps its `DRAFT_LOTTERY_SECTION_ID`
  anchor.
- **Sub-pages:** Schedule, Standings and Team list render at their new
  paths, under the same pill row, so a fan can switch between them. Their
  page content does not change.
- **Redirects:** `/schedule` → `/leagues/schedule`, `/standings` →
  `/leagues/standings`, `/teamList` → `/leagues/teams`, keeping `?league=`,
  `?season=` and any other query, and replacing the history entry. An
  unknown `/leagues/<x>` goes to `/leagues`.
- **Links:** nav items, the team and game page back-button fallbacks, quick
  links and any other in-app link to the three pages use the new paths.
- **Shared pieces from home:** the stat leaders and lottery blocks move into
  components both home and `/leagues` render with props, so HOME-HUB-04 can
  drop them from home without copying code.

**Exclusions:** No nav or header change beyond the three paths (HOME-HUB-03);
no home change (HOME-HUB-04); no new Leagues sections; no PWHL lottery; the
card's "Lottery board" link keeps pointing at home until HOME-HUB-03.

**Acceptance:**

- `/leagues` shows the toggle, the season picker, the pill row (Schedule,
  Standings, Team list), stat leaders, and the lottery board in the NHL view
  only.
- Each pill opens its page under `/leagues/…` with the pill marked current.
  The page shows the league and season picked on `/leagues`; changing
  either on `/leagues` changes what the three pages show.
- `#/schedule?league=ahl&season=20252026` opens
  `#/leagues/schedule?league=ahl&season=20252026`, and Back does not return
  to the old address. The same for `/standings` and `/teamList`.
- Nav items for Schedule, Standings and Team List still highlight on their
  pages. Team and game back buttons land on the new paths.
- No `style` declarations added in JSX; all new styles in CSS modules.
- Home looks and behaves as before.

**Verify:** unit tests for the route table and redirects (query kept,
replace, unknown sub-path); `react/qa/leagues-page.spec.mjs` with
"HOME-HUB-02 Verify:" tests for the page, pills, redirects and league and
season carry-over; existing specs that open `/schedule`, `/standings` or
`/teamList` still pass (they now go through the redirect).

**Evidence:** none yet.

**Release follow-ups:** none yet.
