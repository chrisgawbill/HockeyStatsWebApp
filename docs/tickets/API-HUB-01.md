# API-HUB-01 — Favorites per league: a hard limit of 3 teams and one primary in each league (backend)

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA (split approved by the Product Owner 2026-12-16 in
[HOME-HUB-01](HOME-HUB-01.md); not started). HockeyStatsAPI.

**How the work is built (Product Owner, 2026-12-16):**

- **Configuration, not hard-coding.** The per-league team limit and the
  leagues that allow a primary are configuration in one place, not numbers
  scattered through services and routes, so the frontend's league config can
  mirror them.
- **Reusable code** wherever it makes sense; no spaghetti code.
- **Delivery:** one squashed commit authored as Chris, with no AI or
  co-author lines.

**Goal:** A signed-in fan can follow at most 3 teams in each league and mark
one of them, per league, as their primary team. Accounts already over the
limit are trimmed once, by the approved keep order.

**Dependencies:** [API-AHL-03](API-AHL-03.md) (per-league favorites keys),
[API-TEAMCARD-01](API-TEAMCARD-01.md) (primary flag). The web app's AHL
"Make primary" and the per-league limit message come in the AHL-on-home
ticket (HOME-HUB-01 split item 6). PWHL favorites stay with API-PWHL-02.
Release order: this ticket deploys before any web ticket that relies on a
per-league primary.

**Read:** HOME-HUB-01 decisions 6, 11, 15 and 17; HockeyStatsAPI
`src/slices/afterActionReports/afterActionReportService.js`
(`MAX_FAVORITE_TEAMS`), the favorites routes and repository, the primary
routes from API-TEAMCARD-01, migrations 015 (API-AHL-03) and the primary
index migration.

**Product Owner checkpoint:**

- Before the trim runs in production: the count of affected accounts (and
  teams to be removed), reported to the Product Owner, then his separate go.
  Approving this ticket does not approve running the trim.

**Decisions:**

- 2026-12-16, Product Owner (HOME-HUB-01 decision 6): one primary team per
  league.
- 2026-12-16, Product Owner (decisions 11 and 15): a real, hard favorites
  limit of 3 teams per league, applied now, including to accounts already
  over it. The 10-player limit is unchanged.
- 2026-12-16, Product Owner (decision 17, "Yes, trim that way"): per league,
  keep the primary team, then by fan tier (Diehard, Fan, Curious), then the
  earliest added, up to 3; remove the rest.
- 2026-12-16, PM: the shared 5-team limit across leagues goes away; each
  league has its own limit of 3.

**Scope:**

- **Limit:** adding a fourth team in a league answers 409 with a body that
  names the league and the limit (for example
  `{ error: "favorite_team_limit", league: "nhl", limit: 3 }`), so the web
  app can word the message. Teams in other leagues do not count.
- **Primary per league:** `PUT /api/favorites/:triCode/primary?league=<l>`
  makes that favorite the only primary in its league and leaves other
  leagues' primaries alone; `DELETE` clears it. AHL no longer answers 409.
  The database allows at most one primary per user per league (the partial
  unique index gains `league`). Responses keep `isPrimary` per favorite.
- **Trim migration:** for each user and league over 3 teams, keep by the
  approved order and delete the rest, with their tiers, labels and push
  mutes. A dry-run script prints the affected account and team counts
  without changing data. The migration itself runs only after the Product
  Owner's go.
- **Trim notice data:** the trim records, per user and league, which teams
  were removed, and `GET /api/favorites` returns it once until dismissed
  (for example `trimNotice: { league, kept, removed }`, with a dismiss
  route). The web ticket shows it on My Hockey.
- Removed teams stop their After Action Reports and game pushes, as any
  unfavorited team does.
- README favorites section updated.

**Exclusions:** No PWHL favorites (API-PWHL-02); no change to the player
limit, tiers, labels or report content; no frontend change.

**Acceptance:**

- With 3 NHL teams, adding a fourth NHL team is 409 with the league and
  limit; adding an AHL team still works up to 3 AHL teams.
- A user can have one NHL primary and one AHL primary at once; setting a
  new NHL primary leaves the AHL one in place.
- An account with 5 NHL teams (primary, then tiers mixed) keeps exactly the
  primary and the next two by tier, then earliest added; the two removed are
  listed once in the trim notice, and stop getting reports and pushes.
- Accounts at or under the limit are unchanged by the migration (rows,
  tiers, labels, mutes, times identical).
- The dry run reports counts and changes nothing.

**Verify:** route and service tests for the per-league limit, per-league
primary (set, switch, clear, unfavorite, other league untouched, unique
index), the keep order with ties, the trim notice and dismiss; the
migration and dry run on real Postgres with seeded over-limit accounts.

**Evidence:** none yet.

**Release follow-ups:** dry-run count on production reported to the Product
Owner; his go before the trim runs; deploy before the AHL-on-home ticket.
