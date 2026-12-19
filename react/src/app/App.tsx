import { lazy, Suspense } from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { ListOfGamesProvider } from '@/features/schedule/hooks/ScheduleContext';
import { LeagueProvider } from '@/hooks/LeagueContext';
import { SeasonProvider } from '@/hooks/SeasonContext';
import { StandingsDataProvider } from '@/features/standings/hooks/StandingsContext';
import { StatLeadersProvider } from '@/features/stat-leaders/hooks/StatLeadersContext';
import { ListOfTeamsDataProvider } from '@/features/teams/hooks/ListOfTeamsContext';
import { ErrorBoundary, getErrorMessage } from 'react-error-boundary';
import InstallBanner from '@/features/install-prompt/components/InstallBanner';
import LoadingState from '@/components/LoadingState';
import ErrorState from '@/components/ErrorState';
import GamePreviewRedirect from '@/app/GamePreviewRedirect';
import GameLeagueScope from '@/features/game-detail/components/GameLeagueScope';
import RedirectGate from '@/app/RedirectGate';
import AppHeaderSlots from '@/app/AppHeaderSlots';
import AppPlayerSlots from '@/app/AppPlayerSlots';
import { APP_PATHS } from '@/config/appRoutes';

/** Placeholder shown while a lazily loaded route downloads. */
function RouteLoadingFallback() {
  return (
    <div className="ds-page-shell">
      <LoadingState label="Loading page" fullPage />
    </div>
  );
}

const MyHockeyRoute = lazy(() => import('@/app/MyHockeyRoute'));
const LeaguesPage = lazy(() => import('@/app/LeaguesPage'));
const StandingsPage = lazy(
  () => import('@/features/standings/components/StandingsPage'),
);
const TeamRoute = lazy(() => import('@/app/TeamRoute'));
const TeamList = lazy(() => import('@/features/teams/components/TeamList'));
const SchedulePage = lazy(
  () => import('@/features/schedule/components/SchedulePage'),
);
const GameDetailPage = lazy(
  () => import('@/features/game-detail/components/GameDetailPage'),
);
const MatchupPage = lazy(
  () => import('@/features/matchup/components/MatchupPage'),
);
const DiagnosticsPage = lazy(
  () => import('@/features/diagnostics/components/DiagnosticsPage'),
);
const WeeklyReportPage = lazy(
  () => import('@/features/favorite-players/components/WeeklyReportPage'),
);
const PlayerComparePage = lazy(
  () => import('@/features/player-compare/components/PlayerComparePage'),
);
const BoardGamePage = lazy(
  () => import('@/features/board-game/components/BoardGamePage'),
);

/**
 * Route table plus the providers that depend on routing or the selected league
 * and season. The nesting is deliberate: LeagueProvider and SeasonProvider read
 * `?league=` and `?season=` so they must sit inside HashRouter, and the
 * data providers (standings, schedule, skater/goalie leaders, team list) nest
 * inside them so they re-fetch when the league or season changes. AppHeaderSlots
 * hands the header its feature pieces (bell, search games), and AppPlayerSlots
 * hands player headshots and rows the favorite star and stats dialog. RedirectGate
 * sends old addresses on before any of them mounts. Routing-agnostic providers live higher up in index.tsx.
 */
export default function App() {
  return (
    <HashRouter>
      <InstallBanner />
      <RedirectGate>
        <LeagueProvider>
          <SeasonProvider>
            <StandingsDataProvider>
              <ListOfGamesProvider>
                <AppHeaderSlots>
                  <AppPlayerSlots>
                    <StatLeadersProvider>
                      <ListOfTeamsDataProvider>
                        <Suspense fallback={<RouteLoadingFallback />}>
                          <ErrorBoundary
                            fallbackRender={({ error, resetErrorBoundary }) => (
                              <div className="ds-page-shell">
                                <ErrorState
                                  fullPage
                                  title="Something went wrong"
                                  message={getErrorMessage(error)}
                                  onRetry={resetErrorBoundary}
                                />
                              </div>
                            )}
                          >
                            <Routes>
                              <Route
                                path={APP_PATHS.home}
                                element={<MyHockeyRoute />}
                              />
                              <Route
                                path={APP_PATHS.leagues}
                                element={<LeaguesPage />}
                              />
                              <Route
                                path={APP_PATHS.schedule}
                                element={<SchedulePage />}
                              />
                              <Route
                                path={APP_PATHS.standings}
                                element={<StandingsPage />}
                              />
                              <Route
                                path={APP_PATHS.teamList}
                                element={<TeamList />}
                              />
                              <Route
                                path="team/:teamId"
                                element={<TeamRoute />}
                              />
                              <Route
                                path="game/:gameId"
                                element={
                                  <GamePreviewRedirect>
                                    <GameLeagueScope>
                                      <GameDetailPage />
                                    </GameLeagueScope>
                                  </GamePreviewRedirect>
                                }
                              />
                              <Route path="matchup" element={<MatchupPage />} />
                              <Route
                                path="compare"
                                element={<PlayerComparePage />}
                              />
                              <Route
                                path="diagnostics"
                                element={<DiagnosticsPage />}
                              />
                              <Route
                                path="board-game"
                                element={<BoardGamePage />}
                              />
                              <Route
                                path="weekly-report"
                                element={<WeeklyReportPage />}
                              />
                              <Route
                                path="weekly-report/:weekStart"
                                element={<WeeklyReportPage />}
                              />
                            </Routes>
                          </ErrorBoundary>
                        </Suspense>
                      </ListOfTeamsDataProvider>
                    </StatLeadersProvider>
                  </AppPlayerSlots>
                </AppHeaderSlots>
              </ListOfGamesProvider>
            </StandingsDataProvider>
          </SeasonProvider>
        </LeagueProvider>
      </RedirectGate>
    </HashRouter>
  );
}
