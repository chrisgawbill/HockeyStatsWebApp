# TEAMCARD-06 — Playoff mode: clinch-scenario strip

Delivery rules: [development workflow](../agent-development.md).

**Status:** ACTIVE (started by the Product Owner 2026-12-12)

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
request). 2026-12-12 (Product Owner, wording checkpoint): short colon-style
lines: "Clinched"; "Clinch tonight: win"; "Clinch tonight: one point";
"Clinch tonight: win + STL loss" ("regulation loss" when the other team
must get no point; every further result joined with "+", e.g. "win + STL
loss + CGY regulation loss"; "one point + …" likewise); "Clinch tonight:
STL loss" when the team's own result does not matter; "Clinch tonight: needs help" for more than two other results;
"Eliminated tonight: any loss" / "Eliminated tonight: regulation loss";
"Could be eliminated tonight"; no strip when nothing is decided. "Loss"
means any loss (at most one point). 2026-12-12 (Product Owner accepted
the PM proposal): the strip's clinch and elimination rule is
stricter than the Standings race helper: it models the division plus wild
card format (top three per division, two wild cards) and counts a possible
tie against the team, so it never claims a clinch the format does not
prove.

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

**Evidence:**

- Race math moved to `lib/playoffRace.ts` (tests moved with it); no
  behavior change. Found, not fixed (outside scope): it compares the
  standings' numeric team id with the schedule's tri-codes, which never
  match, so the Standings race panel always counts 0 games left (max points
  = current points, magic and tragic numbers wrong mid-season). The clinch
  strip maps ids to tri-codes and is not affected.
- Scenario builder `lib/clinchScenario.ts`, wording in
  `lib/clinchScenarioText.ts` (`CLINCH_SCENARIO_WORDING`). Unit tests cover
  every wording sample, the tie case, the six-game cap, a team not playing
  tonight, a clinch already proven but not yet marked by the NHL (no strip)
  and an NHL-marked clinch.
- Builder edge choices (PM): a result certain whatever happens tonight shows
  no strip (the NHL marks it); the team's own opponent is never named, so a
  clinch that needs a regulation win reads "needs help"; elimination wording
  needs the team to play tonight, else "Could be eliminated tonight".
- Repo checks (`react/`), branch `feature/team-card-playoff-mode`:
  `pnpm tsc` PASS; `pnpm test` PASS (78 files, 428 tests); `pnpm
  format:check` PASS; `pnpm build` PASS.
- `qa/favorite-team-card.spec.mjs`, run locally with Playwright 1.63 against
  a production build and a minimal stand-in for Spotter's test module (not
  a Spotter run): 37/37 PASS, all TEAMCARD-01, -03 and -06 tests. This run
  found and fixed three spec fixture bugs from TEAMCARD-01/03: favorite
  schedules with only future games (the card correctly reads them as before
  opening night), a five-team league that puts every team in the lottery
  list, and a playoff-race schedule that disagreed with the league's.
- Spotter run: NOT RUN: skipped at the Product Owner's call (2026-12-12)
  to merge with the local Playwright run above as evidence; the ticket stays
  ACTIVE until Spotter runs.

**Release follow-ups:** spot-check against NHL.com scenarios in the final
weeks of the season (Product Owner).
