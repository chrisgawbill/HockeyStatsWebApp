import type { CSSProperties } from 'react';
import PageHeader from '@/components/PageHeader';
import LeagueToggle from '@/components/LeagueToggle';
import SeasonSelector from '@/components/SeasonSelector';
import LeaguePagesNav from '@/components/LeaguePagesNav';
import LeagueStatLeaders from '@/features/stat-leaders/components/LeagueStatLeaders';
import DraftLotteryBoard from '@/app/DraftLotteryBoard';
import { useSeason } from '@/features/season/hooks/SeasonContext';
import {
  formatSeasonLabel,
  getRecentSeasonIds,
} from '@/features/season/utils/seasonHelper';
import { useLeague } from '@/hooks/LeagueContext';
import { useLandOnHashSection } from '@/hooks/useLandOnHashSection';
import styles from '@/app/LeaguesPage.module.css';

/** How many recent seasons the season picker offers. */
const RECENT_SEASON_COUNT = 10;

/**
 * Leagues route (`/leagues`, HOME-HUB-02): league-wide content in one place.
 * The section's pills come first, as on every sub-page; then the league
 * toggle and season picker, which stand in for a title (HOME-HUB-06) and set
 * the app-wide league and season; then stat leaders and, in the NHL view,
 * the draft lottery board, each loading on its own. An address naming a
 * section (the card's "Lottery board" link) lands on it.
 */
export default function LeaguesPage() {
  const { league } = useLeague();
  const { season, setSeason } = useSeason();
  useLandOnHashSection();

  return (
    <div className="ds-page-shell">
      <PageHeader />
      <main className={`ds-container ${styles.page}`}>
        <h1 className="ds-visually-hidden">Leagues</h1>
        <LeaguePagesNav />
        <div className={`ds-enter ${styles.controls}`}>
          <div className={styles.control}>
            <LeagueToggle className={styles.control} />
          </div>
          <SeasonSelector
            season={season}
            seasonIds={getRecentSeasonIds(RECENT_SEASON_COUNT)}
            onChange={setSeason}
            formatLabel={formatSeasonLabel}
            className={styles.control}
          />
        </div>
        <section
          className={`ds-enter ${styles.sections}`}
          style={{ '--ds-stagger-index': 1 } as CSSProperties}
        >
          <LeagueStatLeaders />
          {league === 'nhl' && <DraftLotteryBoard />}
        </section>
      </main>
    </div>
  );
}
