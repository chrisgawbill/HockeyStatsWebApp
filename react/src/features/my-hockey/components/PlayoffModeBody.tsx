import type { ClinchScenario } from '@/domain/clinchScenario';
import type { ClinchStatus } from '@/features/standings/utils/clinchStatus';
import type { FeedGame } from '@/features/my-hockey/types/myHockey';
import ClinchScenarioStrip from '@/features/my-hockey/components/ClinchScenarioStrip';
import ClinchedLook from '@/features/my-hockey/components/ClinchedLook';
import PlayoffOutlook, {
  type PlayoffOutlookProps,
} from '@/features/my-hockey/components/PlayoffOutlook';
import styles from '@/features/my-hockey/components/FavoriteTeamCard.module.css';

export interface PlayoffModeBodyProps {
  triCode: string;
  /** Null when tonight's games cannot change anything (no strip). */
  clinchScenario: ClinchScenario | null;
  /** What the NHL marks the team as having clinched; null before a clinch. */
  clinchStatus: ClinchStatus | null;
  /** The team's first-round Game 1; null while the schedule has none. */
  gameOne: FeedGame | null;
  /** The nightly run's odds for the team; null when the team has none. */
  outlook: PlayoffOutlookProps | null;
}

/** Tonight's strip, or once clinched the badge and Game 1 countdown. */
function PlayoffHeadline({
  triCode,
  clinchScenario,
  clinchStatus,
  gameOne,
}: Omit<PlayoffModeBodyProps, 'outlook'>) {
  if (clinchStatus) {
    return (
      <ClinchedLook
        triCode={triCode}
        clinchStatus={clinchStatus}
        gameOne={gameOne}
      />
    );
  }
  return clinchScenario ? (
    <ClinchScenarioStrip scenario={clinchScenario} />
  ) : null;
}

/**
 * Playoff mode's body on the favorite team card: the clinch-scenario strip,
 * or once the team has clinched, the Clinched badge and Game 1 countdown in
 * its place (the badge already says "Clinched"), then the simulated odds.
 */
export default function PlayoffModeBody({
  outlook,
  ...headline
}: PlayoffModeBodyProps) {
  if (!headline.clinchStatus && !headline.clinchScenario && !outlook) {
    return null;
  }
  return (
    <div className={styles.modeBody}>
      <PlayoffHeadline {...headline} />
      {outlook && <PlayoffOutlook {...outlook} />}
    </div>
  );
}
