import { Link } from 'react-router-dom';
import { getMatchupPreviewPath } from '@/domain/gamePath';
import { describeTimeUntil } from '@/domain/gameOneCountdown';
import { isCompletedGameState } from '@/domain/gameStatus';
import { useHasTimePassed } from '@/hooks/useHasTimePassed';
import { useMinuteClock } from '@/hooks/useMinuteClock';
import type { ClinchStatus } from '@/features/standings/utils/clinchStatus';
import {
  formatGameDay,
  formatStartTime,
  getOpponent,
  getVenueWord,
} from '@/features/my-hockey/utils/feedFormat';
import type { FeedGame } from '@/features/my-hockey/types/myHockey';
import styles from '@/features/my-hockey/components/ClinchedLook.module.css';

/** What the team has clinched, after the word "Clinched". */
const CLINCHED_LEVEL: Record<ClinchStatus, string> = {
  presidents: "Presidents' Trophy",
  conference: 'Conference',
  division: 'Division',
  wildcard: 'Wild card',
  playoffs: 'Playoff spot',
};

export interface ClinchedLookProps {
  triCode: string;
  clinchStatus: ClinchStatus;
  /** The team's first-round Game 1; null while the schedule has none. */
  gameOne: FeedGame | null;
}

/**
 * Playoff mode once the team has clinched: a Clinched badge and a countdown
 * to Game 1, the card's only Aero glass, tinted with the team color. The
 * countdown goes once Game 1 is final (the series card, TEAMCARD-13, takes
 * over from there).
 */
export default function ClinchedLook({
  triCode,
  clinchStatus,
  gameOne,
}: ClinchedLookProps) {
  return (
    <div className={styles.clinchedLook}>
      <p className={`ds-aero-glass ${styles.clinchedGlass}`}>
        <span className={styles.clinchedWord}>Clinched</span>
        <span className={styles.clinchedLevel}>
          {CLINCHED_LEVEL[clinchStatus]}
        </span>
      </p>
      {gameOne && isCompletedGameState(gameOne.gameState) ? null : gameOne ? (
        <GameOneCountdown triCode={triCode} game={gameOne} />
      ) : (
        <p className={`ds-aero-glass ${styles.clinchedGlass}`}>
          <span className={styles.countdownLabel}>Game 1 date TBD</span>
        </p>
      )}
    </div>
  );
}

interface GameOneCountdownProps {
  triCode: string;
  game: FeedGame;
}

/**
 * Days and hours to Game 1, updated each minute by a local timer (no
 * network). At the scheduled start it becomes a link to the Game 1 preview.
 */
function GameOneCountdown({ triCode, game }: GameOneCountdownProps) {
  const hasStarted = useHasTimePassed(game.startTime);
  const now = useMinuteClock(!hasStarted);
  const timeLeft = hasStarted
    ? null
    : describeTimeUntil(new Date(game.startTime).getTime(), now);
  const matchup = `Game 1 ${getVenueWord(game, triCode)} ${getOpponent(game, triCode)}`;
  if (timeLeft === null) {
    return (
      <Link
        to={getMatchupPreviewPath(game)}
        className={`ds-aero-glass ${styles.clinchedGlass} ${styles.countdownLink}`}
      >
        <span className={styles.countdownLabel}>{matchup}</span>
        <span className={styles.countdownValue}>Puck drop · Preview</span>
      </Link>
    );
  }
  return (
    <p className={`ds-aero-glass ${styles.clinchedGlass}`}>
      <span className={styles.countdownLabel}>
        {matchup} · {formatGameDay(game.startTime, new Date(now))},{' '}
        {formatStartTime(game.startTime)}
      </span>
      <span className={styles.countdownValue} role="timer">
        in {timeLeft}
      </span>
    </p>
  );
}
