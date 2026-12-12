# TEAMCARD-06 — Playoff mode: clinch-scenario strip

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA

**Goal:** In playoff mode the card opens with a one-line strip that says what
tonight's games can do, for example "Clinch tonight with a win plus a STL
loss".

**Dependencies:** [TEAMCARD-01](TEAMCARD-01.md). No API change. The strip's
odds figure arrives with [TEAMCARD-07](TEAMCARD-07.md).

**Read:** [design: playoff mode](../favorite-team-card-design.md#playoff-mode);
the race math moved to `lib/` in TEAMCARD-01 (originally
`features/standings/utils/playoffRaceHelper.ts`, which documents its
simplifications); `standings/utils/clinchStatus.ts`; the schedule games
context.

**Product Owner checkpoint:** wording samples for: clinch with a win; clinch
with a win plus one or two other results; clinch with a point; already
clinched; eliminated tonight with a loss; nothing decided tonight (strip
hidden). Recommendation: conservative logic, never claim a clinch the NHL
might not award.

**Decisions:** 2026-12-12: a clinch-scenario strip is wanted (Product Owner
request).

**Scope:**

- Playoff-mode body component (playoff odds over 25%); the strip at its top.
- Move the race math from `features/standings/utils/playoffRaceHelper.ts`
  to `lib/` with structural types (as `teamDna` did); `StandingsPage`
  imports it from there and its tests move with it. No behavior change.
- Pure scenario builder in `lib/` (structural types): take tonight's
  unstarted games involving the team and the teams that can still catch it,
  enumerate their outcomes (win, OT loss, loss), and for each combination
  decide clinch/elimination with the points-only bound already used by the
  race helper. Ties count as not clinched (conservative). Collapse to the
  smallest condition set and phrase at most two other results; more than
  two → "Can clinch tonight with help". Cap the enumeration (only games that
  matter; at most ~6 games) and say nothing when over the cap.
- Already clinched (NHL `clinchingIndicator`) shows "Clinched" and hands over
  to the clinched look in TEAMCARD-10.

**Exclusions:** odds (TEAMCARD-07); official tiebreaker modeling.

**Acceptance:** scenarios correct on fixtures for each wording sample; never
reports a clinch the bound does not prove; no strip when nothing can change.

**Verify:** unit tests on standings/schedule fixtures for every sample and
the tie case; Playwright screenshot of each strip state.

**Evidence:** none yet.

**Release follow-ups:** spot-check against NHL.com scenarios in the final
weeks of the season (Product Owner).
