# TEAMCARD-13 — Playoff series card

Delivery rules: [development workflow](../agent-development.md).

**Status:** IDEA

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

**Evidence:** none yet.

**Release follow-ups:** live check in the first playoff round.
