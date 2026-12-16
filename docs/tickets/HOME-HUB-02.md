# HOME-HUB-02 — A Leagues page holds league-wide content, with Schedule, Standings and Team list under it

Delivery rules: [development workflow](../agent-development.md).

**Status:** ACTIVE (started by the Product Owner 2026-12-16; split approved
in [HOME-HUB-01](HOME-HUB-01.md)). Screenshots approved and merged
2026-12-16; DONE waits on a Spotter run of `leagues-page` (Spotter NOT RUN).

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
- 2026-12-16, PM: old addresses redirect in one gate above the league and
  season providers (`app/RedirectGate`), not as routes. As routes, the
  providers' `?league=`/`?season=` upkeep wrote the old path back while the
  redirect ran, so the address bounced between old and new.
- 2026-12-16, PM: on the Leagues page the league picker and season picker
  use the page's surface style, not the header's glass style (the phone
  `LeagueToggle` takes a host `className`).
- 2026-12-16, PM: redirects match old paths the way the router does,
  ignoring letter case and a trailing slash (`/teamlist` still works).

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

**Evidence (branch `feature/leagues-page`, from main 0159663):**

- Repo checks (`react/`): `pnpm tsc` PASS; `pnpm test` PASS (96 files, 585
  tests, including new `appRoutes` tests); `pnpm format:check` PASS;
  `pnpm build` PASS; `pnpm test:coverage` PASS (statements 90.8%).
- `qa/leagues-page.spec.mjs` (5 "HOME-HUB-02 Verify:" tests) in a local
  Playwright stand-in for Spotter (synthetic AHL league data served for
  every API call, external images blocked, phone 390 and desktop 1280):
  10 of 10 PASS, twice.
- Existing specs over the moved routes (`league-toggle`, `pwhl-league`,
  `journeys`, `home-loading`), desktop, same stand-in, against this branch
  and main: the same 7 pass and 15 fail on both (failures come from the
  stand-in's data, not Spotter's recordings); none fails only on the branch.
- Screenshots of `/leagues` and `/leagues/standings` at 375 and 1280, light
  and dark, sent to the Product Owner for the checkpoint (synthetic
  data; team logos blocked by the network).
- Spotter: NOT RUN (no Spotter command or service reachable here).
- Product Owner screenshot checkpoint: approved 2026-12-16 ("the HOME-HUB-02
  screenshots are fine"), with the OK to merge.

**Release follow-ups:** run `qa/leagues-page.spec.mjs` in Spotter (owner:
Product Owner).
