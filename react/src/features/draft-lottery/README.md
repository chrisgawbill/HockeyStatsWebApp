# draft-lottery

**Owns:** draft lottery odds rows, the odds card and the lottery simulation
(`utils/draftLotterySim.ts`, `hooks/useDraftLotterySimulation.ts`).

**Routes:** none of its own; the board shows on `/leagues` (NHL view) through
`app/DraftLotteryBoard`, landed by `#draft-lottery`.

**Used by other code:** `DraftLotteryOddsRow` (`app/DraftLotteryBoard`).

**Uses:** no other feature; `domain/standingsTeam` (`StandingsTeam` model, to
build the board).

**Data:** none of its own; reads the standings context.
