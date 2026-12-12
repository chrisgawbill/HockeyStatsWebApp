# TEAMCARD-04 — Tanking mode: top prospect

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA

**Goal:** In tanking mode the card shows the team's top prospect: headshot,
name, position, current team and league, and draft slot. Data comes from the free NHL web
API only (no Elite Prospects), refreshed weekly by the API, so the section
may say "Updated <date>".

**Dependencies:** [API-TEAMCARD-02](API-TEAMCARD-02.md) deployed (source and
"top prospect" rule decided there); [TEAMCARD-03](TEAMCARD-03.md).

**Read:** API-TEAMCARD-02's recorded contract and rule;
`react/src/lib/playerHeadshot.ts`.

**Product Owner checkpoint:** none beyond API-TEAMCARD-02's decisions.

**Decisions:** 2026-12-12: top prospect is part of tanking mode (Product
Owner request).

**Scope:** prospects API module and type in `features/my-hockey/api`; pure
selection of the top prospect per the API-TEAMCARD-02 rule (unit tested);
the section in the tanking body; headshot fallback to the default mug; the
section renders nothing when the list is empty or the fetch fails (no card
error for this optional section).

**Exclusions:** no prospects page or list.

**Acceptance:** shows the agreed prospect for sample teams; missing fields are
left out rather than shown as blanks.

**Verify:** unit tests for selection and missing fields; Playwright with a
mocked prospects response and with a failing one.

**Evidence:** none yet.

**Release follow-ups:** none.
