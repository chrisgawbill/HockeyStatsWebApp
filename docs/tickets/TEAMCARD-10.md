# TEAMCARD-10 — Clinched look: Aero badge and Game 1 countdown

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA

**Goal:** Once the team clinches, playoff mode adds a Clinched badge and a
countdown to Game 1, both in Aero glass; the rest of the card stays MD3.

**Dependencies:** [TEAMCARD-06](TEAMCARD-06.md). No API change: clinch from
standings `clinchingIndicator`, Game 1 from the season schedule's playoff
games.

**Read:** [design: clinched look](../favorite-team-card-design.md#clinched-look);
`standings/utils/clinchStatus.ts`; `features/matchup/hooks/useHasTimePassed.ts`
(local timer, no polling; move it to `lib/` to reuse it, never import it
from `matchup`); aero-md3-core `.ds-aero-glass` (in use in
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

**Acceptance:** only clinched teams get the badge and countdown; glass only on
those two; the countdown makes no network requests; AA text contrast on the
glass in both themes.

**Verify:** unit tests for the countdown text and state change; Playwright with
a clocked timer for TBD, counting down and Game 1 reached; screenshots.

**Evidence:** none yet.

**Release follow-ups:** live check when the first favorite clinches.
