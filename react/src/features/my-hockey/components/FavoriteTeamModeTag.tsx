import { getOddsLabel, type TeamCardMode } from '@/lib/teamCardMode';
import {
  formatOddsPercent,
  type SettledOutcome,
} from '@/features/my-hockey/utils/playoffOutlook';
import styles from '@/features/my-hockey/components/FavoriteTeamCard.module.css';

/** The mode chip's words, shared with the second team's strip. */
export const MODE_NAMES: Record<Exclude<TeamCardMode, null>, string> = {
  playoff: 'Playoff race',
  tanking: 'Lottery',
};

export interface FavoriteTeamModeTagProps {
  mode: Exclude<TeamCardMode, null>;
  /** Simulated playoff odds, 0-100; null leaves out the caption. */
  playoffOdds: number | null;
  /** Set when the standings have decided the team's playoff spot. */
  oddsSettled: SettledOutcome | null;
  /** Games the team has played this season. */
  gamesPlayed: number;
}

/**
 * The card's mode chip ("Playoff race" or "Lottery") in the team's secondary
 * color, and the odds it follows, e.g. "26% playoff odds · Projections".
 */
export default function FavoriteTeamModeTag({
  mode,
  playoffOdds,
  oddsSettled,
  gamesPlayed,
}: FavoriteTeamModeTagProps) {
  return (
    <div className={styles.modeTag}>
      <span className={styles.modeChip} data-testid="team-color-chip">
        {MODE_NAMES[mode]}
      </span>
      {playoffOdds !== null && (
        <span className={styles.oddsCaption}>
          {formatOddsPercent(playoffOdds, oddsSettled)} playoff odds ·{' '}
          {getOddsLabel(gamesPlayed)}
        </span>
      )}
    </div>
  );
}
