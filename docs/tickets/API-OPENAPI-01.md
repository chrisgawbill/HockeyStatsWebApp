# API-OPENAPI-01 — OpenAPI spec for every route the web app calls (backend)

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA (Product Owner picked option B for gap 6, 2026-12-19; backend-owned, not started)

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

**Goal:** HockeyStatsAPI publishes an OpenAPI 3.1 description of its routes and checks
it in tests, so the web app can generate its types from the real contract.

**Dependencies:** none. Can run in parallel with ARCH-01 to ARCH-11.

**Read:** HockeyStatsAPI routes and response models; the web app `api/` folders (to list every route it calls).

**Product Owner checkpoint:** confirm the spec is public at `/openapi.json` (no secrets, same as today's responses).

**Decisions:**

- 2026-12-19, Product Owner: gap 6 option B, generate types from an OpenAPI
  spec in HockeyStatsAPI.

**Scope:**

This is a backend-owned ticket. Copy it into HockeyStatsAPI's workflow before
starting; starting it here does not authorize backend edits.

- An OpenAPI 3.1 document covering every route the web app calls (reads,
  favorites, players, reports, push, auth), with response and request schemas,
  and errors.
- Served at `/openapi.json` and committed in the repo.
- A contract test that validates real responses (or fixtures) against the
  document, so the spec cannot drift.

**Build steps** (each step leaves the checks green and can be its own worker
task; the PR still lands as one commit):

1. List the routes the web app calls from its `api/` folders.
2. Generate or write the document from the API's models.
3. Add the contract test.
4. Serve and commit `/openapi.json`; record the version.

**Exclusions:** no route or response changes.

**Acceptance:**

- Every web app route is in the document with its schemas.
- The contract test fails when a response stops matching.

**Verify:** HockeyStatsAPI checks plus the contract test.

**Evidence:** none yet.

**Release follow-ups:** none yet.
