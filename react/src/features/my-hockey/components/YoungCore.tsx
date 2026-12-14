import { useId } from 'react';
import SlidingToggle from '@/components/SlidingToggle';
import FavoritePlayerStar from '@/features/favorite-players/components/FavoritePlayerStar';
import type { YoungCoreRecentLine } from '@/features/my-hockey/api/youngCoreRecentApi';
import { useYoungCore } from '@/features/my-hockey/hooks/useYoungCore';
import { useYoungCoreRecent } from '@/features/my-hockey/hooks/useYoungCoreRecent';
import {
  useYoungCoreView,
  type YoungCoreView,
} from '@/features/my-hockey/hooks/useYoungCoreView';
import {
  buildLastTenRows,
  buildYoungCore,
  describeLastTenTrend,
  describeYoungCoreTrend,
  formatLastTenValue,
  formatYoungCoreValue,
  type LastTenTrend,
  type YoungCoreRow,
  type YoungCoreTrend,
} from '@/features/my-hockey/utils/youngCore';
import CardMoreRows from '@/features/my-hockey/components/CardMoreRows';
import PlayerPhoto from '@/features/my-hockey/components/PlayerPhoto';
import styles from '@/features/my-hockey/components/FavoriteTeamCard.module.css';

const TREND_ARROW: Record<YoungCoreTrend | LastTenTrend, string> = {
  up: '▲',
  down: '▼',
  same: '–',
  first: '•',
  firstFull: '•',
  none: '',
};

const VIEW_OPTIONS: { label: string; value: YoungCoreView }[] = [
  { label: 'Season', value: 'season' },
  { label: 'Last 10', value: 'last10' },
];

const VIEW_CAPTIONS: Record<YoungCoreView, string> = {
  season: 'vs last season',
  last10: 'Last 10 games vs season average',
};

/** One row as the card draws it, in either view. */
interface YoungCoreRowView {
  playerId: number;
  name: string;
  headshot: string;
  valueText: string;
  trend: YoungCoreTrend | LastTenTrend;
  trendText: string;
}

/** The season view: this season against last season. */
function toSeasonRowView(row: YoungCoreRow): YoungCoreRowView {
  return {
    playerId: row.playerId,
    name: row.name,
    headshot: row.headshot,
    valueText: formatYoungCoreValue(row.kind, row.value),
    trend: row.trend,
    trendText: describeYoungCoreTrend(row),
  };
}

/** The last-10 view of the same rows: last 10 games against the season. */
function toLastTenRowViews(
  rows: YoungCoreRow[],
  recent: Map<number, YoungCoreRecentLine>,
): YoungCoreRowView[] {
  return buildLastTenRows(rows, recent).map((row) => ({
    playerId: row.playerId,
    name: row.name,
    headshot: row.headshot,
    valueText: formatLastTenValue(row),
    trend: row.trend,
    trendText: describeLastTenTrend(row),
  }));
}

/** One young player: photo, name, the view's number and its trend. */
function YoungCoreRowItem({ row }: { row: YoungCoreRowView }) {
  return (
    <li className={styles.prospectRow}>
      <PlayerPhoto headshot={row.headshot} />
      <span className={styles.prospectText}>
        <span className={styles.prospectName}>{row.name}</span>
        <span className={styles.prospectStats}>{row.valueText}</span>
        {row.trendText && (
          <span className={styles.youngCoreTrend} data-trend={row.trend}>
            <span aria-hidden="true">{TREND_ARROW[row.trend]}</span>{' '}
            {row.trendText}
          </span>
        )}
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
 * the regular season's first day), by this season's points per game
 * (goalies by save percentage after the skaters), each against last
 * season; "+N more" opens the rest in place. A "Season" / "Last 10" toggle
 * switches the same rows to each player's last 10 games against their own
 * season average; it shows once those totals load and stays hidden when
 * they fail. Renders nothing while loading, when no player qualifies (an
 * API without roster birth dates included) or when a fetch fails.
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
  const youngCore =
    loaded && ageDate ? buildYoungCore({ ...loaded, ageDate }) : null;
  const hasRows = (youngCore?.rows.length ?? 0) > 0;
  const recent = useYoungCoreRecent(triCode, hasRows);
  const [chosenView, chooseView] = useYoungCoreView();
  if (!youngCore || !hasRows) return null;

  const view = recent ? chosenView : 'season';
  const toRowViews = (rows: YoungCoreRow[]) =>
    view === 'last10' && recent
      ? toLastTenRowViews(rows, recent)
      : rows.map(toSeasonRowView);
  const rows = toRowViews(youngCore.rows);
  const moreRows = toRowViews(youngCore.moreRows);

  return (
    <section className={styles.prospects} aria-labelledby={titleId}>
      <div className={styles.prospectsHeading}>
        <h3 id={titleId} className={styles.prospectsTitle}>
          Young core
        </h3>
        {recent && (
          <div className={styles.youngCoreToggle}>
            <SlidingToggle
              options={VIEW_OPTIONS}
              value={view}
              onChange={chooseView}
              label="Young core comparison"
            />
          </div>
        )}
      </div>
      <p className={styles.youngCoreCaption}>{VIEW_CAPTIONS[view]}</p>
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
