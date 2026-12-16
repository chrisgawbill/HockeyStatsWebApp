# TEAMCARD-09 — "Who's back" on every team page

Delivery rules: [development workflow](../agent-development.md).

**Status:** ACTIVE (started 2026-12-13 at the Product Owner's request: "Start 9 and 10 first"; awaiting the screenshot checkpoint)

**Goal:** Every NHL team page shows the same "who's back" injury list as the
favorite team card.

**Dependencies:** [TEAMCARD-08](TEAMCARD-08.md) (the shared component),
[API-TEAMCARD-05](API-TEAMCARD-05.md).

**Read:** [design decisions 11 and 16, Future ideas](../favorite-team-card-design.md#product-owner-decisions);
`react/src/features/teams/components/TeamPage.tsx` and its section anchors
in `types/teamPageTypes.ts`.

**Product Owner checkpoint:** none beyond screenshots before closing.

**Decisions (Product Owner, 2026-12-12):** build the team-page tracker in the
first release, as a section under the roster for now. Moving it near the top
is a future idea for a later team page redo (design, Future ideas); not in
this ticket.

**Scope:** render `components/WhosBack` (heading "Injuries", per TEAMCARD-08) in a section directly
under the roster on `TeamPage`, with its own anchor, for NHL teams with a
teams-API call for injuries; its own loading/error state; hidden in the
AHL/PWHL views.

**Exclusions:** no change to the card.

**Acceptance:** list matches the card for the same team; failure affects only
this section.

**Verify:** Playwright on a team page with mocked injuries, empty and failing.

**Carried forward (Product Owner, TEAMCARD-08 and PR #159):** the heading
"Injuries"; injured reserve in the theme's error red and day-to-day in its
warning amber, bold; the injury-reason icons from the one keyword table,
with the bandage fallback. The team page reuses the card's list, not a copy.

**Built to the recommendations; the Product Owner approved merging them as built (2026-12-13, PR #161):**

- **Every player, not three:** the page has room, so it lists every
  injured player (no "+N more"); two columns from 768px.
- **Current NHL season only:** injuries are today's, so a past season's
  page and the AHL and PWHL views have no section and no nav link.
- **Heading and states:** an "Injuries" section title like Roster's, with
  "Updated Dec 12" beside it; its own spinner while loading, and on failure
  "Couldn't load injuries." with Try again in the section only.

**Evidence:**

- Branch `feature/team-page-injuries` from main e6c701b. `WhosBack` split
  into the shared `WhosBackList` and the card's titled `WhosBack`;
  `useTeamInjuries` returns a load state with retry (the card still shows
  only a ready list); new `teams` `TeamInjuriesSection`; `injuries` added
  to the team page sections and nav.
- Repo checks (`react/`): `pnpm tsc` PASS; `pnpm test` PASS (90 files, 527
  tests); `pnpm format:check` PASS; `pnpm build` PASS.
- `qa/team-page-injuries.spec.mjs`, eight "TEAMCARD-09 Verify:" tests
  (the card's order, wording, tints and icons for all four players, under
  the roster with its anchor; No injuries; a failing call errors only the
  section and Try again recovers it; no section for a past season or the
  AHL; 375/1280 light/dark with no horizontal scroll): 8 of 8 pass in a
  local Playwright run against a production build (not Spotter);
  `qa/favorite-team-card.spec.mjs` still 69 of 69. Spotter: NOT RUN. Live
  data: NOT RUN. Spotter's recorded fixtures may not hold
  `/team/injuries/:triCode`; there the section would show its own error,
  and other team-page specs are unaffected outside it.
- Screenshots: the section at 375 and 1280, light and dark, taken locally.

**Release follow-ups:** none.
