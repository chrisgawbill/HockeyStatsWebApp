# TEAMCARD-13 — Playoff series card

Delivery rules: [development workflow](../agent-development.md).

**Status:** ACTIVE

**Goal:** Once the team's first playoff game starts, the card shows its
series: opponent, series score and next game, until the team is eliminated
or wins the Cup.

**Dependencies:** [TEAMCARD-10](TEAMCARD-10.md) (it hands over at Game 1). No
API change: series from the season schedule's playoff games.

**Read:** [design: playoff series, decision 13](../favorite-team-card-design.md#playoff-series);
`features/my-hockey/utils/feedSelection.ts` (next game, box-score backfill for
started games), `lib/gamePath.ts`, `components/TeamLogo`.

**Product Owner checkpoint:** 375/1280 light/dark screenshots before closing.
Recommendation for wording: "Round 1 · Game 4", "DAL leads 2-1" / "Series
tied 1-1", next game with date and home/away.

**Decisions (Product Owner, 2026-12-12):** in the playoffs the card is a series
card with opponent, series score and next game; the off-season (hidden card)
starts at the team's elimination or Cup win.

**Decisions (Product Owner, 2026-12-15, relayed):** start once the card
collapse PR (#165) is open. The approved mockup: "Round 1 · Game 4" above;
both logos with series wins around "NYR leads 2-1" / "Series tied 1-1",
linking to the matchup page; a thin seven-game bar by each game's winner
(grey unplayed); "Next: Game 4 · date · time" with vs/at.

**Choices for Product Owner review (built as recommended; Chris asked on
2026-12-15, relayed with his Allow, for these to merge without waiting):**

- Game-by-game bar: included, as in the mockup, though the ticket excluded a
  game-by-game list. It is a bar only, no per-game scores. Team wins use the
  team accent, opponent wins the secondary text grey, unplayed the divider
  grey: the card keeps only its own team's colors.
- In series mode the series' "Next:" row replaces the card's "Next game"
  section, the playoff odds row, and the Clinched badge and countdown
  (TEAMCARD-10 hands over once Game 1 is live or final).
- Round and opponent come from the NHL game ids (round digit), as
  `lib/playoffSeries.ts` already does, not from counting opponents.
- Wording: "Series tied 0-0" before a game is final; "TOR wins 4-2" once
  decided; "Next round to be set" between rounds; "Now: Game 4 · Live" while a
  game is live (the score waits for the final). Round names stay "Round N"
  through the Final.

**Scope:** a pure series builder in `features/my-hockey/utils` (unit tested):
from the team's playoff games, the current opponent (the latest playoff
game's other team), round number (count of distinct opponents), series wins
from completed games, and the next game; series over (4 wins) → the next round
once scheduled, or the off-season when the team lost or won the Final. The
card shows opponent logo and name (linking to `/matchup` for the pair),
series score, round and next game (through `lib/gamePath.ts`); the mode tag
reads "Playoffs". Live games count only when final.

**Exclusions:** bracket view; series stats; game-by-game list.

**Acceptance:** right opponent, round and score through a full series and into
the next round; hidden after elimination or a Cup win; a live game does not
change the score until final.

**Verify:** unit tests on schedule fixtures (series start, 2-1, a sweep, a
Game 7 loss, Cup win, between rounds); Playwright with mocked playoff games.

**Evidence:**

- Branch `feature/team-card-playoff-series`, rebased on main 0a28ccff
  (after TEAMCARD-15, #165). New
  `utils/playoffSeriesCard.ts` (`buildPlayoffSeriesCard` and wording),
  `components/PlayoffSeriesBody.tsx`; `lib/teamCardMode.ts` gains the
  `series` mode ("Playoffs" chip, the strip's too); `lib/playoffSeries.ts`
  `hasStartedPlayoffs`; `lib/nhlGameId.ts` `getPlayoffGameNumber`.
- Repo checks (`react/`): `pnpm tsc` PASS; `pnpm test` PASS (92 files, 557
  tests; series start, 2-1, a sweep, between rounds, next round, a Game 7
  loss, a Cup win); `pnpm format:check` PASS; `pnpm build` PASS.
- `qa/favorite-team-card.spec.mjs` in a local Playwright stand-in for
  Spotter: 99 of 100 PASS, all TEAMCARD-13 and TEAMCARD-15 tests included; the one failure is
  the TEAMCARD-10 Game 1 countdown test, failing the same way on main there.
- Spotter: NOT RUN (Product Owner chose to skip; release follow-up).

**Release follow-ups:** live check in the first playoff round.
