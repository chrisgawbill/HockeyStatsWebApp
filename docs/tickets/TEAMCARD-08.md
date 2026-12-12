# TEAMCARD-08 — Playoff mode: "who's back" injury tracker

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA — waits on the injury source decision.

**Goal:** In playoff mode the card lists injured players and who is due back
soonest.

**Dependencies:** [API-TEAMCARD-05](API-TEAMCARD-05.md) deployed;
[TEAMCARD-07](TEAMCARD-07.md) (same playoff body).

**Read:** API-TEAMCARD-05's contract; `react/src/lib/dateFormat.ts`.

**Product Owner checkpoint:** row wording (recommendation: "Back in ~5 days",
"Day-to-day", "Out, no timeline", "Returned" for players back in the last 7
days); how many rows (recommendation: up to 3, soonest back first).

**Decisions:** 2026-12-12: a "who's back" tracker in playoff mode (Product
Owner request).

**Scope:** a shared `components/WhosBack` (own CSS module, structural props)
so TEAMCARD-09 can reuse it on team pages; the API module in
`features/my-hockey/api`; pure sorting/labeling in `lib/` with tests;
section hidden on failure; "No injuries" when the list is empty.

**Exclusions:** team page placement (TEAMCARD-09).

**Acceptance:** sorted soonest back first; status stated in text; dates in
the user's local time zone.

**Verify:** unit tests for labels and sort; Playwright with mocked injuries,
an empty list and a failure.

**Evidence:** none yet.

**Release follow-ups:** none.
