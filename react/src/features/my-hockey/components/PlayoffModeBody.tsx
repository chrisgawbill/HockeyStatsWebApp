import type { ClinchScenario } from '@/lib/clinchScenario';
import ClinchScenarioStrip from '@/features/my-hockey/components/ClinchScenarioStrip';
import styles from '@/features/my-hockey/components/FavoriteTeamCard.module.css';

export interface PlayoffModeBodyProps {
  /** Null when tonight's games cannot change anything (no strip). */
  clinchScenario: ClinchScenario | null;
}

/**
 * Playoff mode's body on the favorite team card: the clinch-scenario strip.
 * Later sections (odds, seed, opponent) join it here.
 */
export default function PlayoffModeBody({
  clinchScenario,
}: PlayoffModeBodyProps) {
  if (!clinchScenario) return null;
  return (
    <div className={styles.modeBody}>
      <ClinchScenarioStrip scenario={clinchScenario} />
    </div>
  );
}
