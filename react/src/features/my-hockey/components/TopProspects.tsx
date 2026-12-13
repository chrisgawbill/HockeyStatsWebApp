import { useId } from 'react';
import { formatUpdatedLabel } from '@/lib/dateFormat';
import type { TeamProspect } from '@/features/my-hockey/api/prospectsApi';
import { useTeamProspects } from '@/features/my-hockey/hooks/useTeamProspects';
import {
  formatProspectDetail,
  formatProspectStatLine,
  selectCardProspects,
  selectMoreProspects,
} from '@/features/my-hockey/utils/prospects';
import CardMoreRows from '@/features/my-hockey/components/CardMoreRows';
import PlayerPhoto from '@/features/my-hockey/components/PlayerPhoto';
import styles from '@/features/my-hockey/components/FavoriteTeamCard.module.css';

/** One prospect: photo, name, position · club · league, and the stat line. */
function ProspectRow({ prospect }: { prospect: TeamProspect }) {
  const detail = formatProspectDetail(prospect);
  const statLine = formatProspectStatLine(prospect);
  return (
    <li className={styles.prospectRow}>
      <PlayerPhoto headshot={prospect.headshot} />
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
 * Tanking mode's top prospects: five in the API's rank order, last year's
 * first-rounders always among them, with real stats; "+N more" opens the
 * next best in place, up to ten in all. Renders nothing
 * while loading, when the list is empty or unranked, or when the fetch fails.
 */
export default function TopProspects({ triCode }: { triCode: string }) {
  const titleId = useId();
  const teamProspects = useTeamProspects(triCode);
  const allProspects = teamProspects?.prospects ?? [];
  const cardProspects = selectCardProspects(allProspects);
  const moreProspects = selectMoreProspects(allProspects, cardProspects);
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
      <CardMoreRows
        items={moreProspects}
        shownCount={cardProspects.length}
        moreLabel={`+${moreProspects.length} more prospects`}
        getKey={(prospect) => prospect.playerId}
        renderItem={(prospect) => <ProspectRow prospect={prospect} />}
      />
    </section>
  );
}
