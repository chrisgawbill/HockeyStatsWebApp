import CardSection from '@/features/my-hockey/components/CardSection';
import UpNextRow from '@/features/my-hockey/components/UpNextRow';
import type { FeedGame, FeedTeam } from '@/features/my-hockey/types/myHockey';
import type { League } from '@/config/league';
import feedStyles from '@/features/my-hockey/components/MyHockey.module.css';
import styles from '@/features/my-hockey/components/FavoriteTeamNextGame.module.css';

export interface FavoriteTeamNextGameProps {
  team: FeedTeam;
  /** The card's league, named in the game link. */
  league: League;
  /** The team's live or next game; null when none is scheduled. */
  game: FeedGame | null;
  now: Date;
}

/** The card's next game as an Up next row, or "No games scheduled". */
export default function FavoriteTeamNextGame({
  team,
  league,
  game,
  now,
}: FavoriteTeamNextGameProps) {
  return (
    <CardSection title="Next game">
      {game ? (
        <ul className={`${feedStyles.list} ${styles.nextGameList}`}>
          <UpNextRow
            item={{ game, team }}
            league={league}
            now={now}
            showCategory={false}
          />
        </ul>
      ) : (
        <p className={styles.noGames}>No games scheduled</p>
      )}
    </CardSection>
  );
}
