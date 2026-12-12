# TEAMCARD-11 — Swipeable second favorite card

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA — build only after the single card is accepted.

**Goal:** A user with two or more NHL favorite teams can swipe to a second
card for their next favorite.

**Dependencies:** [TEAMCARD-01](TEAMCARD-01.md) accepted; mode tickets
merged so the second card is complete.

**Read:** [design decision 10](../favorite-team-card-design.md#product-owner-decisions);
[HOME-LEAD-02](HOME-LEAD-02.md) and `lib/useHorizontalSwipe`,
`components/SlidingToggle`.

**Product Owner checkpoint:** decision 10 (phones swipe; desktop side by side
from 1024px, or a switch everywhere); which team is second (recommendation:
the next favorite in tier order).

**Decisions:** 2026-12-12: "a second favorite could be a swipeable second
card" (Product Owner suggestion, not yet approved).

**Scope:** a second card in the second team's own scheme; dots or a switch
naming both teams (keyboard reachable); swipe via `useHorizontalSwipe`; only
the visible card's data loads first, the other on demand.

**Exclusions:** more than two cards.

**Acceptance:** swipe and switch both change cards; each card keeps its own
colors; one team's failure leaves the other card working.

**Verify:** Playwright swipe and keyboard at 375, side by side at 1280.

**Evidence:** none yet.

**Release follow-ups:** none.
