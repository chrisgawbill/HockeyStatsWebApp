# TEAMCARD-03 — Tanking mode: lottery spot and first-pick odds

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA

**Goal:** In tanking mode (playoff odds 25% or less) the card shows the
team's draft lottery spot and its odds at the first overall pick, from the
lottery odds the app already loads.

**Dependencies:** [TEAMCARD-01](TEAMCARD-01.md). No API change.

**Read:** [design: tanking mode](../favorite-team-card-design.md#tanking-mode);
`react/src/features/standings/hooks/StandingsContext.tsx` (`draftLotteryOdds`
list), `features/draft-lottery/components/DraftLotteryOddsRow.tsx`.

**Product Owner checkpoint:** none beyond TEAMCARD-01's review.

**Decisions:** 2026-12-12: reuse the existing lottery odds data (Product
Owner).

**Scope:**

- Tanking-mode body component holding the sections TEAMCARD-04 and -05 add
  later (each renders nothing when its data is missing).
- Lottery spot = 1-based position in `draftLotteryOdds`; odds = the team's
  `draftLotteryOdds` with one decimal, labeled "odds at No. 1". Confirm
  in code review that the field is the first-pick probability the lottery
  board uses.
- Link to the home draft lottery section.
- A team not in the lottery list (in a playoff spot) shows "Not in the
  lottery right now" instead of a spot.
- After the team is eliminated, the section stays until the draft lottery is
  done (TEAMCARD-01 owns the hide rule).

**Exclusions:** no new odds math; no lottery simulation on the card.

**Acceptance:** numbers match the lottery board for the same team; the
section uses accent color for the spot and odds only.

**Verify:** unit test for spot/odds selection incl. a team outside the list;
Playwright tanking-mode screenshot at 375/1280.

**Evidence:** none yet.

**Release follow-ups:** none.
