# TEAMCARD-09 — "Who's back" on every team page

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA — needs Product Owner approval of the placement.

**Goal:** Every NHL team page shows the same "who's back" injury list as the
favorite team card.

**Dependencies:** [TEAMCARD-08](TEAMCARD-08.md) (the shared component),
[API-TEAMCARD-05](API-TEAMCARD-05.md).

**Read:** [design decision 11](../favorite-team-card-design.md#product-owner-decisions);
`react/src/features/teams/components/TeamPage.tsx` and its section anchors
in `types/teamPageTypes.ts`.

**Product Owner checkpoint:** approve adding it, and where (recommendation: a
"Who's back" section after the roster, with its own anchor).

**Decisions:** 2026-12-12: the tracker "could also go on every team page"
(Product Owner suggestion, not yet approved).

**Scope:** render `components/WhosBack` on `TeamPage` for NHL teams with a
teams-API call for injuries; its own loading/error state; hidden in the
AHL/PWHL views.

**Exclusions:** no change to the card.

**Acceptance:** list matches the card for the same team; failure affects only
this section.

**Verify:** Playwright on a team page with mocked injuries, empty and failing.

**Evidence:** none yet.

**Release follow-ups:** none.
