import { Link } from 'react-router-dom';
import TeamLogo from '@/components/TeamLogo';
import { getGamePath, getMatchupPath } from '@/domain/gamePath';
import type { League } from '@/config/league';
import { isInProgressGameState } from '@/domain/gameStatus';
import { getPlayoffGameNumber } from '@/domain/nhlGameId';
import {
  formatGameDay,
  formatStartTime,
  getVenueWord,
} from '@/features/my-hockey/utils/feedFormat';
import {
  describeSeriesGame,
  describeSeriesRound,
  describeSeriesStatus,
  type PlayoffSeriesCard,
} from '@/features/my-hockey/utils/playoffSeriesCard';
import styles from '@/features/my-hockey/components/PlayoffSeriesBody.module.css';

export interface PlayoffSeriesBodyProps {
  triCode: string;
  /** The card's league, named in the next game's link. */
  league: League;
  series: PlayoffSeriesCard;
  now: Date;
}

/** "Next: Game 4 · Thu, Apr 23 · 7:00 PM · at NYR", or "Now: Game 4 · Live". */
function SeriesNextGame({
  triCode,
  league,
  series,
  now,
}: PlayoffSeriesBodyProps) {
  const { nextGame, opponent, outcome } = series;
  if (!nextGame) {
    return outcome === 'won' ? (
      <p className={styles.seriesNext}>Next round to be set</p>
    ) : null;
  }
  const gameNumber = getPlayoffGameNumber(nextGame.gameId);
  const venue = `${getVenueWord(nextGame, triCode)} ${opponent}`;
  const when = isInProgressGameState(nextGame.gameState)
    ? ['Now', 'Live']
    : [
        'Next',
        `${formatGameDay(nextGame.startTime, now)} · ${formatStartTime(nextGame.startTime)}`,
      ];
  return (
    <Link to={getGamePath(nextGame, now, league)} className={styles.seriesNext}>
      <span className={styles.seriesNextLabel}>{when[0]}:</span> Game{' '}
      {gameNumber} · {when[1]} · {venue}
    </Link>
  );
}

/**
 * Series mode's body on the favorite team card (TEAMCARD-13): the round and
 * game, both teams with their series wins around the score in words (linking
 * to the pair's matchup page), a seven-game bar by each game's winner, and
 * the series' next game.
 */
export default function PlayoffSeriesBody({
  triCode,
  league,
  series,
  now,
}: PlayoffSeriesBodyProps) {
  const { opponent, teamWins, opponentWins, gameWinners } = series;
  return (
    <section className={styles.series} aria-label="Playoff series">
      <p className={styles.seriesRound}>{describeSeriesRound(series)}</p>
      <div className={styles.seriesScore}>
        <span className={styles.seriesSide}>
          <TeamLogo triCode={triCode} className={styles.seriesLogo} />
          <span
            className={styles.seriesWins}
            data-testid="team-color-series-wins"
            aria-hidden="true"
          >
            {teamWins}
          </span>
        </span>
        <Link
          to={getMatchupPath(triCode, opponent)}
          className={styles.seriesStatus}
        >
          {describeSeriesStatus(triCode, series)}
        </Link>
        <span className={styles.seriesSide}>
          <span className={styles.seriesWins} aria-hidden="true">
            {opponentWins}
          </span>
          <TeamLogo triCode={opponent} className={styles.seriesLogo} />
        </span>
      </div>
      <ol
        className={styles.seriesGames}
        aria-label="Games in the series"
        data-testid="team-color-series-games"
      >
        {gameWinners.map((winner, index) => (
          <li
            key={index}
            className={styles.seriesGame}
            data-winner={winner ?? 'none'}
            aria-label={describeSeriesGame(
              index + 1,
              winner,
              triCode,
              opponent,
            )}
          />
        ))}
      </ol>
      <SeriesNextGame
        triCode={triCode}
        league={league}
        series={series}
        now={now}
      />
    </section>
  );
}
