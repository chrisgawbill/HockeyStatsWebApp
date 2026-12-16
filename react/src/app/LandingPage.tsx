import type { CSSProperties } from 'react';
import LandingPageStandings from '@/features/standings/components/LandingPageStandings';
import LeagueStatLeaders from '@/features/stat-leaders/components/LeagueStatLeaders';
import PageHeader from '@/components/PageHeader';
import styles from '@/app/LandingPage.module.css';
import DraftLotteryBoard from '@/app/DraftLotteryBoard';
import UpNextStrip from '@/features/my-hockey/components/UpNextStrip';
import FavoriteTeamCard from '@/features/my-hockey/components/FavoriteTeamCard';
import { LEAGUE_CARD_CONFIGS } from '@/features/my-hockey/config/leagueCardConfig';
import { useSeason } from '@/features/season/hooks/SeasonContext';
import { formatSeasonLabel } from '@/features/season/utils/seasonHelper';
import { useLeague } from '@/lib/LeagueContext';

/**
 * Home route. Composes skater leaders, goalie leaders, draft-lottery odds, and
 * standings from their shared contexts. The intro and Up next strip render at
 * once; each data section shows its own loading state and its own error with
 * Try again, so one slow or failed call never hides the rest. The global nav
 * league toggle and season selector drive every section; the AHL view leaves
 * out the NHL-only draft lottery, favorite team card and Up next strip.
 */
export default function LandingPage() {
  const { season } = useSeason();
  const { league } = useLeague();

  return (
    <div className="ds-page-shell">
      <PageHeader />
      <main>
        <header className={`ds-enter ${styles['landingPage-intro']}`}>
          <div className={styles['landingPage-intro-copy']}>
            <p
              className={`ds-overline-primary ${styles['landingPage-kicker']}`}
            >
              Season overview
            </p>
            <h1>{formatSeasonLabel(season)} at a glance</h1>
            <p>Track the teams, leaders, and stories shaping the season.</p>
          </div>
        </header>
        {/* Favorites and the draft lottery are NHL only for now. */}
        {league === 'nhl' && (
          <>
            <FavoriteTeamCard config={LEAGUE_CARD_CONFIGS.nhl} />
            <UpNextStrip />
          </>
        )}
        <div
          className={`ds-enter ${styles['landingPage-content']} ds-grid`}
          style={{ '--ds-stagger-index': 1 } as CSSProperties}
        >
          <section>
            <LeagueStatLeaders />
            {league === 'nhl' && <DraftLotteryBoard />}
          </section>
          <section className={styles['landingPage-standings-col']}>
            <LandingPageStandings />
          </section>
        </div>
      </main>
    </div>
  );
}
