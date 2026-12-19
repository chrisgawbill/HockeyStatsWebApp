import type { FavoriteTeamButtonSlot } from '@/features/teams/types/teamPageSlots';
import React, { useMemo, useRef } from 'react';
import { useHref, useLocation, useParams } from 'react-router-dom';

import PageHeader from '@/components/PageHeader';
import shared from '@/styles/shared.module.css';
import TeamHero from '@/features/teams/components/TeamHero';
import LoadingState from '@/components/LoadingState';
import ErrorState from '@/components/ErrorState';
import PlayerStatsSection from '@/features/teams/components/PlayerStatsSection';
import RosterTab from '@/features/teams/components/tabs/RosterTab';
import ScheduleTab from '@/features/teams/components/tabs/ScheduleTab';
import TeamDna from '@/components/TeamDna';
import TeamFormPanel from '@/components/TeamFormPanel';
import TeamInjuriesSection from '@/features/teams/components/TeamInjuriesSection';
import { getTeamList } from '@/config/teamListData';
import {
  TeamOverview,
  TEAM_SECTIONS,
} from '@/features/teams/types/teamPageTypes';
import { buildTeamOverview } from '@/features/teams/utils/teamPageHelper';
import { useStandingsContext } from '@/features/standings/hooks/StandingsContext';
import { useSeason } from '@/hooks/SeasonContext';
import { getCurrentSeasonId } from '@/domain/season';
import { useLeague } from '@/hooks/LeagueContext';
import { useTheme } from '@/hooks/ThemeContext';
import { toDarkModeAccentColor } from '@/domain/teamColor';
import styles from '@/features/teams/components/TeamPage.module.css';
import { useListOfTeamsData } from '@/features/teams/hooks/ListOfTeamsContext';
import { useListOfGames } from '@/features/schedule/hooks/ScheduleContext';
import { useStickyOffsets } from '@/features/teams/hooks/useStickyOffsets';
import { useTeamPageData } from '@/features/teams/hooks/useTeamPageData';
import { useTeamSectionNav } from '@/features/teams/hooks/useTeamSectionNav';
import { buildTeamForm } from '@/domain/teamForm';
import { buildTeamDna } from '@/domain/teamDna';
import { joinClassNames } from '@/lib/joinClassNames';
import { APP_PATHS } from '@/config/appRoutes';

const FALLBACK_PRIMARY_COLOR = '#1B4F8A';

interface TeamPageFrameProps {
  pageRef: React.RefObject<HTMLDivElement>;
  style: React.CSSProperties;
  children: React.ReactNode;
}

/** Outer shell shared by the loading, error, and loaded states of the page. */
function TeamPageFrame({ pageRef, style, children }: TeamPageFrameProps) {
  return (
    <div
      className={`${styles['team-page']} ${shared.pageShell}`}
      style={style}
      ref={pageRef}
    >
      {children}
    </div>
  );
}

/** Body shown in place of the team while it is loading or failed to load. */
function TeamPageStatus({ children }: { children: React.ReactNode }) {
  return (
    <main>
      <h1 className="ds-visually-hidden">Team</h1>
      <div
        className={`${styles['team-page__content']} ${styles['team-page__status']} ${shared.pageContent}`}
      >
        {children}
      </div>
    </main>
  );
}

/**
 * Team route (`/team/:teamId`, where the param is actually a tri-code). Pulls the
 * numeric team id and primary color from the league's local team metadata
 * (AHL clubs have no color, so the page uses its default), then loads stats,
 * roster, schedule, and player stats for the selected season in one batch.
 *
 * The page body is a single scrolling page: every section renders at once and
 * a sticky anchor nav (`#stats`, `#roster`, ...) scrolls to and highlights the
 * section in view, rather than swapping tab content in and out. TeamHero above
 * the nav is always visible and is built entirely from official standings-context
 * data. Old `?tab=` links (from before this page used anchors) are redirected to
 * the matching section on load, for backward compatibility.
 */
export interface TeamPageProps {
  /** The follow star in the hero, passed in from `app/`. */
  renderFavoriteButton?: FavoriteTeamButtonSlot;
}

