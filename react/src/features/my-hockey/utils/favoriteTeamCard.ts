import type { FavoriteTeam } from '@/features/after-action-reports/types/afterActionReport';
import type { PlayoffOdds } from '@/features/my-hockey/api/playoffOddsApi';
import {
  buildClinchScenario,
  type ClinchRaceTeam,
  type ClinchScenario,
} from '@/lib/clinchScenario';
import { localTeamList } from '@/lib/teamListData';

function compareSince(first: FavoriteTeam, second: FavoriteTeam): number {
  return Date.parse(first.since) - Date.parse(second.since);
}

/** The favorite with the earliest `since`, or null for none. */
function findEarliestFavorite(favorites: FavoriteTeam[]): FavoriteTeam | null {
  return [...favorites].sort(compareSince)[0] ?? null;
}

/**
 * The NHL favorite the home team card follows: the one marked primary, else
 * the earliest Diehard, else the earliest favorite; null without NHL
 * favorites.
 */
export function selectPrimaryTeam(
  favorites: FavoriteTeam[],
): FavoriteTeam | null {
  const nhlFavorites = favorites.filter((team) => team.league === 'nhl');
  return (
    nhlFavorites.find((team) => team.isPrimary) ??
    findEarliestFavorite(
      nhlFavorites.filter((team) => team.tier === 'diehard'),
    ) ??
    findEarliestFavorite(nhlFavorites)
  );
}

/** A team's simulated playoff odds; null before the first run or when the team is missing. */
export function findTeamPlayoffOdds(
  playoffOdds: PlayoffOdds | null,
  triCode: string,
): number | null {
  if (!playoffOdds?.simulatedAt) return null;
  return (
    playoffOdds.teams.find((team) => team.triCode === triCode)?.playoffOdds ??
    null
  );
}

/** A team's place in the draft lottery and its odds at the first pick. */
export interface LotterySpot {
  /** 1-based position on the lottery board, worst team first. */
  spot: number;
  /** Odds at the first overall pick, percent. */
  firstPickOdds: number;
}

/**
 * The team's lottery spot from the lottery list (worst team first, as the
 * home lottery board orders it); null when the team is not in it.
 */
export function findLotterySpot(
  lotteryTeams: { id: string; draftLotteryOdds: number }[],
  teamId: string,
): LotterySpot | null {
  const index = lotteryTeams.findIndex((team) => team.id === teamId);
  if (index === -1) return null;
  return {
    spot: index + 1,
    firstPickOdds: lotteryTeams[index].draftLotteryOdds,
  };
}

/** A conference standings row as the clinch scenario needs it; `id` is the NHL team id. */
export interface ConferenceStandingsRow {
  id: string;
  divisionName: string;
  points: number;
  clinchingIndicator: string;
}

/** A league schedule game as the clinch scenario needs it; teams are tri-codes. */
export interface LeagueScheduleGame {
  homeTeam: string;
  awayTeam: string;
  /** ISO start time. */
  gameTime: string;
  gameState: string;
  isPlayoff: boolean;
  isPreseason: boolean;
}

export interface ClinchScenarioSources {
  triCode: string;
  conferenceRows: ConferenceStandingsRow[];
  leagueGames: LeagueScheduleGame[];
  now: Date;
}

/** The standings row keyed by tri-code (standings rows carry the NHL team id); null for an unlisted team. */
function toClinchRaceTeam(row: ConferenceStandingsRow): ClinchRaceTeam | null {
  const listedTeam = localTeamList.find((team) => String(team.id) === row.id);
  if (!listedTeam) return null;
  return {
    triCode: listedTeam.triCode,
    divisionName: row.divisionName,
    points: row.points,
    clinchingIndicator: row.clinchingIndicator,
  };
}

/** What tonight's games can do for the team, from its conference standings and the league schedule. */
export function findClinchScenario({
  triCode,
  conferenceRows,
  leagueGames,
  now,
}: ClinchScenarioSources): ClinchScenario | null {
  return buildClinchScenario({
    triCode,
    conferenceTeams: conferenceRows.flatMap(
      (row) => toClinchRaceTeam(row) ?? [],
    ),
    games: leagueGames.map((game) => ({
      homeTeam: game.homeTeam,
      awayTeam: game.awayTeam,
      startTime: game.gameTime,
      gameState: game.gameState,
      isRegularSeason: !game.isPlayoff && !game.isPreseason,
    })),
    now,
  });
}
