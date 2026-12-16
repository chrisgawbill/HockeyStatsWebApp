import type { FavoriteTeam } from '@/features/after-action-reports/types/afterActionReport';
import type {
  PlayoffOdds,
  TeamPlayoffOdds,
} from '@/features/my-hockey/api/playoffOddsApi';
import { sortByFanTier } from '@/lib/favoriteCategory';
import type { League } from '@/lib/league';
import type {
  LeagueCardConfig,
  LeagueCardSections,
} from '@/lib/leagueCardConfig';
import {
  describeSeriesScore,
  hasStartedPlayoffs,
  type PlayoffSeriesScore,
  type SeriesGame,
} from '@/lib/playoffSeries';
import { getTeamCardMode, type TeamCardMode } from '@/lib/teamCardMode';
import { hasPlayoffGames, type SeasonScheduleGame } from '@/lib/teamOffSeason';
import { getClinchStatus } from '@/features/standings/utils/clinchStatus';
import {
  formatOddsPercent,
  type SettledOutcome,
} from '@/features/my-hockey/utils/playoffOutlook';
import {
  buildClinchScenario,
  type ClinchRaceTeam,
  type ClinchScenario,
} from '@/lib/clinchScenario';

function compareSince(first: FavoriteTeam, second: FavoriteTeam): number {
  return Date.parse(first.since) - Date.parse(second.since);
}

/** The favorite with the earliest `since`, or null for none. */
function findEarliestFavorite(favorites: FavoriteTeam[]): FavoriteTeam | null {
  return [...favorites].sort(compareSince)[0] ?? null;
}

/**
 * The league's favorite the card opens first: the one marked primary, else
 * the earliest Diehard, else the earliest favorite; null without a favorite
 * in that league.
 */
export function selectPrimaryTeam(
  favorites: FavoriteTeam[],
  league: League,
): FavoriteTeam | null {
  const leagueFavorites = favorites.filter((team) => team.league === league);
  return (
    leagueFavorites.find((team) => team.isPrimary) ??
    findEarliestFavorite(
      leagueFavorites.filter((team) => team.tier === 'diehard'),
    ) ??
    findEarliestFavorite(leagueFavorites)
  );
}

/**
 * The league's favorites in accordion order, at most the config's team
 * limit: the primary first when the league has one, then the rest by tier,
 * the earliest favorite first within a tier.
 */
export function selectCardTeams(
  favorites: FavoriteTeam[],
  { league, hasPrimary, teamLimit }: LeagueCardConfig,
): FavoriteTeam[] {
  const primaryTeam = hasPrimary ? selectPrimaryTeam(favorites, league) : null;
  const otherTeams = favorites.filter(
    (team) => team.league === league && team !== primaryTeam,
  );
  const orderedTeams = sortByFanTier([...otherTeams].sort(compareSince));
  return (primaryTeam ? [primaryTeam, ...orderedTeams] : orderedTeams).slice(
    0,
    teamLimit,
  );
}

export interface CardModeFacts {
  /** Simulated playoff odds, 0-100; null when there are none. */
  playoffOdds: number | null;
  isEliminated: boolean;
  /** The team's schedule. */
  games: (SeasonScheduleGame & SeriesGame)[];
}

/**
 * The card's mode as the league's sections allow it: without playoff odds
 * there is no playoff or tanking mode from odds, and without series mode
 * the playoffs never switch the card to it.
 */
export function findCardMode(
  sections: LeagueCardSections,
  { playoffOdds, isEliminated, games }: CardModeFacts,
): TeamCardMode {
  return getTeamCardMode({
    playoffOdds: sections.playoffOdds ? playoffOdds : null,
    isEliminated,
    hasPlayoffGames: hasPlayoffGames(games),
    hasStartedPlayoffs: sections.playoffSeries && hasStartedPlayoffs(games),
  });
}

/** The indicator the NHL standings give a team eliminated from the playoffs. */
export const ELIMINATED_INDICATOR = 'e';

/**
 * Whether the standings have decided the team's playoff spot: clinched (any
 * NHL clinch mark) or eliminated; null while it is still open or unknown.
 */
export function findSettledPlayoffSpot(
  standingsRow: { clinchingIndicator: string; wildCardRank: number } | null,
): SettledOutcome | null {
  if (!standingsRow) return null;
  if (getClinchStatus(standingsRow)) return 'certain';
  if (standingsRow.clinchingIndicator === ELIMINATED_INDICATOR) {
    return 'impossible';
  }
  return null;
}

/** The team's entry in the latest run; null before the first run or when missing. */
export function findTeamOddsEntry(
  playoffOdds: PlayoffOdds | null,
  triCode: string,
): TeamPlayoffOdds | null {
  if (!playoffOdds?.simulatedAt) return null;
  return playoffOdds.teams.find((team) => team.triCode === triCode) ?? null;
}

/** A team's simulated playoff odds; null before the first run or when the team is missing. */
export function findTeamPlayoffOdds(
  playoffOdds: PlayoffOdds | null,
  triCode: string,
): number | null {
  return findTeamOddsEntry(playoffOdds, triCode)?.playoffOdds ?? null;
}

/**
 * The team's standings row, or null. Standings rows are keyed by tri-code
 * (`StandingsTeam.id`), as the team page reads them, not by the numeric NHL
 * team id.
 */
export function findStandingsRow<Row extends { id: string }>(
  standingsRows: Row[],
  triCode: string,
): Row | null {
  return standingsRows.find((row) => row.id === triCode) ?? null;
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
  triCode: string,
): LotterySpot | null {
  const index = lotteryTeams.findIndex((team) => team.id === triCode);
  if (index === -1) return null;
  return {
    spot: index + 1,
    firstPickOdds: lotteryTeams[index].draftLotteryOdds,
  };
}

/** A conference standings row as the clinch scenario needs it; `id` is the team's tri-code. */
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

/** A standings row as a clinch race team. */
function toClinchRaceTeam(row: ConferenceStandingsRow): ClinchRaceTeam {
  return {
    triCode: row.id,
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
    conferenceTeams: conferenceRows.map(toClinchRaceTeam),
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

export interface StripStatFacts {
  mode: TeamCardMode;
  /** Simulated playoff odds, 0-100; null when there are none. */
  playoffOdds: number | null;
  /** Set when the standings have decided the team's playoff spot. */
  oddsSettled: SettledOutcome | null;
  lotterySpot: LotterySpot | null;
  /** The team's latest playoff series; null before the playoffs. */
  series: PlayoffSeriesScore | null;
}

/**
 * The one stat on a collapsed team's strip: the series score once the team
 * is in the playoffs, else its playoff odds in playoff mode or its lottery
 * spot in tanking mode; null when there is none to show.
 */
export function describeStripStat({
  mode,
  playoffOdds,
  oddsSettled,
  lotterySpot,
  series,
}: StripStatFacts): string | null {
  if (series) return describeSeriesScore(series);
  if (mode === 'playoff' && playoffOdds !== null) {
    return `${formatOddsPercent(playoffOdds, oddsSettled)} playoff odds`;
  }
  if (mode === 'tanking' && lotterySpot) {
    return `Lottery spot No. ${lotterySpot.spot}`;
  }
  return null;
}
