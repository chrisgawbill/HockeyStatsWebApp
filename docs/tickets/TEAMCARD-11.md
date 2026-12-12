# TEAMCARD-11 — Swipeable second favorite card

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA — in the first release (Product Owner, 2026-12-12).

**Goal:** A user with two or more NHL favorite teams can swipe to a second
card for their next favorite, in that team's own colors.

**Dependencies:** [TEAMCARD-01](TEAMCARD-01.md). Run after the mode tickets
that edit the card's shell, not in parallel with them.

**Read:** [design decision 10 and Still open](../favorite-team-card-design.md#product-owner-decisions)
("Second card layout"); [HOME-LEAD-02](HOME-LEAD-02.md),
`lib/useHorizontalSwipe`, `components/SlidingToggle`.

**Product Owner checkpoint:** layout before the affected work
(recommendation: swipe on phones, both cards side by side from 1024px; the
second team is the next favorite in tier order); screenshots before closing.

**Decisions:** 2026-12-12: build the second card in the first release
(Product Owner).

**Scope:** a second card instance in the second team's scheme; dots or a
switch naming both teams (keyboard reachable); swipe via
`useHorizontalSwipe`; the visible card's data loads first, the other on
demand; hidden with only one NHL favorite.

**Exclusions:** more than two cards.

**Acceptance:** swipe and switch both change cards; each card keeps its own
colors and mode; one team's failure leaves the other card working.

**Verify:** Playwright swipe and keyboard at 375, side by side at 1280.

**Evidence:** none yet.

**Release follow-ups:** none.
