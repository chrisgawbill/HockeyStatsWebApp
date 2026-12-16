# HOME-HUB-05 — The web app follows the 3-teams-per-league limit and shows the one-time trim notice

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA (the web side of [API-HUB-01](API-HUB-01.md); split approved
in [HOME-HUB-01](HOME-HUB-01.md)).

**How the work is built (Product Owner, 2026-12-16):**

- **Reusable components by design.** One favorite card component for every
  league; league, team and settings are passed in as config or props.
  Nothing league-specific is hard-coded in a shared component.
- **Front end built for reuse** wherever it makes sense; no spaghetti code.
  Follow [code conventions](../code-conventions.md).
- **CSS modules only, no inline styling.** One exception: a `style` prop may
  set a CSS custom property whose value comes from data or a runtime
  measurement (team colors, measured heights), read by the module.
- **Delivery:** its own PR, one squashed commit authored as Chris, with no AI
  or co-author lines; screenshots for the Product Owner before merge.

**Goal:** A fan who tries to follow a fourth team in a league is told the
limit for that league, and a fan whose extra teams were removed at release
sees, once, which teams were kept.

**Dependencies:** [API-HUB-01](API-HUB-01.md) deployed;
[HOME-HUB-04](HOME-HUB-04.md) (the notice shows on My Hockey home).

**Read:** API-HUB-01 Scope; `features/after-action-reports/hooks/AfterActionReportsContext.tsx`
(`MAX_FAVORITE_TEAMS`, `FavoriteTeamLimitError`), its API module,
`components/FavoriteTeamButton.tsx`, `components/FavoriteCategoryMenu.tsx`
(Make primary); TEAMCARD-17's league config.

**Product Owner checkpoint:** wording and look of the limit message and the
notice, from screenshots before merge.

**Decisions:**

- 2026-12-16, Product Owner (HOME-HUB-01 decisions 11, 15, 17): a hard limit
  of 3 teams per league now; over-limit accounts are trimmed, keeping the
  primary, then by tier, then earliest added; the fan sees a one-time note
  on My Hockey ("You can follow 3 teams per league; we kept …") and can swap
  teams from the star menu.
- 2026-12-16, reported by the Product Owner's PM chat (not checked from this
  repository, which cannot read HockeyStatsAPI): API-HUB-01 is merged to
  HockeyStatsAPI main as 8535d39; a fourth team answers 409
  `{ error: "favorite_team_limit", league, limit, message }`, and
  `GET /api/favorites` returns `trimNotices` as a list, one per league.
  Confirm the exact response shape when this ticket starts.

**Scope:**

- The 409 body's `league` and `limit` drive the message ("You can follow
  up to 3 AHL teams. Unfavorite one first."); `MAX_FAVORITE_TEAMS` and the
  shared-limit wording go; the limit per league comes from the league config
  as the fallback when the body lacks it.
- The favorites API module reads `trimNotices` (missing reads as none, so an
  older API still works) and dismisses each through the API's route.
- My Hockey home shows each notice once, above the cards, naming the league
  and the kept teams, with a dismiss button; the star menu stays the way to
  swap teams.
- Make primary is per league (one primary in each league) wherever the menu
  offers it.

**Exclusions:** no AHL or PWHL cards on home (the later AHL-on-home ticket); no change to
player limits.

**Acceptance:**

- A fourth NHL team: the star stays off and the message names the NHL and
  3; an AHL team can still be added up to 3.
- A trimmed account sees the notice once per league on home; after dismiss
  it does not come back on reload or on another device.
- With no `trimNotices` field nothing shows and nothing fails.

**Verify:** unit tests for parsing the 409 body and `trimNotices`; spec
"HOME-HUB-05 Verify:" tests with the API answered by the spec.

**Evidence:** none yet.

**Release follow-ups:** none yet.
