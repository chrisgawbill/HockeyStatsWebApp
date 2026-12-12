# API-TEAMCARD-05 — Injury data for "who's back" (backend)

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA — blocked on the Product Owner's source choice.

**Goal:** The API serves a team's injured players with status and expected
return, so the card (and possibly team pages) can show who is back soon.

**Dependencies:** None. Owned by HockeyStatsAPI (copy before starting). Blocks
[TEAMCARD-08](TEAMCARD-08.md) and [TEAMCARD-09](TEAMCARD-09.md).

**Read:** [design: new data, injury source](../favorite-team-card-design.md#product-owner-decisions).

**Product Owner checkpoint:** pick the source after step 1. The app has no
injury data today.

**Decisions:** 2026-12-12: a "who's back" injury tracker is wanted in playoff
mode (Product Owner request).

**Scope:**

1. **Compare sources** and record findings here, with sample payloads,
   coverage of expected return dates, update cadence, terms of use, cost,
   and key handling. Candidates to check (none verified yet):
   - the NHL web API (api-web.nhle.com): confirm whether any endpoint carries
     injury status; roster payloads may not;
   - ESPN's unofficial site API team injuries feed (undocumented, terms
     unclear);
   - a licensed sports data feed with injuries (for example Sportradar or
     SportsDataIO; paid, needs a key);
   - manual entry by the Product Owner (no feed; an admin route or file).
2. After the choice: `GET /team/injuries/:triCode` returning
   `{ updatedAt, players: [{ playerId, name, position, status, detail,
   expectedReturn, lastUpdated }] }` (`expectedReturn` an ISO date or null),
   cached with a short TTL. Keys in API configuration only.

**Exclusions:** no frontend; no injury history.

**Acceptance:** findings and recommendation recorded; after the choice, the
route serves the contract for all NHL teams, an empty list for a healthy team,
and a clear error (not stale-as-fresh data) when the source is down.

**Verify:** mapper tests against saved samples, route and cache tests.

**Evidence:** none yet.

**Release follow-ups:** deploy check.
