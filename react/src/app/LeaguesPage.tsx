import type { CSSProperties } from 'react';
import PageHeader from '@/components/PageHeader';
import PageIntro from '@/components/PageIntro';
import LeagueToggle from '@/components/LeagueToggle';
import SeasonSelector from '@/components/SeasonSelector';
import LeaguePagesNav from '@/components/LeaguePagesNav';
import LeagueStatLeaders from '@/features/stat-leaders/components/LeagueStatLeaders';
import DraftLotteryBoard from '@/app/DraftLotteryBoard';
import { useSeason } from '@/features/season/hooks/SeasonContext';
import { formatSeasonLabel } from '@/features/season/utils/seasonHelper';
import { useLeague } from '@/lib/LeagueContext';
import { useLandOnHashSection } from '@/lib/useLandOnHashSection';
import styles from '@/app/LeaguesPage.module.css';

/**
 * Leagues route (`/leagues`, HOME-HUB-02): league-wide content in one place.
 * The league toggle and season picker set the app-wide league and season
 * (the same state the header controls set), the pills lead to Schedule,
 * Standings and Team list, then stat leaders and, in the NHL view, the draft
 * lottery board, each loading on its own. An address naming a section
 * (the card's "Lottery board" link) lands on it.
 */
export default function LeaguesPage() {
  const { season } = useSeason();
  const { league } = useLeague();
  useLandOnHashSection();

  return (
    <div className="ds-page-shell">
      <PageHeader />
      <main className={`ds-container ${styles.page}`}>
        <div className={`ds-enter ${styles.top}`}>
          <PageIntro
            kicker="Leagues"
            title={`${formatSeasonLabel(season)} around the league`}
          />
          <div className={styles.controls}>
            <div className={styles.control}>
              <LeagueToggle className={styles.control} />
            </div>
            <SeasonSelector className={styles.control} />
          </div>
          <LeaguePagesNav />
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
