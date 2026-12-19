import type { TeamCardMode } from '@/domain/teamCardMode';
import {
  formatOddsPercent,
  type SettledOutcome,
} from '@/features/my-hockey/utils/playoffOutlook';
import cardStyles from '@/features/my-hockey/components/FavoriteTeamCard.module.css';
import styles from '@/features/my-hockey/components/FavoriteTeamModeTag.module.css';

/** The mode chip's words, shared with the second team's strip. */
export const MODE_NAMES: Record<Exclude<TeamCardMode, null>, string> = {
  series: 'Playoffs',
  playoff: 'Playoff race',
  tanking: 'Lottery',
};

export interface FavoriteTeamModeTagProps {
  mode: Exclude<TeamCardMode, null>;
  /** Simulated playoff odds, 0-100; null leaves out the caption. */
  playoffOdds: number | null;
  /** Set when the standings have decided the team's playoff spot. */
  oddsSettled: SettledOutcome | null;
}

/**
 * The card's mode chip ("Playoffs", "Playoff race" or "Lottery") in the team's secondary
 * color, and the odds it follows, e.g. "12% playoff odds" (no Projections or
 * Estimates label: Product Owner, 2026-12-14).
 */
export default function FavoriteTeamModeTag({
  mode,
  playoffOdds,
  oddsSettled,
}: FavoriteTeamModeTagProps) {
  return (
    <div className={styles.modeTag}>
      <span className={cardStyles.modeChip} data-testid="team-color-chip">
        {MODE_NAMES[mode]}
      </span>
      {playoffOdds !== null && (
        <span className={styles.oddsCaption}>
          {formatOddsPercent(playoffOdds, oddsSettled)} playoff odds
        </span>
      )}
    </div>
  );
}
