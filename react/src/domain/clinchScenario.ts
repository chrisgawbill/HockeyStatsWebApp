import { isCompletedGameState } from '@/domain/gameStatus';

/**
 * A conference standings row as the clinch scenario reads it. The card maps
 * the standings feature's rows to it, so lib/ needs no feature types.
 */
export interface ClinchRaceTeam {
  triCode: string;
  divisionName: string;
  points: number;
  /** The NHL clinching letter (x, y, z, p, e) or empty. */
  clinchingIndicator: string;
}

/** A season schedule game as the clinch scenario reads it; teams are tri-codes. */
export interface ClinchRaceGame {
  homeTeam: string;
  awayTeam: string;
  /** ISO start time. */
  startTime: string;
  gameState: string;
  isRegularSeason: boolean;
}

/** What the team itself needs tonight: a win, or at least a point. */
export type TeamClinchResult = 'win' | 'point';

/** A loss that leaves a team at most one point ('loss') or none. */
export type LossResult = 'loss' | 'regulation loss';

/** A rival result the team needs tonight. */
export interface RivalCondition {
  triCode: string;
  result: LossResult;
}

/** What tonight's games can do for the team's playoff spot. */
export type ClinchScenario =
  | { kind: 'clinched' }
  | {
      kind: 'clinch';
      /** Null when the team's own result does not matter or it does not play. */
      teamResult: TeamClinchResult | null;
      rivalResults: RivalCondition[];
    }
  | { kind: 'clinch-with-help' }
  | { kind: 'eliminated'; teamResult: LossResult }
  | { kind: 'could-be-eliminated' };

export interface ClinchScenarioInput {
  triCode: string;
  /** Every team in the team's conference, the team included. */
  conferenceTeams: ClinchRaceTeam[];
  /** The season's games. */
  games: ClinchRaceGame[];
  now: Date;
}

/** Tonight's games that matter, above which the scenario is not worked out. */
const MAX_TONIGHT_GAMES = 6;

/** Rival results a clinch condition may name before it reads "needs help". */
const MAX_RIVAL_CONDITIONS = 2;

const DIVISION_SPOTS = 3;
const WILD_CARD_SPOTS = 2;
const POINTS_PER_WIN = 2;
const ELIMINATED_INDICATOR = 'e';

/**
 * Tonight's possible results as [home points, away points]: home regulation
 * win, home overtime/shootout win, away regulation win, away overtime/shootout
 * win.
 */
const GAME_OUTCOMES: ReadonlyArray<readonly [number, number]> = [
  [2, 0],
  [2, 1],
  [0, 2],
  [1, 2],
];

/** Team results from weakest to strongest; null means any result. */
const TEAM_CLINCH_RESULTS: ReadonlyArray<TeamClinchResult | null> = [
  null,
  'point',
  'win',
];

const LOSS_RESULTS: readonly LossResult[] = ['loss', 'regulation loss'];

const MIN_POINTS_FOR_RESULT: Record<TeamClinchResult, number> = {
  point: 1,
  win: 2,
};

const MAX_POINTS_FOR_LOSS: Record<LossResult, number> = {
  loss: 1,
  'regulation loss': 0,
};

/** A team's banked points and the most it can still finish with. */
interface PointsBounds {
  points: number;
  maxPoints: number;
}

type BoundsOf = (team: ClinchRaceTeam) => PointsBounds;

/** One combination of tonight's results and what it proves. */
interface TonightOutcome {
  pointsTonight: Map<string, number>;
  clinches: boolean;
  eliminates: boolean;
}

/**
 * Works out what tonight's games can do for the team's playoff spot with the
 * points-only bound of the division and wild-card format: ties count against
 * the team, and NHL tiebreakers are not modeled. An NHL clinch mark reads
 * "clinched". Null when the bound already settles the race before tonight,
 * when nothing tonight can change it, or when more than six games tonight
 * matter.
 */
