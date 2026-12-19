# ARCH-06 — One asset config builds every logo and headshot address

Delivery rules: [development workflow](../agent-development.md).

**Status:** ACTIVE (started 2026-12-19; implementation done, PR open for Spotter and Product Owner review and merge)

**Origin:** Front end architecture review, Product Owner picks of 2026-12-19,
gap 9 ("Logo and headshot addresses are built in three places", option A).

**How the work is built (Product Owner):**

- **Reusable components by design.** Configuration is passed in as props or
  config; nothing league-, team- or host-specific is hard-coded in shared code.
- **CSS modules only, no inline styling.** One exception: a `style` prop may
  set a CSS custom property whose value comes from data or a runtime
  measurement (team colors, measured heights), read by the module.
- **No spaghetti code.** Follow [code conventions](../code-conventions.md):
  small named functions, one-directional data flow, no reaching across layers.
- **Behavior does not change** unless the ticket says so: the same unit tests
  and `qa/` specs pass before and after.
- **Delivery:** its own PR, one squashed commit authored as Chris, with no AI
  or co-author lines; the Product Owner merges.

**Goal:** Image hosts and address patterns are set in one place, so a host change or
a new league is one edit and no component or helper builds an image address
by hand.

**Dependencies:** [ARCH-05](ARCH-05.md) (the `config/` folder exists).

**Read:** `domain/teamLogo.ts`, `domain/playerHeadshot.ts`, `features/standings/utils/leagueStandingsHelper.ts`, `config/ahlTeamListData.ts`, `config/pwhlTeamListData.ts`, `react/.env.example`, `vite-env.d.ts`.

**Product Owner checkpoint:** none.

**Decisions:**

- 2026-12-19, Product Owner: option A, one asset config that everything
  calls.

**Scope:**

- New `config/assetUrls.ts`: the hosts (`assets.nhle.com`,
  `assets.leaguestat.com`) read from `VITE_` variables with today's values as
  defaults, and one function per kind: `teamLogoUrl(league, team, scheme)`,
  `playerHeadshotUrl(league, player, season, team)`, plus any other image kind
  the grep finds.
- `teamLogo` and `playerHeadshot` keep their signatures for callers but build
  the address through `assetUrls`; the standings copy calls `teamLogoUrl`.
- AHL and PWHL team tables keep only the per-team file id; the full address
  comes from `assetUrls`.
- The defaults and variable names are listed in `react/.env.example`.

**Build steps** (each step leaves the checks green and can be its own worker
task; the PR still lands as one commit):

1. Grep `src/` for every image host and address pattern; list them in the PR.
2. Add `config/assetUrls.ts` with tests for each league and kind.
3. Point `teamLogo`, `playerHeadshot` and the standings helper at it.
4. Change the AHL and PWHL tables to file ids; update their consumers.
5. Document the variables in `.env.example` and the rules page.

**Exclusions:** no new image sources; no change to which image shows.

**Acceptance:**

- A grep for the image hosts in `src/` finds them only in
  `config/assetUrls.ts` (and tests).
- Every logo and headshot renders as before in NHL, AHL and PWHL.

**Verify:** repo checks; unit tests for each URL builder; logo-heavy `qa/` specs (standings, leagues-page, favorite-team-card, ahl-favorites) unchanged and passing.

**Evidence:** (branch `feature/asset-url-config`, based on `ff7974c`)

- Step 1 grep of `src/` for image hosts and address patterns, before the
  change: NHL logo built in `domain/teamLogo.ts` and again in
  `features/standings/utils/leagueStandingsHelper.ts`; NHL headshot and the
  silhouette in `domain/playerHeadshot.ts`; full AHL (32) and PWHL (12) logo
  addresses in `config/ahlTeamListData.ts` and `config/pwhlTeamListData.ts`,
  read by `domain/teamLogo.ts` and `lib/pwhlMock.ts`. No other image kind was
  found. Addresses the API sends (box score, schedule, stat leaders) are used
  as they are and were not touched.
- `config/assetUrls.ts`: hosts from `VITE_NHL_ASSET_HOST` and
  `VITE_LEAGUESTAT_ASSET_HOST` (typed in `types/vite-env.d.ts`, listed in
  `react/.env.example`) with today's hosts as defaults; `teamLogoUrl(league,
  team, scheme)`, `playerHeadshotUrl(league, player)` (the player carries
  season and team), `defaultHeadshotUrl`, each from a per-league table, so a
  new league is one entry. `createAssetUrls(hosts)` builds them for any hosts
  (used by the tests). Leagues without headshots (AHL, PWHL) get `''`.
- `getTeamLogoUrl`, `getSeasonHeadshotUrl` and `DEFAULT_HEADSHOT_URL` keep
  their signatures and build through `assetUrls`; the standings fallback and
  the PWHL mock call `teamLogoUrl`. The AHL and PWHL tables hold `logoFile`
  (`402_94.png`, `2.jpg`) in place of `logo`.
- Acceptance grep after the change: the hosts appear in `src/` only in
  `config/assetUrls.ts`, unit tests, and the API-answer fixture
  `test/fixtures/ahlLeague.mjs` (fake API data for the browser specs).
- Existing logo tests (`domain/teamLogo.test.ts`,
  `leagueStandingsHelper.test.ts`) unchanged and passing, so each address is
  the same as before.
- Repo checks from `react/`: `pnpm tsc` PASS, `pnpm test` PASS (103 files,
  623 tests), `pnpm format:check` PASS, `pnpm build` PASS, `pnpm lint` PASS,
  `pnpm lint:imports` PASS (111, baseline 111; no restricted import added
  or removed, so the baseline is unchanged).
- Browser specs (standings, leagues-page, favorite-team-card, ahl-favorites):
  NOT RUN here; for Spotter on the pushed branch.

**Release follow-ups:** none yet.
