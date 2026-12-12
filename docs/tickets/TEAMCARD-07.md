# TEAMCARD-07 — Playoff mode: odds, projected seed, first-round opponent, Cup odds

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA

**Goal:** In playoff mode the card shows playoff odds (also in the strip),
the projected seed, the likely first-round opponent and simulated Cup odds.

**Dependencies:** [API-TEAMCARD-04](API-TEAMCARD-04.md) deployed;
[TEAMCARD-06](TEAMCARD-06.md) (same playoff body; do not edit it in
parallel).

**Read:** API-TEAMCARD-04's contract; `react/src/lib/gamePath.ts`
(`getMatchupPreviewPath`) for the opponent link.

**Product Owner checkpoint:** layout review with real numbers; label wording
(recommendation: "Simulated", with the simulation time, on Cup odds and
playoff odds).

**Decisions:** 2026-12-12: playoff odds, projected seed, likely first-round
opponent and simulated Cup odds (Product Owner request).

**Scope:** API module and type; a compact stat row (odds, seed, Cup odds) with
accent color on the numbers only; the likely opponent with logo and its
probability, linking to `/matchup` for the two teams (the existing matchup
preview, not a new view); odds rounding rules (<1% shown as "<1%", >99% as
">99%" unless clinched/eliminated); section hidden on fetch failure while
the strip still shows.

**Exclusions:** no new matchup view; no odds history chart.

**Acceptance:** numbers match the API response; rounding rules hold; opponent
link opens the matchup page.

**Verify:** unit tests for formatting and opponent pick; Playwright with
mocked odds, including fetch failure.

**Evidence:** none yet.

**Release follow-ups:** none.