export function buildClinchScenario({
  triCode,
  conferenceTeams,
  games,
  now,
}: ClinchScenarioInput): ClinchScenario | null {
  const team = conferenceTeams.find((row) => row.triCode === triCode);
  if (!team) return null;
  if (hasOfficiallyClinched(team)) return { kind: 'clinched' };

  const gamesLeft = countGamesLeft(games);
  const gamesLeftFor = (row: ClinchRaceTeam) => gamesLeft.get(row.triCode) ?? 0;
  // Only teams that can still reach the team's points can catch it or pass
  // its best total, so every other team is out of both bounds.
  const rivals = conferenceTeams.filter(
    (row) =>
      row !== team &&
      row.points + POINTS_PER_WIN * gamesLeftFor(row) >= team.points,
  );
  const boundsBeforeTonight: BoundsOf = (row) => ({
    points: row.points,
    maxPoints: row.points + POINTS_PER_WIN * gamesLeftFor(row),
  });
  if (
    provesClinch(team, rivals, boundsBeforeTonight) ||
    provesElimination(team, rivals, boundsBeforeTonight)
  ) {
    return null;
  }

  const raceTriCodes = new Set([team, ...rivals].map((row) => row.triCode));
  const tonightGames = listTonightGames(games, now).filter(
    (game) =>
      raceTriCodes.has(game.homeTeam) || raceTriCodes.has(game.awayTeam),
  );
  if (tonightGames.length > MAX_TONIGHT_GAMES) return null;

  const outcomes = evaluateTonightOutcomes(
    team,
    rivals,
    tonightGames,
    gamesLeftFor,
  );
  if (
    outcomes.every((outcome) => outcome.clinches) ||
    outcomes.every((outcome) => outcome.eliminates)
  ) {
    // Settled whatever happens: the NHL marks it.
    return null;
  }
  if (outcomes.some((outcome) => outcome.clinches)) {
    return findClinchConditions(
      team,
      listConditionRivals(team, rivals, tonightGames),
      outcomes,
    );
  }
  if (outcomes.some((outcome) => outcome.eliminates)) {
    return findEliminationCondition(team, tonightGames, outcomes);
  }
  return null;
}

/** Whether the NHL marks the team as having clinched a playoff spot or more. */
function hasOfficiallyClinched(team: ClinchRaceTeam): boolean {
  const indicator = team.clinchingIndicator.trim().toLowerCase();
  return indicator !== '' && indicator !== ELIMINATED_INDICATOR;
}

/** Regular-season games each team has not finished, by tri-code. */
function countGamesLeft(games: ClinchRaceGame[]): Map<string, number> {
  const gamesLeft = new Map<string, number>();
  for (const game of games) {
    if (!game.isRegularSeason || isCompletedGameState(game.gameState)) continue;
    for (const triCode of [game.homeTeam, game.awayTeam]) {
      gamesLeft.set(triCode, (gamesLeft.get(triCode) ?? 0) + 1);
    }
  }
  return gamesLeft;
}

/** Unfinished regular-season games starting on `now`'s local day, live ones included. */
function listTonightGames(
  games: ClinchRaceGame[],
  now: Date,
): ClinchRaceGame[] {
  return games.filter(
    (game) =>
      game.isRegularSeason &&
      !isCompletedGameState(game.gameState) &&
      isSameLocalDay(new Date(game.startTime), now),
  );
}

function isSameLocalDay(first: Date, second: Date): boolean {
  return (
    first.getFullYear() === second.getFullYear() &&
    first.getMonth() === second.getMonth() &&
    first.getDate() === second.getDate()
  );
}

/**
 * Whether teams finishing at or above the team take every spot it could
 * get: its division's top three and both wild cards.
 */
function takeEveryPlayoffSpot(
  team: ClinchRaceTeam,
  teamsAbove: ClinchRaceTeam[],
): boolean {
  const sameDivision = teamsAbove.filter(
    (row) => row.divisionName === team.divisionName,
  ).length;
  const otherDivision = teamsAbove.length - sameDivision;
  if (sameDivision < DIVISION_SPOTS) return false;
  const wildCardsTaken =
    sameDivision - DIVISION_SPOTS + Math.max(0, otherDivision - DIVISION_SPOTS);
  return wildCardsTaken >= WILD_CARD_SPOTS;
}

