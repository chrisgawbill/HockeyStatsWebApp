# HOME-HUB-05 — The web app follows the 3-teams-per-league limit and shows the one-time trim notice

Delivery rules: [development workflow](../agent-development.md).

**Status:** ACTIVE (the web side of [API-HUB-01](API-HUB-01.md); split approved
in [HOME-HUB-01](HOME-HUB-01.md); started by the Product Owner 2026-12-17:
"Start limit message"). Built on main after #176 merged.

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
- 2026-12-17, confirmed against HockeyStatsAPI main 8535d39 (read-only
  clone): the 409 body is exactly `{ error: "favorite_team_limit", league,
  limit, message }`; `GET /api/favorites` returns `{ favorites, trimNotices:
  [{ league, kept, removed, trimmedAt }] }` (`kept` and `removed` are
  tri-codes, kept in keep order); `DELETE /api/favorites/trim-notice?league=`
  (default nhl) dismisses and returns `{ trimNotices }`, 404 when none; the
  primary routes take `?league=` and the API rules give NHL and AHL a
  primary.
- 2026-12-17, implementation (for Product Owner review): the notice reads
  "You can follow 3 teams per league; we kept A, B and C in the NHL. To swap
  one, use the star on a team's page." with a "Got it" button; the star's
  message reads "You can follow up to 3 NHL teams. Unfavorite one first."
  The limits live in `lib/favoriteTeamRules.ts`, which the card config reads.
- 2026-12-17, implementation: Make primary now shows for AHL favorites too
  (one primary per league, as the API allows); no AHL card uses it yet.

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

**Evidence:**

- Branch `claude/favorite-team-limit` on main adf1031 (#176 merged); API
  shapes checked against HockeyStatsAPI main 8535d39.
- Repo checks (`react/`): `pnpm tsc` PASS; `pnpm test` PASS (100 files, 609
  tests, including the 409 body and `trimNotices` parsing, the per-league
  primary, the notice wording and `ApiError` keeping the error body);
  `pnpm format:check` PASS; `pnpm build` PASS; coverage 90.8% statements.
- Browser specs in a local Playwright stand-in for Spotter (synthetic routes
  only, no recorded fixtures): `favorite-team-limit` 9 of 9 PASS (with
  screenshot attachments at 375 and 1280, light and dark); with
  `favorite-team-card`, `my-hockey-home` and `ahl-favorites`, 138 of 140
  PASS. The two failures need what the stand-in lacks: TEAMCARD-10's Game 1
  countdown (fails the same way on main) and the AHL-02 step that opens the
  NHL Maple Leafs page (recorded NHL fixtures). Re-run the same way after
  moving onto main: the same two failures only. The AHL limit check now
  waits for the save to reach the API mock (it read the writes too early
  under load; 12 of 12 PASS in parallel).
- Screenshots of the trim notices on home and the limit message on a team
  page, at 375 and 1280, light and dark, sent to the Product Owner.
- Spotter: NOT RUN (skipped by the Product Owner).
- Product Owner acceptance: pending.

**Release follow-ups:** none yet.
