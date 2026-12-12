import type { ClinchScenario } from '@/lib/clinchScenario';
import ClinchScenarioStrip from '@/features/my-hockey/components/ClinchScenarioStrip';
import TeamInjuries from '@/features/my-hockey/components/TeamInjuries';
import styles from '@/features/my-hockey/components/FavoriteTeamCard.module.css';

export interface PlayoffModeBodyProps {
  triCode: string;
  /** Null when tonight's games cannot change anything (no strip). */
  clinchScenario: ClinchScenario | null;
}

/**
 * Playoff mode's body on the favorite team card: the clinch-scenario strip
 * (when tonight can change anything), then "who's back". Later sections
 * (odds, seed, opponent) join it here.
 */
export default function PlayoffModeBody({
  triCode,
  clinchScenario,
}: PlayoffModeBodyProps) {
  return (
    <div className={styles.modeBody}>
      {clinchScenario && <ClinchScenarioStrip scenario={clinchScenario} />}
      <TeamInjuries triCode={triCode} />
    </div>
  );
}
