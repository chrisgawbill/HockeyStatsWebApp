# TEAMCARD-04 — Tanking mode: top prospect

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA

**Goal:** In tanking mode the card shows the team's top prospect: headshot,
name, position, current team and league, and why they rank first (for
example "No. 7 pick, 2026" or "1.12 adj. pts/game · OHL").

**Dependencies:** [API-TEAMCARD-02](API-TEAMCARD-02.md) and
[API-TEAMCARD-07](API-TEAMCARD-07.md) deployed; [TEAMCARD-03](TEAMCARD-03.md).

**Read:** the two API tickets' recorded contract;
[design decision 7](../favorite-team-card-design.md#product-owner-decisions);
`react/src/lib/playerHeadshot.ts`.

**Product Owner checkpoint:** wording of the reason line on real data.

**Decisions (Product Owner, 2026-12-12):** free sources only; ranking per
decision 7, done by the API. The frontend shows the API's first-ranked
prospect and does not re-rank.

**Scope:** prospects API module and type in `features/my-hockey/api`; the
section in the tanking body showing `rank` 1; a pure formatter for the reason
line by `rankBasis` (unit tested); "Updated <date>" from `updatedAt`;
headshot fallback to the default mug; the section renders nothing when the
list is empty or the fetch fails (no card error for this optional section).

**Exclusions:** no prospects list or page; no ranking in the browser.

**Acceptance:** shows the API's rank-1 prospect; each `rankBasis` reads
correctly; missing fields are left out rather than shown as blanks.

**Verify:** unit tests for the reason formatter and missing fields;
Playwright with a mocked prospects response for each `rankBasis`, an empty
list and a failure.

**Evidence:** none yet.

**Release follow-ups:** none.
