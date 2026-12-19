# ARCH-12 — API types generated from the OpenAPI spec

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA (Product Owner picked option B, 2026-12-19; not started)

**Origin:** Front end architecture review, Product Owner picks of 2026-12-19,
gap 6 ("API responses are trusted as typed, and mapping lives in two styles", option B).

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

**Goal:** Response and request types come from the API's own contract instead of
hand-written DTOs, so a change in the API shows up as a type error, and
every feature maps responses one way.

**Dependencies:** [API-OPENAPI-01](API-OPENAPI-01.md) (backend, HockeyStatsAPI) and [ARCH-11](ARCH-11.md) (query modules are the one place responses are read).

**Read:** each feature's `api/` and `types/` folders, `lib/apiClient.ts`, `lib/pwhlMock.ts`, the rules page (API and Mapping boundaries).

**Product Owner checkpoint:** approve the mapping convention: `api/` functions are named `fetchX`,
return app models (not raw DTOs), and do the mapping in one `mapX` per model;
components and hooks never see generated types.

**Decisions:**

- 2026-12-19, Product Owner: gap 6 option B, generate types from an OpenAPI
  spec in HockeyStatsAPI.

**Scope:**

- Add `openapi-typescript` (dev). `pnpm api:types` generates
  `src/lib/api/schema.gen.ts` from a pinned, committed copy of the spec
  (`react/openapi/hockeystats.json`), never from the network during a build.
- `pnpm api:types:check` fails when the generated file is out of date; added
  to the repo checks.
- Hand-written DTO types are replaced by generated ones, feature by feature,
  each `api/` module mapping to its app model with one convention.
- `lib/pwhlMock.ts` returns the generated shapes.
- Updating the pinned spec is its own step with the API version noted.

**Build steps** (each step leaves the checks green and can be its own worker
task; the PR still lands as one commit):

1. Pin the spec, add the generator and both scripts.
2. Agree the mapping convention (checkpoint); write it in the rules page.
3. Convert one feature (schedule) end to end.
4. Convert the rest, one feature per step, deleting each hand DTO.
5. Point the PWHL mock at the generated types; update READMEs.

**Exclusions:** no runtime validation library (types only); no change to what pages show.

**Acceptance:**

- No hand-written response DTO remains; types come from `schema.gen.ts`.
- `pnpm api:types:check` passes and is in the repo checks.
- Every feature's `api/` follows the approved mapping convention.

**Verify:** repo checks plus `pnpm api:types:check`; full `qa/` run unchanged.

**Evidence:** none yet.

**Release follow-ups:** none yet.
