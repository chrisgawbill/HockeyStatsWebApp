import { useId } from 'react';
import FavoritePlayerStar from '@/features/favorite-players/components/FavoritePlayerStar';
import { useYoungCore } from '@/features/my-hockey/hooks/useYoungCore';
import {
  buildYoungCore,
  describeYoungCoreTrend,
  formatYoungCoreValue,
  type YoungCoreRow,
  type YoungCoreTrend,
} from '@/features/my-hockey/utils/youngCore';
import CardMoreRows from '@/features/my-hockey/components/CardMoreRows';
import PlayerPhoto from '@/features/my-hockey/components/PlayerPhoto';
import styles from '@/features/my-hockey/components/FavoriteTeamCard.module.css';

const TREND_ARROW: Record<YoungCoreTrend, string> = {
  up: '▲',
  down: '▼',
  same: '–',
  first: '•',
  firstFull: '•',
};

/** One young player: photo, name, this season's number and its trend. */
function YoungCoreRowItem({ row }: { row: YoungCoreRow }) {
  return (
    <li className={styles.prospectRow}>
      <PlayerPhoto headshot={row.headshot} />
      <span className={styles.prospectText}>
        <span className={styles.prospectName}>{row.name}</span>
        <span className={styles.prospectStats}>
          {formatYoungCoreValue(row.kind, row.value)}
        </span>
        <span className={styles.youngCoreTrend} data-trend={row.trend}>
          <span aria-hidden="true">{TREND_ARROW[row.trend]}</span>{' '}
          {describeYoungCoreTrend(row)}
        </span>
      </span>
      <FavoritePlayerStar
        playerId={row.playerId}
        playerName={row.name}
        league="nhl"
        size="sm"
        className={styles.youngCoreStar}
      />
    </li>
  );
}

/**
 * Tanking mode's young core: up to four roster players 25 and under (on
 * the regular season's first day), by
 * this season's points per game (goalies by save percentage after the
 * skaters), each against last season; "+N more" opens the rest in place.
 * Renders nothing while loading, when no player qualifies (an API without
 * roster birth dates included) or when a fetch fails.
 */
export default function YoungCore({
  triCode,
  teamId,
  ageDate,
}: {
  triCode: string;
  teamId: number;
  /** The regular season's first day; null hides the section. */
  ageDate: string | null;
}) {
  const titleId = useId();
  const loaded = useYoungCore(triCode, teamId);
  if (!loaded || !ageDate) return null;
  const { rows, moreRows } = buildYoungCore({ ...loaded, ageDate });
  if (rows.length === 0) return null;

  return (
    <section className={styles.prospects} aria-labelledby={titleId}>
      <div className={styles.prospectsHeading}>
        <h3 id={titleId} className={styles.prospectsTitle}>
          Young core
        </h3>
        <span className={styles.prospectsUpdated}>vs last season</span>
      </div>
      <ol className={styles.prospectList}>
        {rows.map((row) => (
          <YoungCoreRowItem key={row.playerId} row={row} />
        ))}
      </ol>
      <CardMoreRows
        items={moreRows}
        shownCount={rows.length}
        moreLabel={`+${moreRows.length} more on the roster`}
        getKey={(row) => row.playerId}
        renderItem={(row) => <YoungCoreRowItem row={row} />}
      />
    </section>
  );
}
