# ARCH-01 — Architecture doc becomes a short rules page, with feature READMEs and a decision log

Delivery rules: [development workflow](../agent-development.md).

**Status:** DONE (Product Owner picked option A, 2026-12-19; merged in
[PR #181](https://github.com/chrisgawbill/HockeyStatsWebApp/pull/181), `648350c`)

**Origin:** Front end architecture review, Product Owner picks of 2026-12-19,
gap 10 ("architecture.md mixes rules with ticket history", option A).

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

**Goal:** Agents and people find the rules (layers, what may import what, where
fetching, mapping and styles go) on one short page, each feature's detail next
to its code, and every dated Product Owner decision in one log. This comes
first: it names the layers that [ARCH-02](ARCH-02.md) enforces and gives every
later ticket a place to record its change.

**Dependencies:** none (docs only). Every later ARCH ticket updates the pages this one creates.

**Read:** `docs/architecture.md` (all of it), `AGENTS.md`, `docs/agent-development.md` (Context and documentation ownership), `docs/code-conventions.md`, `docs/tickets/TEMPLATE.md`.

**Product Owner checkpoint:** approve the outline of the new rules page (layer diagram, import rules,
the named exceptions still allowed until [ARCH-07](ARCH-07.md)) before the
READMEs are written, since [ARCH-02](ARCH-02.md)'s lint zones copy it.

**Decisions:**

- 2026-12-19, Product Owner: option A, a short rules doc plus per-feature
  READMEs plus a decision log.

**Scope:**

- `docs/architecture.md` becomes one to two pages of rules: what the app is;
  a layer diagram (`app/` → `features/` → shared: `components/`, `lib/`, and
  after [ARCH-05](ARCH-05.md) `hooks/`, `config/`, `domain/`); import rules
  (a feature imports only itself and shared code; shared code imports no
  feature or `app/`; `app/` composes); the API boundary; data flow (where
  fetching, mapping and caching live); styling (CSS modules, the one `style`
  exception); test layers; the directory tree. No ticket ids or dates in the
  rules themselves.
- `react/src/features/<feature>/README.md` for each of the 15 features (and
  `react/src/app/README.md`): what it owns, its routes, the pieces other code
  uses, what it uses, where its data comes from, and the behavior notes now in
  `architecture.md`. Text is moved from `architecture.md`, not rewritten
  from memory.
- `docs/decisions/` with a short `TEMPLATE.md` (date, decision, context,
  ticket) and one numbered file per dated Product Owner decision now in
  `architecture.md` (for example "no estimates label on odds", "home has no
  visible title", "3 favorite teams per league").
- `AGENTS.md`, `docs/agent-development.md` and `docs/tickets/TEMPLATE.md`
  point to the rules page and the feature README in their reading order and
  say where new facts go (rule, README or decision).

**Build steps** (each step leaves the checks green and can be its own worker
task; the PR still lands as one commit):

1. Inventory: a table of every heading and fact in today's
   `architecture.md` and its new home (rules page, which README, which
   decision, or dropped as obsolete with the reason). Keep the table in the
   PR description.
2. Write `docs/decisions/TEMPLATE.md` and the decision files, oldest first.
3. Write a README template, then the 15 feature READMEs and `app/README.md`
   from the moved text.
4. Rewrite `docs/architecture.md` as the rules page (Product Owner approves
   the outline first).
5. Update `AGENTS.md`, `docs/agent-development.md`, `docs/tickets/TEMPLATE.md`
   and the ticket index note.
6. Check every relative link resolves and every inventory row is placed.

**Exclusions:** no code changes; no new rules beyond what the Product Owner approves in the outline.

**Acceptance:**

- `docs/architecture.md` is the rules page, short enough to read in full at
  the start of a ticket, with no ticket history in it.
- Each feature folder has a README holding its former `architecture.md`
  detail; each dated decision has its own file in `docs/decisions/`.
- Every fact in the old page has a new home or a stated reason for removal.

**Verify:** documentation checks only (links resolve, inventory complete, diff review). No frontend checks needed.

**Evidence:** merged in PR #181 (`648350c`): `docs/architecture.md` is the
rules page, the feature folders and `app/` have READMEs, and dated decisions
are in [`docs/decisions/`](../decisions/README.md). The PR description
holds the content inventory and the check results.

**Release follow-ups:** none yet.
