# TEAMCARD-10 — Clinched look: badge, Game 1 countdown, Aero style

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA

**Goal:** Once the team clinches, playoff mode becomes a playoff look: a
Clinched badge, a countdown to Game 1, and the Aero glass treatment for that
moment.

**Dependencies:** [TEAMCARD-06](TEAMCARD-06.md). No API change: clinch from
standings `clinchingIndicator`, Game 1 from the season schedule's playoff
games.

**Read:** [design: clinched look](../favorite-team-card-design.md#clinched-look);
`standings/utils/clinchStatus.ts`; `features/matchup/hooks/useHasTimePassed.ts`
(local timer, no polling; move it to `lib/` to reuse it, never import it
from `matchup`); aero-md3-core `.ds-aero-glass` (in use in
`components/GoogleAvatarBadge.module.css`).

**Product Owner checkpoint:** visual direction from 375/1280 light/dark
screenshots before closing; design decision 3 (what follows once Game 1
starts).

**Decisions:** 2026-12-12: Clinched badge, countdown to Game 1, Aero style for
that moment (Product Owner request).

**Scope:** clinched state when `clinchingIndicator` marks a clinch; badge
(text, not color alone); countdown (days/hours, minute updates from a local
timer, a link to the Game 1 preview at zero, "Game 1 date TBD" when the
schedule has none); card surface switches to `.ds-aero-glass` tinted with the
team scheme while the stripe/badge rules stay; reduced motion respected;
after Game 1 starts, decision 3 applies.

**Exclusions:** series tracker; confetti or sound.

**Acceptance:** clinched teams get the look, others never do; countdown makes
no network requests; text contrast AA on the glass in both themes.

**Verify:** unit tests for the countdown text and state change; Playwright with
a clocked timer for TBD, counting down and Game 1 reached; screenshots.

**Evidence:** none yet.

**Release follow-ups:** live check when the first favorite clinches.