/** Whether the rivals that can still reach the team's points cannot keep it out. */
function provesClinch(
  team: ClinchRaceTeam,
  rivals: ClinchRaceTeam[],
  boundsOf: BoundsOf,
): boolean {
  const teamPoints = boundsOf(team).points;
  const catchers = rivals.filter(
    (row) => boundsOf(row).maxPoints >= teamPoints,
  );
  return !takeEveryPlayoffSpot(team, catchers);
}

/** Whether the rivals already past the team's best total keep it out. */
function provesElimination(
  team: ClinchRaceTeam,
  rivals: ClinchRaceTeam[],
  boundsOf: BoundsOf,
): boolean {
  const teamMaxPoints = boundsOf(team).maxPoints;
  const passed = rivals.filter((row) => boundsOf(row).points > teamMaxPoints);
  return takeEveryPlayoffSpot(team, passed);
}

/** Every combination of tonight's results, with what each proves. */
function evaluateTonightOutcomes(
  team: ClinchRaceTeam,
  rivals: ClinchRaceTeam[],
  tonightGames: ClinchRaceGame[],
  gamesLeftFor: (row: ClinchRaceTeam) => number,
): TonightOutcome[] {
  const tonightGameCounts = new Map<string, number>();
  for (const game of tonightGames) {
    for (const triCode of [game.homeTeam, game.awayTeam]) {
      tonightGameCounts.set(triCode, (tonightGameCounts.get(triCode) ?? 0) + 1);
    }
  }
  return listPointsTonight(tonightGames).map((pointsTonight) => {
    const boundsAfterTonight: BoundsOf = (row) => {
      const points = row.points + (pointsTonight.get(row.triCode) ?? 0);
      const gamesAfterTonight =
        gamesLeftFor(row) - (tonightGameCounts.get(row.triCode) ?? 0);
      return { points, maxPoints: points + POINTS_PER_WIN * gamesAfterTonight };
    };
    return {
      pointsTonight,
      clinches: provesClinch(team, rivals, boundsAfterTonight),
      eliminates: provesElimination(team, rivals, boundsAfterTonight),
    };
  });
}

/** The points each team earns tonight, for every combination of results. */
function listPointsTonight(
  tonightGames: ClinchRaceGame[],
): Map<string, number>[] {
  return tonightGames.reduce<Map<string, number>[]>(
    (combinations, game) =>
      combinations.flatMap((pointsSoFar) =>
        GAME_OUTCOMES.map(([homePoints, awayPoints]) =>
          new Map(pointsSoFar)
            .set(
              game.homeTeam,
              (pointsSoFar.get(game.homeTeam) ?? 0) + homePoints,
            )
            .set(
              game.awayTeam,
              (pointsSoFar.get(game.awayTeam) ?? 0) + awayPoints,
            ),
        ),
      ),
    [new Map()],
  );
}

/**
 * Rivals whose result a condition may name: those playing tonight, but not
 * against the team (their result is the team's own), most points first.
 */
function listConditionRivals(
  team: ClinchRaceTeam,
  rivals: ClinchRaceTeam[],
  tonightGames: ClinchRaceGame[],
): string[] {
  const playingTonight = new Set(
    tonightGames.flatMap((game) => [game.homeTeam, game.awayTeam]),
  );
  const teamOpponents = new Set(
    tonightGames
      .filter((game) => [game.homeTeam, game.awayTeam].includes(team.triCode))
      .flatMap((game) => [game.homeTeam, game.awayTeam]),
  );
  return rivals
    .filter(
      (row) =>
        playingTonight.has(row.triCode) && !teamOpponents.has(row.triCode),
    )
    .sort(
      (first, second) =>
        second.points - first.points ||
        first.triCode.localeCompare(second.triCode),
    )
    .map((row) => row.triCode);
}

/**
 * The simplest condition that clinches: the fewest rival results, then the
 * weakest result of the team's own, then the weakest rival results. "Needs
 * help" when no condition of up to two rival results is enough.
 */
