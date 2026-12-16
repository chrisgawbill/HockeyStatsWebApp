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

**Decision (Product Owner, 2026-12-13):** color the status words so they
scan: "IR verbage can be in a readable red font (not bright red but not too
dark). Day to day can be ... dark orange yellow." The leading status words
are tinted and bold, the "back in ..." part stays plain: injured reserve
(long-term included) in the theme's error color (`--color-danger`: #ba1a1a
light, #ffb4ab dark), day-to-day in its warning color
(`--ds-color-warning`: #8a5000 light, #ffb95c dark); "Out" stays plain.
Contrast on the card, computed from the tokens: about 5.8:1 light and
10:1 dark. The words carry the meaning, so color is never the only signal.

**Decision (Product Owner, 2026-12-13):** "Add the icons" and "Also map out
icons for possible hockey injury reasons so we aren't limited." Each row's
detail line starts with a small muted icon for the injury reason: inline
stroke SVGs like the app's other icons, never emoji, decorative
(`aria-hidden`) because the reason is written next to it. One ordered table
in `lib/injuryIcon.ts` (`INJURY_ICON_KEYWORDS`) matches whole words, case
ignored; the first group that matches wins, a reason that matches none gets
the plain bandage, and a row with no reason gets no icon:

| Icon            | Kind        | Keywords                                                                                                                                    |
| --------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Thermometer     | `illness`   | illness, ill, sick, flu, virus, viral, covid, infection, fever, mono, stomach                                                               |
| Head in profile | `head`      | head, concussion, neck                                                                                                                      |
| Eye             | `face`      | face, facial, eye, orbital, jaw, mouth, dental, tooth, teeth, nose                                                                          |
| Hand            | `arm`       | shoulder, collarbone, clavicle, arm, bicep(s), tricep(s), elbow, forearm, wrist, hand, finger, thumb                                        |
| Leg and foot    | `lowerBody` | lower body, hip, groin, pelvis, leg, thigh, hamstring, quad(riceps), knee, acl, mcl, meniscus, calf, shin, achilles, ankle, foot, feet, toe |
| Shirt           | `upperBody` | upper body, chest, rib(s), sternum, core, abdominal, abdomen, oblique, back, spine, torso                                                   |
| House           | `personal`  | personal, family, bereavement, paternity                                                                                                    |
| Moon            | `rest`      | rest, maintenance, load management                                                                                                          |
| Bandage         | `general`   | anything else (undisclosed, unknown wording)                                                                                                |

"Upper body" and "lower body" also match with a hyphen. Adding a reason is
one keyword in the table.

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
