# API-TEAMCARD-01 — Primary favorite team flag (backend)

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA

**Goal:** A signed-in user can mark one favorite team as their primary team,
and every favorites read says which one it is, so the home
[favorite team card](../favorite-team-card-design.md) follows it.

**Dependencies:** None. Owned by the HockeyStatsAPI repository: copy and adapt
this ticket to that repository's workflow before starting; starting it here
does not authorize backend edits. Must deploy before
[TEAMCARD-02](TEAMCARD-02.md); [TEAMCARD-01](TEAMCARD-01.md) works without it.

**Read:** [design: decisions 1](../favorite-team-card-design.md#product-owner-decisions);
the favorites routes and the `tier`/`label` change from
[API-FAN-01](API-FAN-01.md) as the pattern; [API-AHL-03](API-AHL-03.md) for
league-keyed favorites.

**Product Owner checkpoint:** Confirm: may an AHL favorite be primary?
Recommendation: NHL only, since the card is NHL only.

**Decisions:**

- 2026-12-12: the card follows one primary favorite team that sets its
  colors (Product Owner request).
- 2026-12-12: add a Make primary option now, backed by this flag
  ([design decision 1](../favorite-team-card-design.md#product-owner-decisions)).

**Scope:**

- Each favorite team in `GET /api/favorites` gains `isPrimary: boolean`.
- `PUT /api/favorites/:triCode/primary` makes that favorite the only primary
  one (clears the previous one in the same transaction);
  `DELETE /api/favorites/:triCode/primary` clears it. 404 when the team is
  not a favorite; 409 for an AHL favorite if NHL-only is confirmed.
- Unfavoriting the primary team leaves the user with no primary.
- Existing users start with none; nothing is backfilled.
- At most one primary per user enforced in the database (partial unique
  index), not only in code.

**Exclusions:** No change to tiers, push mutes or reports.

**Acceptance:** Setting B after A leaves only B primary; clearing and
unfavoriting behave as above; responses from an older client still parse.

**Verify:** route and service tests for set, switch, clear, unfavorite,
not-a-favorite, and the unique constraint; README route list updated.

**Evidence:** none yet.

**Release follow-ups:** deploy check before TEAMCARD-02 is tested against the
live API.
