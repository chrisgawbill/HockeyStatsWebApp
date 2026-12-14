# TEAMCARD-07 — Playoff mode: odds, projected seed, first-round opponent, Cup odds

Delivery rules: [development workflow](../agent-development.md).

**Status:** ACTIVE (started by the Product Owner 2026-12-14: "Start
TEAMCARD-07, then TEAMCARD-12")

**Goal:** In playoff mode the card shows playoff odds (also in the strip),
the projected seed, the likely first-round opponent and simulated Cup odds.

**Dependencies:** [API-TEAMCARD-04](API-TEAMCARD-04.md) deployed;
[TEAMCARD-06](TEAMCARD-06.md) (same playoff body; do not edit it in
parallel).

**Read:** API-TEAMCARD-04's contract; `react/src/lib/gamePath.ts`
(`getMatchupPreviewPath`) for the opponent link.

**Product Owner checkpoint:** layout review with real numbers; the estimate
label wording (recommendation: "Estimates · updated <night>" under the
row).

**Decisions (Product Owner, 2026-12-12):** playoff odds, projected seed,
likely first-round opponent and simulated Cup odds; odds come from the
API's nightly run, the same for everyone, never simulated in the browser;
labeled "Projections" through the team's 10th game and "Estimates" after
(TEAMCARD-01 owns the label rule).

**Scope:** reuse TEAMCARD-01's playoff-odds API module; a compact stat row (odds, seed, Cup odds) with
accent color on the numbers only; the likely opponent with logo and its
probability, linking to `/matchup` for the two teams (the existing matchup
preview, not a new view); odds rounding rules (<1% shown as "<1%", >99% as
">99%" unless clinched/eliminated); section hidden on fetch failure while
the strip still shows.

**Exclusions:** no new matchup view; no odds history chart.

**Acceptance:** numbers match the API response; rounding rules hold; opponent
link opens the matchup page.

**Verify:** unit tests for formatting and opponent pick; Playwright with
mocked odds, including fetch failure.

**Decision (Product Owner, 2026-12-14, estimate label checkpoint):** "Get
rid of "Estimates" and just have "Updated"": the line under the odds row
reads "Updated Sat, Dec 12" (the night of games the run counts through),
with no "Estimates" or "Projections" word, in every week of the season.
This sets aside the 2026-12-12 decisions that the odds are labeled as
estimates (API-TEAMCARD-04, design) and as "Projections" then "Estimates"
(TEAMCARD-01).

**Decisions (Product Owner, 2026-12-14, "Yes to everything", answering the
PM's three picks and two label questions):**

1. Playoff mode's tag shows no odds caption; the odds row carries them.
2. Projected seed in NHL terms: "Div. 1st/2nd/3rd", "WC1", "WC2".
3. Likely opponent's percentage is its share of all simulated seasons, as
   the API gives it.
4. The odds row shows only "Updated <night>" in the first 10 games too
   (no "Projections").
5. The tanking card's caption drops its label too: "12% playoff odds", no
   "Estimates" or "Projections" (a TEAMCARD-01 change, made in this
   ticket's pull request so both modes change together; `getOddsLabel`
   and its tests are removed).

**Layout review:** screenshots with Utah's live odds sent 2026-12-14.

**Acceptance (Product Owner, 2026-12-14):** "Merge both": pull request
#163 approved and merged, accepting the layout. The ticket stays ACTIVE
until Spotter runs (skipped at the Product Owner's call).

**Dependency check (2026-12-14):** API-TEAMCARD-04 is live: the API runs
main 697c69a (Jenkins #33, migrations 020-022 applied);
`GET /standings/playoff-odds` returns 200 with all 32 teams; the notifier
runs the nightly schedule; latest run `simulatedAt`
2026-12-13T06:00:00.042Z, `basedOnGamesThrough` 2026-12-12, 10000 runs
(checked on the API host and reported by the Product Owner).
TEAMCARD-06's playoff body is merged; no open pull request edits it.

**Implementation choices (PM; the label, caption, seed and opponent choices
were approved by the Product Owner on 2026-12-14, above):**

- One row under the clinch strip or the Clinched look: "Playoff odds",
  "Projected seed", "Cup odds"; then "Likely first round" with the
  opponent's logo, name and share of runs, linking to
  `/matchup?teamA=<team>&teamB=<opponent>` (the existing page, no game
  picked; `lib/gamePath.ts` `getMatchupPath`); then "Updated Sat, Dec 12"
  (the night the run counts through, `basedOnGamesThrough`; see the
  Product Owner's decision above).
- In playoff mode the mode tag drops its "NN% playoff odds · Estimates"
  caption, since the row now gives the odds; tanking mode keeps the
  caption. Two TEAMCARD-01 browser checks of that caption now read the
  row; the Projections-through-the-10th-game check moved to a tanking
  team, where the label still shows.
- Projected seed in NHL terms: the API's conference seeds 1-2 read
  "Div. 1st", 3-4 "Div. 2nd", 5-6 "Div. 3rd", 7 "WC1", 8 "WC2"; no seed
  tile when the runs give none.
- Likely opponent: the highest share of runs (the API's order breaks a
  tie), shown as the share of all runs, as the API gives it (so the
  opponents add up to the playoff odds).
- Rounding (`utils/playoffOutlook.ts` `formatOddsPercent`) for every odds
  figure on the card and the second team's strip: whole percent; under 1
  (zero included) "<1%"; over 99 (100 included) ">99%"; "100%" only once
  the NHL marks a clinch and "0%" once it marks the team eliminated (Cup
  odds too). A simulated 0 or 100 alone is not proof.
- "Also in the strip": the second team's strip keeps its playoff odds stat,
  now with the same rounding; on an odds failure the card is neutral (no
  odds row) and the strip still shows.
- Team color (`--team-accent`) on the numbers only; labels, opponent name
  and the label line use the card's text colors.

**Evidence:**

- Repo checks (`react/`), branch `feature/team-card-playoff-odds`:
  `pnpm tsc` PASS; `pnpm test` PASS (91 files, 544 tests; new
  `utils/playoffOutlook.test.ts` for rounding, opponent pick, seed and
  label, plus strip rounding, settled spot, odds entry and
  `getMatchupPath`); `pnpm format:check` PASS; `pnpm build` PASS.
- `qa/favorite-team-card.spec.mjs`, local Playwright 1.63 run against a
  production build with a minimal stand-in for Spotter's test module (not a
  Spotter run): 76 of 77 PASS, including every TEAMCARD-07 test (API
  numbers, opponent link to the matchup page, rounding and the clinch,
  fetch failure with the strip still showing, 375/1280 light/dark
  screenshots with no horizontal scroll) and the updated TEAMCARD-01
  checks. The one failure, TEAMCARD-10's Game 1 countdown request check,
  fails the same way on main d153ed5 in this stand-in: home sections with
  no recorded fixtures retry in the background.
- Layout review screenshots with real numbers (2026-12-14): Utah's entry
  exactly as `GET /standings/playoff-odds` served it (run
  2026-12-13T06:00:00.042Z, games through 2026-12-12; pulled on the API
  host): 52.8 / seed 8 / Cup 0.5 / EDM 19.2 read "53%", "WC2", "<1%",
  "Edmonton Oilers 19%", "Updated Sat, Dec 12"; 375 and 1280, light and
  dark, no horizontal scroll (local build; header record and schedule were
  test values). Product Owner review pending.
- Spotter run: NOT RUN (Product Owner's call to skip Spotter on this
  ticket).

**Release follow-ups:** Spotter run on the pushed branch (skipped at the
Product Owner's call, 2026-12-14).
