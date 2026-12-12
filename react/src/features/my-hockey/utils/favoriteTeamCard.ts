import type { FavoriteTeam } from '@/features/after-action-reports/types/afterActionReport';
import type { PlayoffOdds } from '@/features/my-hockey/api/playoffOddsApi';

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
