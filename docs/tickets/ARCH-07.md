# ARCH-07 — Cross-feature imports resolved; import rules become errors

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA (Product Owner picked option A for gap 1, 2026-12-19; not started)

**Origin:** Front end architecture review, Product Owner picks of 2026-12-19,
gap 1 (finish), together with gaps 2, 4 and 5.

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

**Goal:** Every feature imports only itself and shared code. The lint import
warnings reach zero, the rules switch to errors, and the baseline and the
exceptions sentence in the old architecture doc are gone.

**Dependencies:** [ARCH-03](ARCH-03.md), [ARCH-04](ARCH-04.md), [ARCH-05](ARCH-05.md) (they remove most of the pairs first).

**Read:** `pnpm lint` output, `eslint.config.js`, `lint-import-baseline.json`, the rules page, the feature READMEs.

**Product Owner checkpoint:** approve the per-pair table (step 1): for each feature pair still
importing, the fix pattern, or a named exception that stays.

**Decisions:**

- 2026-12-19, Product Owner: gap 1 option A, ESLint zones; this ticket ends
  the warning phase.

**Scope:**

Each remaining pair is fixed with one of three patterns:

- **Shared model or rule:** a type or pure function used by several features
  moves to `domain/` (rules), `config/` (tables) or `components/` (generic UI).
  For example season helpers and team types that many features read.
- **Feature UI inside another feature:** the host takes a slot or render prop
  and `app/` (or the page in `app/`) passes the other feature's component in.
  For example `teams` showing schedule and standings pieces, `my-hockey`
  showing reports and player stars, `schedule` linking to game detail.
- **Named exception:** a pair the Product Owner keeps, listed by name in the
  lint config with the reason.

The review's count at the start was 111 imports across these pairs:
`my-hockey` → `after-action-reports` (12), `favorite-players` (10),
`standings` (7), `season` (6), `schedule` (2); `teams` → `schedule` (10),
`favorite-players` (4), `standings` (4), `season` (3), `after-action-reports`,
`my-hockey` (1 each); `game-detail` → `favorite-players` (6), `season` (1);
`matchup` → `schedule` (6), `season`, `teams` (1 each); `favorite-players` →
`teams` (5), `season` (1); `schedule` → `game-detail` (4), `season` (3);
`after-action-reports` → `favorite-players` (4); `draft-lottery` →
`standings` (3); `player-compare` → `favorite-players`, `season` (3 each);
`stat-leaders` → `favorite-players`, `season` (3 each); `standings` →
`season` (3), `schedule` (1). Recount after ARCH-03 to ARCH-05.

**Build steps** (each step leaves the checks green and can be its own worker
task; the PR still lands as one commit):

1. Recount pairs; draft the per-pair table with the pattern for each; the
   Product Owner approves it.
2. Move shared models and rules (one PR step per target folder), lowering the
   baseline each time.
3. Convert feature-inside-feature UI to slots, page by page.
4. Name the approved exceptions in the lint config.
5. Switch the zones to `error`, delete `lint-import-baseline.json` and the
   `lint:imports` script, keep `pnpm lint` in the repo checks.
6. Update the rules page and the READMEs ("uses" lists).

**Exclusions:** no behavior or look changes.

**Acceptance:**

- `pnpm lint` passes with the zones at `error` and no import warnings.
- The only cross-feature imports are the approved, named exceptions.
- All checks and the full `qa/` run pass.

**Verify:** repo checks, `pnpm lint`; full `qa/` run; screenshots only if a page moved its pieces (375 and 1280, light and dark, unchanged).

**Evidence:** none yet.

**Release follow-ups:** none yet.
