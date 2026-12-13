import { useId } from 'react';
import SectionLoadState from '@/components/SectionLoadState';
import { WhosBackList } from '@/components/WhosBack';
import { formatUpdatedLabel } from '@/lib/dateFormat';
import { useTeamInjuries } from '@/features/my-hockey/hooks/useTeamInjuries';
import { buildWhosBackRows } from '@/features/my-hockey/utils/injuryRows';
import shared from '@/styles/shared.module.css';
import styles from '@/features/teams/components/TeamInjuriesSection.module.css';

const INJURIES_ERROR = "Couldn't load injuries.";

/**
 * The team page's "Injuries" section (TEAMCARD-09): every injured player,
 * soonest back first, in the same rows as the favorite team card, with its
 * own loading spinner and its own error and Try again.
 */
export default function TeamInjuriesSection({ triCode }: { triCode: string }) {
  const titleId = useId();
  const { load, retry } = useTeamInjuries(triCode);
  const updatedLabel =
    load.status === 'ready'
      ? formatUpdatedLabel(load.injuries.updatedAt)
      : null;

  return (
    <section className="ds-section" aria-labelledby={titleId}>
      <div className={styles.heading}>
        <h2 id={titleId} className="ds-section-title">
          Injuries
        </h2>
        {updatedLabel && <span className={styles.updated}>{updatedLabel}</span>}
      </div>
      <SectionLoadState
        loading={load.status === 'loading'}
        error={load.status === 'error' ? INJURIES_ERROR : null}
        loadingLabel="Loading injuries"
        onRetry={retry}
      >
        {load.status === 'ready' && (
          <div className={`${shared.surface} ${styles.panel}`}>
            <WhosBackList
              rows={buildWhosBackRows(load.injuries.players, new Date())}
            />
          </div>
        )}
      </SectionLoadState>
    </section>
  );
}
