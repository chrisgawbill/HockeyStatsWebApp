import type { ClinchScenario } from '@/domain/clinchScenario';
import { describeClinchScenario } from '@/domain/clinchScenarioText';
import styles from '@/features/my-hockey/components/ClinchScenarioStrip.module.css';

export interface ClinchScenarioStripProps {
  scenario: ClinchScenario;
}

/** One line on what tonight's games can do for the team's playoff spot. */
export default function ClinchScenarioStrip({
  scenario,
}: ClinchScenarioStripProps) {
  return (
    <p className={styles.clinchStrip}>
      <span
        className={styles.clinchMarker}
        data-testid="team-color-clinch-marker"
        aria-hidden="true"
      />
      <span className={styles.clinchText}>
        {describeClinchScenario(scenario)}
      </span>
    </p>
  );
}
