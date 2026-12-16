# TEAMCARD-17 — One favorite team card for every league, configured by league

Delivery rules: [development workflow](../agent-development.md).

**Status:** ACTIVE (started by the Product Owner 2026-12-16 after HOME-HUB-03
merged; built on `feature/teamcard-league-config`; waits on screenshot
approval and merge).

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
- 2026-12-16, PM: the config lives in `lib/leagueCardConfig.ts`
  (`getLeagueCardConfig`, `FAVORITE_TEAM_LIMIT` = 3) with an `injuries`
  section as well; the AHL and PWHL entries exist, switched off, with every
  section off.
- 2026-12-16, PM: the card is rendered with the shown league
  (`<FavoriteTeamCard league={league} />`) and reads that league's
  standings context. The team schedule (`fetchTeamGames`), playoff odds,
  prospects, young core and injuries APIs are NHL only, so switching the AHL
  or PWHL on needs league-aware fetches and team colors first (their lists
  store none; a team without colors gets no card). That is follow-up work,
  not this ticket.
- 2026-12-16, PM: slot regions are named "Your team", "Your second team",
  "Your third team"; the team order lives in `selectCardTeams`
  (`selectSecondTeam` is gone); `findCardMode` applies the sections to the
  mode; `hooks/useListedCardTeam.ts` replaces the team lookup and color
  scheme the full card and the strip each did.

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

**Evidence (2026-12-16, branch `feature/teamcard-league-config`):**

- `pnpm tsc`, `pnpm test` and `pnpm test:coverage` (593 tests),
  `pnpm format:check` and `pnpm build` pass. New unit tests:
  `lib/leagueCardConfig.test.ts`; `selectCardTeams` and `findCardMode` in
  `utils/favoriteTeamCard.test.ts`.
- `qa/favorite-team-card.spec.mjs` gains "TEAMCARD-17 Verify: a third
  favorite shows as a second strip in tier order, and tapping it opens it
  and collapses the others" and "TEAMCARD-17 Verify: a favorite past the
  three-team limit stays off the card".
- Browser specs run locally against a stand-in for Spotter (fixed clock,
  synthetic data, the spec's own account and API routes; phone 390x844 and
  desktop 1280x900). `favorite-team-card`, `home-loading`, `journeys` and
  `leagues-page`: main 230 passed, 8 failed; this branch 235 passed, 7
  failed. Every favorite-card test passes here, the new ones and the
  TEAMCARD-15/16 ones included. The 7 `home-loading` failures are the same
  on main and come from the stand-in's data. Spotter itself was not run;
  DONE waits on a Spotter run.
- Screenshots of the two-team card at 375 and 1280, light and dark, on main
  and on this branch: 0 pixels differ in all four. Three-team screenshots
  (375 and 1280, light and dark) went to the Product Owner with the PR.

**Release follow-ups:** none yet.
