# ARCH-02 — Import rules checked by ESLint

Delivery rules: [development workflow](../agent-development.md).

**Status:** DONE (started 2026-12-19; merged in
[PR #182](https://github.com/chrisgawbill/HockeyStatsWebApp/pull/182), `7d2de07`)

**Origin:** Front end architecture review, Product Owner picks of 2026-12-19,
gap 1 ("The layer rules live only in prose, so nothing stops a bad import", option A).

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

**Goal:** A wrong import shows up in the editor and in the repo checks instead of
relying on every agent to read and obey a sentence. Existing violations start
as warnings with a count that may only go down; [ARCH-07](ARCH-07.md) turns
them into errors once they are gone.

**Dependencies:** [ARCH-01](ARCH-01.md) (the rules page defines the layers and zones).

**Read:** `docs/architecture.md` (rules page from ARCH-01), `react/package.json`, `react/tsconfig.json` (the `@/` alias), `docs/agent-development.md` (Verification).

**Product Owner checkpoint:** none beyond the ARCH-01 rules.

**Decisions:**

- 2026-12-19, Product Owner: option A, ESLint `import/no-restricted-paths`
  zones (the Bulletproof React setup), starting as warnings.
- 2026-12-19, PM (routine implementation choices):
  - ESLint 9, not 10: `eslint-plugin-import` 2.32 supports ESLint up to 9.
  - `react/package.json` gains `"type": "module"` so `eslint.config.js` is
    an ES module, as the scope names it. No Node script in the repo is
    CommonJS (`scripts/` and `qa/` are `.mjs`; `public/sw.js` runs in the
    browser), and all checks stay green.
  - `eslint-plugin-react-hooks` is registered with none of its rules on: eight
    existing `eslint-disable-next-line react-hooks/exhaustive-deps` comments
    otherwise fail as an unknown rule. Unused-disable reporting is off for
    the same comments.
  - `src/test/` fixtures are not a shared-code zone: they import feature
    types for tests by design, and the rules page lists shared code as
    `components/`, `lib/`, `styles/`.
  - `pnpm lint:imports` also fails when the count drops below the baseline,
    so a fix must lower the baseline in the same PR (`--update`).

**Scope:**

- Add ESLint with a flat config (`react/eslint.config.js`), the TypeScript
  parser, `eslint-plugin-import` and `eslint-import-resolver-typescript` so
  `@/` resolves. Only import rules are switched on: Prettier keeps owning
  formatting, and no other rule set is added here (no sweeping clean-up).
- Zones for `import/no-restricted-paths`, as warnings:
  - a feature imports only itself and shared code;
  - shared code (`components/`, `lib/`, later `hooks/`, `config/`, `domain/`)
    imports no feature and not `app/`;
  - features never import `app/`.
  The feature list is read from the `src/features/` folder when the config
  loads, not kept by hand, so a new feature is covered without editing the
  config.
- Scripts: `pnpm lint` (ESLint over `src/`), and `pnpm lint:imports`, which
  counts import-rule warnings and fails if the count is higher than the
  committed baseline (`react/lint-import-baseline.json`). Lowering the count
  lowers the baseline in the same PR.
- Add `pnpm lint` and `pnpm lint:imports` to the repo checks in
  `docs/agent-development.md`, and point the rules page at the config.

**Build steps** (each step leaves the checks green and can be its own worker
task; the PR still lands as one commit):

1. Install ESLint, the parser, the import plugin and the TypeScript resolver;
   add `eslint.config.js` with only the import rules; `pnpm lint` runs.
2. Add the zones, building the feature list from the folder.
3. Add `lint:imports` and record today's count as the baseline (the review
   counted 111 imports between features and 10 from shared code into
   features).
4. Show the guard works: a deliberately wrong import in a scratch branch makes
   `lint:imports` fail (record the output in the evidence, do not commit it).
5. Update the rules page and the verification list.

**Exclusions:** no import fixes here (they are ARCH-03, ARCH-04, ARCH-05 and ARCH-07); no stylistic lint rules.

**Acceptance:**

- `pnpm lint` runs with zero errors; the import warnings match the baseline.
- Adding a new import from one feature into another, or from shared code into
  a feature, raises the count and makes `pnpm lint:imports` fail.
- Editors show the warning on the import line.

**Verify:** repo checks plus `pnpm lint` and `pnpm lint:imports`; the scratch-branch failure output in the evidence.

**Evidence:** (branch `feature/import-lint`, based on `648350c`)

- Repo checks from `react/`: `pnpm tsc` PASS, `pnpm test` PASS,
  `pnpm format:check` PASS, `pnpm build` PASS, `pnpm lint` PASS (0 errors,
  128 warnings), `pnpm lint:imports` PASS (128, baseline 128).
- Baseline 128 = 111 feature-to-feature imports (matches the review) + 17
  shared-to-feature imports, all in the seven files of the rules page's
  exceptions table (the review's "10" counted pairs, not import lines).
- Guard (scratch edit, not committed): adding
  `import '@/features/teams/types/team'` to a `draft-lottery` util and
  `import '@/features/schedule/types/scheduledGame'` to `lib/apiClient.ts`:

  ```text
  import/no-restricted-paths: 130 (baseline 128)
  import/no-restricted-paths: 130 warnings, baseline allows 128. New violations are among:
    ...
    src/features/draft-lottery/utils/draftLotteryAnnouncement.ts:27
    src/lib/apiClient.ts:237
  exit=1
  ```

  and `eslint` reports each on the import line ("A feature imports only
  itself and shared code", "Shared code imports no feature and nothing from
  app/"). FAIL as intended.
- Editor warning on the import line: NOT RUN (no editor here); the same
  ESLint config drives the editor extension.
- Spotter: not needed, no behavior change (unit suite and build unchanged).

**Release follow-ups:** none yet.
