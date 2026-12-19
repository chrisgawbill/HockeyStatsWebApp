import { Link } from 'react-router-dom';
import { getGamePagePath } from '@/domain/gamePath';
import { isInProgressGameState } from '@/domain/gameStatus';
import type { League } from '@/config/league';
import type { FeedPlayerItem } from '@/features/my-hockey/types/myHockey';
import {
  formatLatestGameLine,
  formatSeasonLine,
} from '@/features/my-hockey/utils/feedFormat';
import styles from '@/features/my-hockey/components/MyHockey.module.css';

export interface FeedPlayerLinesProps {
  item: FeedPlayerItem;
  /** The player's league, named in the game link. */
  league: League;
}

/**
 * A favorite player's feed lines for their card: the season line and the
 * latest game (linking to it).
 */
export default function FeedPlayerLines({
  item,
  league,
}: FeedPlayerLinesProps) {
  const { player, seasonTotals, latestGame } = item;
  return (
    <>
      {seasonTotals && <span>{formatSeasonLine(seasonTotals)}</span>}
      {latestGame && player.teamTriCode && (
        <Link
          to={getGamePagePath(latestGame.game.gameId, league)}
          className={styles.latestGame}
        >
          {formatLatestGameLine(
            latestGame.game,
            latestGame.line,
            player.teamTriCode,
            isInProgressGameState(latestGame.game.gameState),
          )}
        </Link>
      )}
    </>
  );
}
