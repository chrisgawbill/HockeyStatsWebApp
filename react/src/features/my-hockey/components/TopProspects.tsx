import { useId, useState } from 'react';
import { formatUpdatedLabel } from '@/lib/dateFormat';
import { DEFAULT_HEADSHOT_URL } from '@/lib/playerHeadshot';
import type { TeamProspect } from '@/features/my-hockey/api/prospectsApi';
import { useTeamProspects } from '@/features/my-hockey/hooks/useTeamProspects';
import {
  formatProspectDetail,
  formatProspectStatLine,
  selectCardProspects,
} from '@/features/my-hockey/utils/prospects';
import styles from '@/features/my-hockey/components/FavoriteTeamCard.module.css';

/** The prospect's photo, or the NHL's default mug when it is missing or fails. */
function ProspectHeadshot({ headshot }: { headshot: string | null }) {
  const [hasFailed, setHasFailed] = useState(false);
  return (
    <img
      className={styles.prospectHeadshot}
      src={headshot && !hasFailed ? headshot : DEFAULT_HEADSHOT_URL}
      alt=""
      loading="lazy"
      onError={() => setHasFailed(true)}
    />
  );
}

/** One prospect: photo, name, position · club · league, and the stat line. */
function ProspectRow({ prospect }: { prospect: TeamProspect }) {
  const detail = formatProspectDetail(prospect);
  const statLine = formatProspectStatLine(prospect);
  return (
    <li className={styles.prospectRow}>
      <ProspectHeadshot headshot={prospect.headshot} />
      <span className={styles.prospectText}>
        {prospect.name && (
          <span className={styles.prospectName}>{prospect.name}</span>
        )}
        {detail && <span className={styles.prospectDetail}>{detail}</span>}
        {statLine && <span className={styles.prospectStats}>{statLine}</span>}
      </span>
    </li>
  );
}

/**
 * Tanking mode's top prospects: up to five in the API's rank order, last
 * year's first-rounders always among them, with real stats. Renders nothing
 * while loading, when the list is empty or unranked, or when the fetch fails.
 */
export default function TopProspects({ triCode }: { triCode: string }) {
  const titleId = useId();
  const teamProspects = useTeamProspects(triCode);
  const cardProspects = selectCardProspects(teamProspects?.prospects ?? []);
  if (cardProspects.length === 0) return null;
  const updated = formatUpdatedLabel(teamProspects?.updatedAt ?? null);

  return (
    <section className={styles.prospects} aria-labelledby={titleId}>
      <div className={styles.prospectsHeading}>
        <h3 id={titleId} className={styles.prospectsTitle}>
          Top prospects
        </h3>
        {updated && <span className={styles.prospectsUpdated}>{updated}</span>}
      </div>
      <ol className={styles.prospectList}>
        {cardProspects.map((prospect) => (
          <ProspectRow key={prospect.playerId} prospect={prospect} />
        ))}
      </ol>
    </section>
  );
}
