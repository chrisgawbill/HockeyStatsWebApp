import { useQuery } from '@tanstack/react-query';
import type { StatCell } from '@/components/PlayerStatsDialog';
import { teamsQueries } from '@/features/teams/api/teamsQueries';
import type { TokenSlot } from '@/features/teams/utils/teamLinesHelper';
import { getTeamList } from '@/config/teamListData';
import type { StatsDialogPlayer } from '@/domain/favoritePlayer';
import { queryLoadState } from '@/lib/queryLoadState';

export type PlayerSeasonStatsLoad =
  | { status: 'loading' }
  | { status: 'failed' }
  | { status: 'loaded'; statCells: StatCell[] | null };

/** Returns the stat layout for an NHL position code: goalie or skater. */
function getStatSlot(position: string | null): TokenSlot {
  if (position === 'G') return 'G';
  return position === 'D' ? 'D' : 'F';
}

/**
 * Reads a player's season stats for the stats dialog. A player whose team is
 * not in the league's team list has no stat line, so nothing is fetched.
 * Keyed on the fields that pick the stats, not the player object, so a tier
 * change (which replaces the object) does not refetch.
 */
export function usePlayerSeasonStats(
  player: StatsDialogPlayer,
  season: string,
): PlayerSeasonStatsLoad {
  const teamId = getTeamList(player.league).find(
    (team) => team.triCode === player.teamTriCode,
  )?.id;
  const statsQuery = useQuery({
    ...teamsQueries.playerSeasonStats({
      league: player.league,
      teamId: teamId ?? 0,
      playerId: player.playerId,
      slot: getStatSlot(player.position),
      season,
    }),
    enabled: Boolean(teamId),
  });
  const { isLoading, hasLoadError } = queryLoadState(statsQuery);

  if (!teamId) return { status: 'loaded', statCells: null };
  if (hasLoadError) return { status: 'failed' };
  if (isLoading || statsQuery.data === undefined) return { status: 'loading' };
  return { status: 'loaded', statCells: statsQuery.data };
}