export default function TeamPage({ renderFavoriteButton }: TeamPageProps) {
  const { teamId } = useParams<{ teamId: string }>();
  const location = useLocation();
  const routeState = location.state as {
    sourcePath?: string;
    fallbackPath?: string;
    activeNavPath?: string;
  } | null;
  const triCode: string = teamId?.toUpperCase() ?? '';
  const teamSourcePath = location.pathname;
  const { easternStandingsData, westernStandingsData } = useStandingsContext();
  const { season } = useSeason();
  const { league } = useLeague();
  const { listOfGamesData } = useListOfGames();
  const { listOfTeamsData } = useListOfTeamsData();
  const { theme } = useTheme();
  const teamActiveNavPath =
    routeState?.activeNavPath ?? routeState?.sourcePath ?? APP_PATHS.teamList;
  const teamEntry = getTeamList(league).find(
    (entry) => entry.triCode === triCode,
  );
  const numericId: number = teamEntry?.id ?? 0;
  const primaryColor: string = teamEntry?.primary ?? FALLBACK_PRIMARY_COLOR;
  const primaryColorForTheme =
    theme === 'dark' ? toDarkModeAccentColor(primaryColor) : primaryColor;

  // Injuries are today's, so only the current NHL season shows them.
  const showsInjuries = league === 'nhl' && season === getCurrentSeasonId();
  const sections = TEAM_SECTIONS.filter(
    (section) => section.key !== 'injuries' || showsInjuries,
  );

  const pageRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);

  const {
    teamRawResponse,
    schedule,
    roster,
    teamLines,
    playerStats,
    goalieStats,
    headshotMap,
    loading,
    error,
    refetchTeam,
  } = useTeamPageData({ numericId, triCode, season, league });

  const team: TeamOverview | null = useMemo(() => {
    if (teamRawResponse == null) {
      return null;
    }
    return buildTeamOverview(
      teamRawResponse,
      triCode,
      easternStandingsData,
      westernStandingsData,
    );
  }, [teamRawResponse, easternStandingsData, westernStandingsData, triCode]);

  const contentReady = !loading && !error && team != null;

  const stickyOffsets = useStickyOffsets(pageRef, navRef, contentReady);
  // Each section link is this page's own address plus its #section, so it
  // can be copied or opened in a new tab.
  const pageHref = useHref({
    pathname: location.pathname,
    search: location.search,
  });
  const { activeSection, handleNavClick } = useTeamSectionNav(
    contentReady,
    stickyOffsets,
  );

  const pageStyle = {
    '--color-primary': primaryColorForTheme,
    '--sticky-header-h': `${stickyOffsets.header}px`,
    '--sticky-nav-h': `${stickyOffsets.nav}px`,
  } as React.CSSProperties;

  const teamForm = useMemo(
    () => buildTeamForm(listOfGamesData, triCode),
    [listOfGamesData, triCode],
  );

  const teamDna = useMemo(
    () =>
      buildTeamDna({
        stats: teamRawResponse ?? { teamFullName: '' },
        league: listOfTeamsData,
        season,
        teamId: numericId,
      }),
    [teamRawResponse, listOfTeamsData, season, numericId],
  );

  if (error) {
    return (
      <TeamPageFrame pageRef={pageRef} style={pageStyle}>
        <PageHeader />
        <TeamPageStatus>
          <ErrorState
            fullPage
            title="Couldn't load team"
            message={error}
            onRetry={refetchTeam}
          />
        </TeamPageStatus>
      </TeamPageFrame>
    );
  }

  if (!contentReady) {
    return (
      <TeamPageFrame pageRef={pageRef} style={pageStyle}>
        <PageHeader />
        <TeamPageStatus>
          <LoadingState label="Loading team" fullPage />
        </TeamPageStatus>
      </TeamPageFrame>
    );
  }

  return (
    <TeamPageFrame pageRef={pageRef} style={pageStyle}>
      <PageHeader />
      <main>
        <TeamHero team={team} renderFavoriteButton={renderFavoriteButton} />
        <div
          className={`${styles['team-page__content']} ${shared.pageContent}`}
        >
          <nav
            ref={navRef}
            className={styles['team-tabs']}
            aria-label="Team sections"
          >
            {sections.map((section) => (
              <a
                key={section.key}
                href={`${pageHref}#${section.key}`}
                className={joinClassNames(
                  styles['team-tab'],
                  activeSection === section.key && styles.active,
                )}
                aria-current={
                  activeSection === section.key ? 'true' : undefined
                }
                onClick={(event) => handleNavClick(event, section.key)}
              >
                {section.label}
              </a>
            ))}
          </nav>

          <section id="stats" className={styles['team-section']}>
            <TeamDna profile={teamDna} season={season} />
            <TeamFormPanel
              teamForm={teamForm}
              className={joinClassNames(styles['team-form'], 'ds-enter')}
            />
          </section>
          <section id="leaders" className={styles['team-section']}>
            <PlayerStatsSection
              players={playerStats}
              goalies={goalieStats}
              headshotMap={headshotMap}
              triCode={triCode}
            />
          </section>
          <section id="roster" className={styles['team-section']}>
            <RosterTab
              roster={roster}
              triCode={triCode}
              lines={teamLines}
              playerStats={playerStats}
              goalieStats={goalieStats}
            />
          </section>
          {showsInjuries && (
            <section id="injuries" className={styles['team-section']}>
              <TeamInjuriesSection triCode={triCode} />
            </section>
          )}
          <section id="schedule" className={styles['team-section']}>
            <ScheduleTab
              games={schedule}
              teamAbbrev={triCode}
              sourceLabel={team.name}
              sourcePath={teamSourcePath}
              activeNavPath={teamActiveNavPath}
            />
          </section>
        </div>
      </main>
    </TeamPageFrame>
  );
}
