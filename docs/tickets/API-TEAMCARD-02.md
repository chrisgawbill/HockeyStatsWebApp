# API-TEAMCARD-02 — Team prospect data (backend)

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA

**Goal:** The API serves a team's prospects in one normalized shape, so the
tanking-mode card can show a top prospect.

**Dependencies:** None. Owned by HockeyStatsAPI (copy before starting; this
does not authorize backend edits). Blocks
[API-TEAMCARD-07](API-TEAMCARD-07.md) and [TEAMCARD-04](TEAMCARD-04.md).

**Read:** [design: tanking mode, new data](../favorite-team-card-design.md#new-data);
the API's mapping boundary rules ([architecture](../architecture.md#api-boundary), owned by HockeyStatsAPI:
cache raw payloads, map after the cache read).

**Product Owner checkpoint:** none here. The ranking rule (design decision
7) is applied in [API-TEAMCARD-07](API-TEAMCARD-07.md), which builds on this
ticket's stored data.

**Decisions:**

- 2026-12-12: candidate sources named by the Product Owner.
- 2026-12-12: free sources only: the unofficial NHL web API
  (api-web.nhle.com). Elite Prospects is not used (Product Owner, via a
  linked session).
- 2026-12-12: both endpoints are undocumented and may change, so the API
  caches them on a schedule (about weekly) rather than per request.

**Response shapes (read 2026-12-11/12, recorded by the Product Owner's
linked session; re-check before coding):**

- `GET https://api-web.nhle.com/v1/prospects/{TEAM}` (e.g. `DAL`): keys
  `forwards`, `defensemen`, `goalies`, each an array. Player fields: `id`,
  `headshot`, `firstName.default`, `lastName.default` (may also carry
  `fr`/`sv`), `sweaterNumber`, `positionCode` (L/R/C/D/G), `shootsCatches`,
  `heightInInches`, `weightInPounds`, `heightInCentimeters`,
  `weightInKilograms`, `birthDate` (YYYY-MM-DD), `birthCity.default`,
  `birthCountry`, `birthStateProvince.default`. Some fields are missing for
  some players. No stats, ranking, draft details or current club; those need
  per-player lookups.
- `GET https://api-web.nhle.com/v1/draft/rankings/now`: `draftYear`,
  `categoryId`, `categoryKey`, `draftYears[]`, `categories[]` (`{id, name,
  consumerKey}`: 1 north-american-skater, 2 international-skater,
  3 north-american-goalie, 4 international-goalie), `rankings[]` of flat
  objects: `lastName`, `firstName`, `positionCode`, `shootsCatches`,
  `heightInInches`, `weightInPounds`, `lastAmateurClub`, `lastAmateurLeague`,
  `birthDate`, `birthCity`, `birthStateProvince`, `birthCountry`,
  `midtermRank`, `finalRank`. `midtermRank`, `lastAmateurClub`/`League` and
  `birthStateProvince` can be missing; some text has broken accents
  (`MontrÃ©al`). Per category: `/v1/draft/rankings/{season}/{category}`. On
  2026-12-12 it still showed the 2026 draft. These are draft-eligible
  players, not a team's prospects: useful for a later "who the team could
  draft" idea, not for this ticket's top prospect.

**Scope:**

1. **Per-player details:** the prospects list lacks draft details and current
   club. Find the per-player endpoint that carries them (expected: the
   player landing payload, `/v1/player/{id}/landing`; confirm its field
   names, including `draftDetails` and `seasonTotals`), record the shape
   here, and count the calls (one per prospect,
   roughly 15-30 per team). Keep these lookups inside the weekly refresh,
   never on a user request.
2. **Weekly refresh:** fetch the 32 prospects lists and their per-player
   details about weekly, store the raw payloads, and serve the last good copy
   when a refresh fails (with its fetch time). Follow the API's mapping
   boundary: cache raw, map on read.
3. **Route:** `GET /team/prospects/:triCode` returning `{ updatedAt,
   prospects: [{ playerId, name, position, birthDate, headshot,
   currentTeam, currentLeague, draftYear, draftRound, draftOverall,
   draftDate }] }`. API-TEAMCARD-07 adds the ranking fields.
   Missing source fields are `null`. Names use `default`; repair
   mis-decoded UTF-8 text (`MontrÃ©al` → `Montréal`) in the mapper, tested.
4. **Not in scope here:** the draft rankings endpoint (recorded above for a
   later ticket).

**Exclusions:** No Elite Prospects or other keyed source; no draft
rankings page; no frontend.

**Acceptance:** per-player endpoint findings recorded; the route returns the
contract for all 32 teams from the weekly cache, an empty list (not an
error) for a team the source lacks, and the last good copy when NHL is down.

**Verify:** mapper tests against saved sample payloads (missing fields,
broken accents), refresh test (failure keeps the last good copy), route test.

**Evidence:** none yet.

**Release follow-ups:** deploy check; watch for unannounced NHL payload changes
(unofficial endpoint).
