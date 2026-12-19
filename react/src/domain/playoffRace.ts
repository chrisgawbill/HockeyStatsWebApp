import { isCompletedGameState } from '@/domain/gameStatus';

/**
 * A standings row as the race reads it; `id` is matched against the games'
 * `homeTeam`/`awayTeam`. The standings feature's `StandingsTeam` satisfies it.
 */
export interface PlayoffRaceStandingsRow {
  id: string;
  points: number;
  conferenceStandingsPlace: number;
}

/** A schedule game as the race reads it (the schedule feature's `ScheduledGame`). */
export interface PlayoffRaceGame {
  homeTeam: string;
  awayTeam: string;
  isPlayoff: boolean;
  isPreseason: boolean;
  gameState: string;
}

export type PlayoffRaceStatus =
  'playoff-position' | 'chasing' | 'eliminated' | 'clinched';

export interface PlayoffRaceTeam<Row extends PlayoffRaceStandingsRow> {
  team: Row;
  remainingGames: number;
  maxPossiblePoints: number;
  cutlinePoints: number | null;
  requiredPoints: number | null;
  requiredPace: number | null;
  magicNumber: number | null;
  tragicNumber: number | null;
  status: PlayoffRaceStatus;
}

export interface PlayoffRaceSummary<Row extends PlayoffRaceStandingsRow> {
  teams: PlayoffRaceTeam<Row>[];
  cutlinePoints: number | null;
  seasonOver: boolean;
}

/** Whether a game counts toward the regular season. */
function isRegularSeasonGame(game: PlayoffRaceGame): boolean {
  return !game.isPlayoff && !game.isPreseason;
}

/** Regular-season games a team still has to play. */
function remainingGamesForTeam(
  teamId: string,
  games: PlayoffRaceGame[],
): number {
  return games.filter(
    (game) =>
      isRegularSeasonGame(game) &&
      !isCompletedGameState(game.gameState) &&
      (game.homeTeam === teamId || game.awayTeam === teamId),
  ).length;
}

/**
 * Derives a deliberately simplified playoff race from already-loaded data.
 * It uses points as the only ordering rule: NHL tiebreakers, remaining-game
 * interactions, and official clinch rules are intentionally not modeled.
 */
export function derivePlayoffRace<Row extends PlayoffRaceStandingsRow>(
  standings: Row[],
  games: PlayoffRaceGame[],
): PlayoffRaceSummary<Row> {
  const ordered = [...standings].sort(
    (a, b) => a.conferenceStandingsPlace - b.conferenceStandingsPlace,
  );
  const cutoffTeam = ordered[7] ?? null;
  const cutlinePoints = cutoffTeam?.points ?? null;
  const outsideTeams = ordered.slice(8);
  const maxChaserPoints = outsideTeams.length
    ? Math.max(
        ...outsideTeams.map(
          (team) => team.points + remainingGamesForTeam(team.id, games) * 2,
        ),
      )
    : null;
  const seasonOver = ordered.every(
    (team) => remainingGamesForTeam(team.id, games) === 0,
  );

  const teams = ordered.map((team, index) => {
    const remainingGames = remainingGamesForTeam(team.id, games);
    const maxPossiblePoints = team.points + remainingGames * 2;
    const inPosition = index < 8;
    const eliminated =
      cutlinePoints !== null && maxPossiblePoints < cutlinePoints;
    const clinched =
      inPosition && maxChaserPoints !== null && team.points > maxChaserPoints;
    const requiredPoints =
      cutlinePoints === null ? null : Math.max(0, cutlinePoints - team.points);

    return {
      team,
      remainingGames,
      maxPossiblePoints,
      cutlinePoints,
      requiredPoints,
      requiredPace:
        requiredPoints === null || remainingGames === 0
          ? null
          : requiredPoints / remainingGames,
      magicNumber:
        inPosition && maxChaserPoints !== null
          ? Math.max(0, maxChaserPoints + 1 - team.points)
          : null,
      tragicNumber:
        !inPosition && cutoffTeam
          ? Math.max(0, maxPossiblePoints - cutoffTeam.points + 1)
          : null,
      status: clinched
        ? 'clinched'
        : eliminated
          ? 'eliminated'
          : inPosition
            ? 'playoff-position'
            : 'chasing',
    } satisfies PlayoffRaceTeam<Row>;
  });

  return { teams, cutlinePoints, seasonOver };
}