function findClinchConditions(
  team: ClinchRaceTeam,
  conditionRivals: string[],
  outcomes: TonightOutcome[],
): ClinchScenario {
  for (let rivalCount = 0; rivalCount <= MAX_RIVAL_CONDITIONS; rivalCount++) {
    const rivalConditionSets = listRivalConditionSets(
      conditionRivals,
      rivalCount,
    );
    for (const teamResult of TEAM_CLINCH_RESULTS) {
      if (rivalCount === 0 && teamResult === null) continue;
      const rivalResults = rivalConditionSets.find((rivalConditions) =>
        decidesEveryMatch(
          outcomes,
          (pointsTonight) =>
            meetsTeamResult(pointsTonight, team.triCode, teamResult) &&
            rivalConditions.every((condition) =>
              meetsLoss(pointsTonight, condition.triCode, condition.result),
            ),
          'clinches',
        ),
      );
      if (rivalResults) return { kind: 'clinch', teamResult, rivalResults };
    }
  }
  return { kind: 'clinch-with-help' };
}

/**
 * Elimination by the team's own loss (any loss, else a regulation loss), or
 * "could be eliminated" when it also takes other results or the team does
 * not play.
 */
function findEliminationCondition(
  team: ClinchRaceTeam,
  tonightGames: ClinchRaceGame[],
  outcomes: TonightOutcome[],
): ClinchScenario {
  const teamPlaysTonight = tonightGames.some((game) =>
    [game.homeTeam, game.awayTeam].includes(team.triCode),
  );
  const teamResult = teamPlaysTonight
    ? LOSS_RESULTS.find((lossResult) =>
        decidesEveryMatch(
          outcomes,
          (pointsTonight) => meetsLoss(pointsTonight, team.triCode, lossResult),
          'eliminates',
        ),
      )
    : undefined;
  return teamResult
    ? { kind: 'eliminated', teamResult }
    : { kind: 'could-be-eliminated' };
}

/** Every set of `size` rival results, weakest results first. */
function listRivalConditionSets(
  conditionRivals: string[],
  size: number,
): RivalCondition[][] {
  const countRegulationLosses = (conditions: RivalCondition[]) =>
    conditions.filter((condition) => condition.result === 'regulation loss')
      .length;
  return chooseTeams(conditionRivals, size)
    .flatMap((triCodes) =>
      triCodes.reduce<RivalCondition[][]>(
        (conditionSets, triCode) =>
          conditionSets.flatMap((conditions) =>
            LOSS_RESULTS.map((result) => [...conditions, { triCode, result }]),
          ),
        [[]],
      ),
    )
    .sort(
      (first, second) =>
        countRegulationLosses(first) - countRegulationLosses(second),
    );
}

/** Every way to pick `size` tri-codes, in list order. */
function chooseTeams(triCodes: string[], size: number): string[][] {
  if (size === 0) return [[]];
  return triCodes.flatMap((triCode, index) =>
    chooseTeams(triCodes.slice(index + 1), size - 1).map((rest) => [
      triCode,
      ...rest,
    ]),
  );
}

/** Whether some outcome meets the condition and every one that does proves it. */
function decidesEveryMatch(
  outcomes: TonightOutcome[],
  meetsCondition: (pointsTonight: Map<string, number>) => boolean,
  decision: 'clinches' | 'eliminates',
): boolean {
  const matching = outcomes.filter((outcome) =>
    meetsCondition(outcome.pointsTonight),
  );
  return matching.length > 0 && matching.every((outcome) => outcome[decision]);
}

function meetsTeamResult(
  pointsTonight: Map<string, number>,
  triCode: string,
  teamResult: TeamClinchResult | null,
): boolean {
  return (
    teamResult === null ||
    (pointsTonight.get(triCode) ?? 0) >= MIN_POINTS_FOR_RESULT[teamResult]
  );
}

function meetsLoss(
  pointsTonight: Map<string, number>,
  triCode: string,
  lossResult: LossResult,
): boolean {
  return (pointsTonight.get(triCode) ?? 0) <= MAX_POINTS_FOR_LOSS[lossResult];
}
