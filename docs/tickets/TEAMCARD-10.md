# TEAMCARD-10 — Clinched look: Aero badge and Game 1 countdown

Delivery rules: [development workflow](../agent-development.md).

**Status:** DONE (Product Owner closure 2026-12-13 after the screenshot checkpoint; Spotter NOT RUN)

**Goal:** Once the team clinches, playoff mode adds a Clinched badge and a
countdown to Game 1, both in Aero glass; the rest of the card stays MD3.

**Dependencies:** [TEAMCARD-06](TEAMCARD-06.md). No API change: clinch from
standings `clinchingIndicator`, Game 1 from the season schedule's playoff
games.

**Read:** [design: clinched look](../favorite-team-card-design.md#clinched-look);
`standings/utils/clinchStatus.ts`; `lib/useHasTimePassed.ts` (local timer,
no polling; moved from `matchup` by this ticket); aero-md3-core `.ds-aero-glass` (in use in
`components/GoogleAvatarBadge.module.css`).

**Product Owner checkpoint:** 375/1280 light/dark screenshots before closing.
Once Game 1 starts, the series card ([TEAMCARD-13](TEAMCARD-13.md)) takes
over; this ticket stops at Game 1.

**Decisions (Product Owner, 2026-12-12):** Clinched badge and Game 1
countdown; Aero glass only on those two; the rest stays MD3.

**Scope:** clinched state when `clinchingIndicator` marks a clinch; the badge
(text, not color alone) and the countdown (days/hours, minute updates from a
local timer, a link to the Game 1 preview at zero, "Game 1 date TBD" when the
schedule has none) each on `.ds-aero-glass` tinted with the team scheme; the
card surface, stripe and other sections unchanged; reduced motion respected.

**Exclusions:** glass on anything else; series tracker; behavior after Game 1
starts.

**Handed over (TEAMCARD-13, 2026-12-15):** once Game 1 is live or final the
card is in series mode and the badge and countdown give way to the series
card; the spec test for a final Game 1 now checks that hand-over.

**Acceptance:** only clinched teams get the badge and countdown; glass only on
those two; the countdown makes no network requests; AA text contrast on the
glass in both themes.

**Verify:** unit tests for the countdown text and state change; Playwright with
a clocked timer for TBD, counting down and Game 1 reached; screenshots.

**Implementation choices (for Product Owner review):**
- The badge reads "Clinched" over the clinch level from
  `getClinchStatus` (Presidents' Trophy, Conference, Division, Wild card,
  Playoff spot). It replaces the clinch strip's "Clinched" line, so the card
  doesn't say it twice.
- Game 1 is the team's earliest first-round playoff game in its schedule.
  The countdown reads "Game 1 vs BOS · Tomorrow, 7:00 PM" over "in 1 day 2
  hours" (hours and minutes inside a day, minutes inside an hour). At the
  scheduled start it becomes a link to the Game 1 preview. Once Game 1 is
  final the countdown goes and the badge stays until TEAMCARD-13.
- The look shows in playoff mode only: a clinched team with no playoff odds
  (neutral card) shows neither.
- Glass tint: the team accent at 14% over the surface; text stays
  on-surface. No animation is added.

**Evidence:**
- `pnpm tsc`, `pnpm test` (87 files, 477 tests; new
  `lib/gameOneCountdown.test.ts`), `pnpm format:check`, `pnpm build`: pass.
- `qa/favorite-team-card.spec.mjs`: four "TEAMCARD-10 Verify:" tests (TBD;
  a clocked countdown from 1 day 2 hours to the preview link with no request
  of its own; the countdown gone after a final Game 1; no glass before a
  clinch), and the TEAMCARD-06 clinch case now checks the badge in place of
  the strip: 54 of 54 pass in a local Playwright run. Spotter: not run.
- Screenshots at 375 and 1280, light and dark (countdown and TBD), taken
  locally. Text contrast on the glass, computed for Toronto: 8.1:1 light,
  11.3:1 dark.

**Acceptance (Product Owner, 2026-12-13):** signed off on the screenshot
checkpoint and asked for the ticket to be marked done. The screenshots, from
main after #160: 375 and 1280, light and dark, each in the three states
(Game 1 date TBD; counting down, "in 1 day 2 hours"; Game 1 reached, "Puck
drop · Preview"). The implementation choices above stand as built. This is a
Product Owner closure: Spotter has not run, so its browser check (only
clinched teams get the look, glass only on the badge and countdown, no
countdown requests, AA contrast on the glass in both themes) is not implied
to pass.

**Release follow-ups:** live check when the first favorite clinches; a
Spotter run on main.
