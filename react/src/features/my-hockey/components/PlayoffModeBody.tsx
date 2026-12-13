import type { ClinchScenario } from '@/lib/clinchScenario';
import type { ClinchStatus } from '@/features/standings/utils/clinchStatus';
import type { FeedGame } from '@/features/my-hockey/types/myHockey';
import ClinchScenarioStrip from '@/features/my-hockey/components/ClinchScenarioStrip';
import ClinchedLook from '@/features/my-hockey/components/ClinchedLook';
import styles from '@/features/my-hockey/components/FavoriteTeamCard.module.css';

export interface PlayoffModeBodyProps {
  triCode: string;
  /** Null when tonight's games cannot change anything (no strip). */
  clinchScenario: ClinchScenario | null;
  /** What the NHL marks the team as having clinched; null before a clinch. */
  clinchStatus: ClinchStatus | null;
  /** The team's first-round Game 1; null while the schedule has none. */
  gameOne: FeedGame | null;
}

/**
 * Playoff mode's body on the favorite team card: the clinch-scenario strip,
 * or once the team has clinched, the Clinched badge and Game 1 countdown in
 * its place (the badge already says "Clinched").
 */
export default function PlayoffModeBody({
  triCode,
  clinchScenario,
  clinchStatus,
  gameOne,
}: PlayoffModeBodyProps) {
  if (clinchStatus) {
    return (
      <div className={styles.modeBody}>
        <ClinchedLook
          triCode={triCode}
          clinchStatus={clinchStatus}
          gameOne={gameOne}
        />
      </div>
    );
  }
  if (!clinchScenario) return null;
  return (
    <div className={styles.modeBody}>
      <ClinchScenarioStrip scenario={clinchScenario} />
    </div>
  );
}
