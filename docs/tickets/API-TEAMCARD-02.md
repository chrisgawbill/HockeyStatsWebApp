# API-TEAMCARD-02 — Team prospect data (backend)

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA

**Goal:** The API serves a team's prospects in one normalized shape, so the
tanking-mode card can show a top prospect.

**Dependencies:** None. Owned by HockeyStatsAPI (copy before starting; this
does not authorize backend edits). Blocks [TEAMCARD-04](TEAMCARD-04.md).

**Read:** [design: tanking mode, new data](../favorite-team-card-design.md#new-data);
the API's mapping boundary rules ([architecture](../architecture.md#mapping-boundary):
cache raw payloads, map after the cache read).

**Product Owner checkpoint:** Two gates.

1. Before any route work: the source. Step 1 below produces sample data and a
   comparison; the Product Owner picks.
2. The "top prospect" rule (design decision 6), shown on real samples for
   three teams.

**Decisions:** 2026-12-12: candidate sources named by the Product Owner (below).

**Scope:**

1. **Check the candidates** and write the findings into this ticket:
   - `https://api-web.nhle.com/v1/prospects/{team}` (team prospects) and
     `https://api-web.nhle.com/v1/draft/rankings/now` (NHL Central Scouting
     draft rankings). Unofficial; community-documented in
     Zmalski/NHL-API-Reference; response fields are undocumented. Record the
     real field names, which fields are reliably present (draft round/pick,
     birth date, current team/league, position, headshot), update cadence,
     and whether any ranking or order is implied. Expectation to confirm:
     the rankings list covers draft-eligible players not yet owned by any
     team, so it suits "who the team could draft" more than "the team's top
     prospect".
   - Elite Prospects API: needs an API key. Record what a key costs or
     requires, terms of use for display, the fields and any prospect
     ranking it offers. Do not sign up or put a key anywhere without the
     Product Owner.
   - Recommend one source (or the NHL endpoint with Elite Prospects later)
     with the sample payloads.
2. After the decision: `GET /team/prospects/:triCode` returning
   `{ prospects: [{ playerId, name, position, birthDate, currentTeam,
   currentLeague, draftYear, draftRound, draftOverall, headshot, rank }] }`
   (`rank` null when the source has none), cached like other NHL payloads
   (raw payload cached, mapped on read). Keys, if any, in API configuration
   only.

**Exclusions:** No draft rankings page; no frontend.

**Acceptance:** Step 1 findings and recommendation recorded; after the choice,
the route returns the contract for all 32 teams, with an empty list (not an
error) for a team the source lacks.

**Verify:** mapper tests against saved sample payloads (including missing
fields), route test, cache test.

**Evidence:** none yet.

**Release follow-ups:** deploy check; watch for unannounced NHL payload changes
(unofficial endpoint).
