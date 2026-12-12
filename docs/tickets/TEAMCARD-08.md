# TEAMCARD-08 — Injuries on the favorite team card

Delivery rules: [development workflow](../agent-development.md).

**Status:** ACTIVE (started 2026-12-12 at the Product Owner's request: "do the injuries on the front end first")

**Goal:** In playoff mode the card lists injured players and who is due back
soonest.

**Dependencies:** [API-TEAMCARD-05](API-TEAMCARD-05.md) deployed;
[TEAMCARD-07](TEAMCARD-07.md) (same playoff body).

**Read:** API-TEAMCARD-05's contract; `react/src/lib/dateFormat.ts`.

**Product Owner checkpoint:** row wording (recommendation: "Back in ~5 days",
"Day-to-day", "Out, no timeline", "Returned" for players back in the last 7
days); how many rows (recommendation: up to 3, soonest back first).

**Decisions:** 2026-12-12: a "who's back" tracker in playoff mode (Product
Owner request).

**Scope:** a shared `components/WhosBack` (own CSS module, structural props)
so TEAMCARD-09 can reuse it on team pages; the API module in
`features/my-hockey/api`; pure sorting/labeling in `lib/` with tests;
section hidden on failure; "No injuries" when the list is empty.

**Exclusions:** team page placement (TEAMCARD-09).

**Acceptance:** sorted soonest back first; status stated in text; dates in
the user's local time zone.

**Verify:** unit tests for labels and sort; Playwright with mocked injuries,
an empty list and a failure.

**API as merged (HockeyStatsAPI bca0fa3, API-TEAMCARD-05):**
`GET /team/injuries/:triCode` -> `{ updatedAt, source, players: [{ playerId,
name, position, status, detail, expectedReturn, lastUpdated, source }] }`;
ESPN with manual entries as fallback (`source: 'manual'`), 503 when neither
answers. Statuses `day-to-day`, `out`, `injured-reserve`. Players already
back are not served, so there is no "Returned" row.

**Built to the recommendations, pending Product Owner confirmation:** up to
3 rows, soonest back first (dated returns by date, then day-to-day, out,
injured reserve), "+N more injured" below; each row is name, "RW ·
Illness", and "Day-to-day · back in ~2 days" / "Out · back tomorrow" /
"Day-to-day" / "Out, no timeline"; "No injuries" for a healthy team; the
section is hidden while loading and when the source is down.

**Decision (Product Owner, 2026-12-12):** "It should show for every single
team": the injury list shows on every card (playoff, tanking and neutral), not
only in playoff mode. It sits between the mode body and the next game.

**Decision (Product Owner, 2026-12-12):** the section heading reads
"Injuries", not "Who's back" ("just label it simply as injuries"). The
heading lives in the shared `components/WhosBack`, so team pages
(TEAMCARD-09) get it too.

**Evidence:**

- Branch `feature/team-card-injuries` from main 839d17d. Shared
  `components/WhosBack` (structural rows) for TEAMCARD-09; sort and wording
  in `lib/injuryStatus.ts`; `lib/positionName.ts` and `formatUpdatedLabel`
  moved out of the prospects code for reuse.
- Repo checks (`react/`): `pnpm tsc` PASS; `pnpm test` PASS (85 files, 469
  tests); `pnpm format:check` PASS; `pnpm build` PASS.
- `qa/favorite-team-card.spec.mjs`, four "TEAMCARD-08 Verify:" tests
  (order, wording and "+1 more"; No injuries; source down hides it with no
  card error; shown on tanking-mode and neutral cards): 50 of 50 in the file pass in
  a local Playwright run against a production build (not Spotter). Spotter:
  NOT RUN. Live data: NOT RUN.

**Release follow-ups:** none.
