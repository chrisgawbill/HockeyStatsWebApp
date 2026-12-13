# API-TEAMCARD-03 — Player birth dates on the team roster (backend)

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA

**Goal:** Roster players carry their birth date, so the young-core section can
list the team's young core (25 and under).

**Dependencies:** None. Owned by HockeyStatsAPI (copy before starting). Blocks
[API-TEAMCARD-08](API-TEAMCARD-08.md) (it lists the young core) and
[TEAMCARD-05](TEAMCARD-05.md).

**Read:** the `/team/roster/:triCode` mapper; frontend
`react/src/features/teams/api/teamsApi.ts` `TeamRosterResponseDto` (consumer).

**Product Owner checkpoint:** none.

**Decisions:** 2026-12-12: young core = under-23 players' growth against
last season, with a last-10-games toggle
([design decision 9](../favorite-team-card-design.md#product-owner-decisions)).

**Decision (Product Owner, 2026-12-13):** the young core is players 25 and under, not under
23 ("Make the young core 25 and under", TEAMCARD-05).

**Scope:** add `birthDate` (ISO `YYYY-MM-DD`, or `null` when the payload lacks
it) to each roster player, mapped from the cached NHL roster payload. Additive
only; no other field changes. Check whether the NHL roster payload carries it;
if not, record the alternative (player landing payload, one per player,
cached) and its request cost before adding calls. The NHL prospects payload carries
`birthDate` (see [API-TEAMCARD-02](API-TEAMCARD-02.md)), which shows the NHL
web API exposes it per player; prospects are not roster players, so it does
not replace the roster field.

**Exclusions:** no age computation in the API.

**Acceptance:** every NHL roster player has `birthDate` or `null`; AHL/PWHL
rosters unchanged or `null`.

**Verify:** mapper test with and without the field.

**Evidence:** none yet.

**Release follow-ups:** deploy check.
