# TEAMCARD-17 — One favorite team card for every league, configured by league

Delivery rules: [development workflow](../agent-development.md).

**Status:** DONE (started by the Product Owner 2026-12-16, after
HOME-HUB-03 #172; split approved in [HOME-HUB-01](HOME-HUB-01.md), item 3).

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

**Goal:** The favorite team card takes its league from configuration, so
the same component can show an NHL, AHL or PWHL team. No visible change for
NHL fans in this ticket.

**Dependencies:** [TEAMCARD-15](TEAMCARD-15.md) and
[TEAMCARD-16](TEAMCARD-16.md) (accordion, hold in view). Can run alongside
HOME-HUB-03.

**Read:** [favorite team card design](../favorite-team-card-design.md) (Code
placement); [architecture](../architecture.md) "Favorite team card
(TEAMCARD-01)"; `features/my-hockey/components/FavoriteTeamCard.tsx`,
`FavoriteTeamSlot.tsx`, `TeamCardPanel.tsx`, `FavoriteTeamCardContent.tsx`,
`hooks/useCardTeams.ts`, `utils/favoriteTeamCard.ts`, `lib/teamCardMode.ts`,
`lib/teamScheme.ts`.

**Product Owner checkpoint:** none (no visible change); before/after
screenshots confirm it.

**Decisions:**

- 2026-12-16, Product Owner: favorite cards are not "NHL cards"; one card
  component for every league, with league, team and settings passed in.
- 2026-12-16, Product Owner (HOME-HUB-01 decisions 5, 6, 11, 12): AHL and
  PWHL cards use the same card; one primary per league; at most 3 teams per
  league; one accordion per league, each league's primary open, the others
  as slim strips.

**Scope:**

- A league card config (for example `lib/leagueCardConfig.ts`): per league,
  the team limit (3), whether it has a primary, which card modes and
  sections apply (playoff odds, draft lottery, prospects, young core, clinch
  and series are NHL only for now), and where standings and schedule come
  from. NHL is the only league switched on.
- `useCardTeams` takes a league and returns that league's teams in accordion
  order: the primary, then the rest by tier and earliest added, up to the
  config's limit (not only the second team).
- `FavoriteTeamCard` takes `league` (and the config) as props and renders
  one accordion for that league, the open card plus a slim strip per other
  team (generalizing TEAMCARD-11's single strip), reusing `FavoriteTeamSlot`,
  `CardCollapse` and `holdInView`.
- Sections and modes read the config instead of checking `league === 'nhl'`
  inside the card.

**Exclusions:** no AHL or PWHL card switched on; no home layout change
(HOME-HUB-04); no API change.

**Acceptance:**

- With 2 NHL favorites the home card looks and behaves exactly as before
  (TEAMCARD-15/16 specs pass unchanged).
- With 3 NHL favorites the accordion shows the primary open and two slim
  strips in tier order; tapping a strip opens it and collapses the others.
- No league check left inside the card's components; the config decides.

**Verify:** unit tests for the config and the per-league team order;
`favorite-team-card` spec unchanged plus "TEAMCARD-17 Verify:" tests for a
third team; before/after screenshots (375 and 1280, light and dark) with no
pixel difference for two teams.

**Implementation notes:**

- The config lives in `features/my-hockey/config/leagueCardConfig.ts`
  rather than `lib/`, next to the card it configures. It holds, per league,
  whether the card is switched on, the team limit (3), whether it has a
  primary, its modes (`findLeagueCardMode` turns a mode the league lacks
  into the neutral card) and its sections (playoff odds, draft lottery,
  prospects, young core, clinch scenario). Only the NHL is switched on; AHL
  and PWHL have every NHL-only mode and section off.
- Team lookups and colors go through the league's own team list
  (`hooks/useCardTeamColors.ts`, shared by the open card and the strip).
- Standings still come from the shared `standings` context and schedules
  from `/team/schedule/:triCode`. A per-league source is left for the
  ticket that switches on the AHL or PWHL card, which also needs the API
  for those leagues.
- The API's per-league `trimNotices` (HockeyStatsAPI main 8535d39) is not
  read here (no API change in scope).

**Evidence:**

- Branch `claude/focused-cannon-bzl1rd` from main 9678fa6 (after
  HOME-HUB-03, #172).
- Repo checks (`react/`): `pnpm tsc` PASS; `pnpm test` PASS (97 files, 594
  tests, including the new config and per-league order tests);
  `pnpm format:check` PASS; `pnpm build` PASS; `pnpm test:coverage` PASS
  (statements 90.83%).
- `favorite-team-card` spec in a local Playwright stand-in for Spotter
  (mock API, team logos blocked by the network): 110 of 111 PASS, including
  the new "TEAMCARD-17 Verify:" tests (3 favorites, tapping the third, 375
  and 1280 light and dark screenshots). The one failure, TEAMCARD-10's Game
  1 countdown, fails the same way on main in the stand-in.
- Two favorites: before/after screenshots of the home cards at 375 and
  1280, light and dark, pixel diff 0 (4 of 4 pairs).
- Three favorites: screenshots at 375 and 1280, light and dark, with the
  primary open and with the third team opened, sent to the Product Owner.
- No league check is left inside the card's components; no inline styles
  were added.
- Spotter: NOT RUN (skipped by the Product Owner for this ticket).
- Product Owner acceptance: accepted 2026-12-16 (screenshots approved,
  squash merge of #174 approved); merged without a Spotter run.

**Release follow-ups:** none yet.
