import PlayerStatsDialog from '@/components/PlayerStatsDialog';
import { usePlayerSeasonStats } from '@/features/teams/hooks/usePlayerSeasonStats';
import { useSeason } from '@/hooks/SeasonContext';
import {
  getContrastTextColor,
  getTeamPrimaryColor,
  toDarkModeAccentColor,
} from '@/domain/teamColor';
import { formatTeamAndPosition, getInitials } from '@/domain/playerCardFormat';
import { useTheme } from '@/hooks/ThemeContext';
import type { StatsDialogPlayer } from '@/domain/favoritePlayer';

export interface PlayerSeasonStatsDialogProps {
  player: StatsDialogPlayer;
  onClose: () => void;
}

/**
 * Shows a player's stats for the selected season (favorites, game stars and
 * box score rows), tinted with their team's color, using the same dialog as
 * the team page roster.
 */
export default function PlayerSeasonStatsDialog({
  player,
  onClose,
}: PlayerSeasonStatsDialogProps) {
  const { season } = useSeason();
  const { theme } = useTheme();
  const statsLoad = usePlayerSeasonStats(player, season);
  const primaryColor = getTeamPrimaryColor(
    player.teamTriCode ?? undefined,
    player.league,
  );
  const teamColor =
    theme === 'dark' ? toDarkModeAccentColor(primaryColor) : primaryColor;
  const statusMessage = {
    loading: 'Loading stats…',
    failed: "Couldn't load stats. Try again in a moment.",
    loaded: undefined,
  }[statsLoad.status];

  return (
    <PlayerStatsDialog
      playerId={player.playerId}
      playerName={player.name}
      headshot={player.headshot}
      detail={formatTeamAndPosition(player)}
      headshotFallback={getInitials(player.name)}
      statCells={statsLoad.status === 'loaded' ? statsLoad.statCells : null}
      statusMessage={statusMessage}
      teamColor={teamColor}
      teamInk={getContrastTextColor(teamColor)}
      onClose={onClose}
    />
  );
}
