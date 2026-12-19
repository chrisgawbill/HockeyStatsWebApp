# ARCH-06 — One asset config builds every logo and headshot address

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA (Product Owner picked option A, 2026-12-19; not started)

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

**Evidence:** none yet.

**Release follow-ups:** none yet.
