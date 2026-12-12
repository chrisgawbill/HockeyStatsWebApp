import UpNextRow from '@/features/my-hockey/components/UpNextRow';
import type { FeedGame, FeedTeam } from '@/features/my-hockey/types/myHockey';
import feedStyles from '@/features/my-hockey/components/MyHockey.module.css';
import styles from '@/features/my-hockey/components/FavoriteTeamCard.module.css';

export interface FavoriteTeamNextGameProps {
  team: FeedTeam;
  /** The team's live or next game; null when none is scheduled. */
  game: FeedGame | null;
  now: Date;
}

/** The card's next game as an Up next row, or "No games scheduled". */
export default function FavoriteTeamNextGame({
  team,
  game,
  now,
}: FavoriteTeamNextGameProps) {
  return (
    <div className={styles.nextGame}>
      <h3 className={styles.nextGameTitle}>Next game</h3>
      {game ? (
        <ul className={`${feedStyles.list} ${styles.nextGameList}`}>
          <UpNextRow item={{ game, team }} now={now} showCategory={false} />
        </ul>
      ) : (
        <p className={styles.noGames}>No games scheduled</p>
      )}
    </div>
  );
}
