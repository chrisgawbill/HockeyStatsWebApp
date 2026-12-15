import { useMemo, useRef, useState } from 'react';
import SectionLoadState from '@/components/SectionLoadState';
import { useAuth } from '@/lib/auth/AuthContext';
import { localTeamList } from '@/lib/teamListData';
import { buildTeamScheme, toTeamColorProperties } from '@/lib/teamScheme';
import { getTeamCardMode } from '@/lib/teamCardMode';
import { findGameOne } from '@/lib/gameOneCountdown';
import { isRegularSeasonGameId } from '@/lib/nhlGameId';
import { hasStartedPlayoffs } from '@/lib/playoffSeries';
import { hasPlayoffGames, isTeamInOffSeason } from '@/lib/teamOffSeason';
import { useTheme } from '@/lib/ThemeContext';
import { useAfterActionReports } from '@/features/after-action-reports/hooks/AfterActionReportsContext';
import type { FavoriteTeam } from '@/features/after-action-reports/types/afterActionReport';
import { useSeason } from '@/features/season/hooks/SeasonContext';
import { getCurrentSeasonId } from '@/features/season/utils/seasonHelper';
import { useStandingsData } from '@/features/standings/hooks/StandingsContext';
import { getClinchStatus } from '@/features/standings/utils/clinchStatus';
import { useListOfGames } from '@/features/schedule/hooks/ScheduleContext';
import type { PlayoffOdds } from '@/features/my-hockey/api/playoffOddsApi';
import { usePlayoffOdds } from '@/features/my-hockey/hooks/usePlayoffOdds';
import { useTeamSchedule } from '@/features/my-hockey/hooks/useTeamSchedule';
import {
  ELIMINATED_INDICATOR,
  findClinchScenario,
  findLotterySpot,
  findStandingsRow,
  findSettledPlayoffSpot,
  findTeamOddsEntry,
  selectPrimaryTeam,
  selectSecondTeam,
  type ConferenceStandingsRow,
  type LeagueScheduleGame,
  type LotterySpot,
} from '@/features/my-hockey/utils/favoriteTeamCard';
import { selectNextGame } from '@/features/my-hockey/utils/feedSelection';
import { buildPlayoffSeriesCard } from '@/features/my-hockey/utils/playoffSeriesCard';
import { getSeasonAgeDate } from '@/features/my-hockey/utils/youngCore';
import type { FeedGame } from '@/features/my-hockey/types/myHockey';
import FavoriteTeamCardHeader from '@/features/my-hockey/components/FavoriteTeamCardHeader';
import FavoriteTeamModeTag from '@/features/my-hockey/components/FavoriteTeamModeTag';
import FavoriteTeamNextGame from '@/features/my-hockey/components/FavoriteTeamNextGame';
import CardCollapse from '@/features/my-hockey/components/CardCollapse';
import CollapsedTeamCard from '@/features/my-hockey/components/CollapsedTeamCard';
import PlayoffModeBody from '@/features/my-hockey/components/PlayoffModeBody';
import PlayoffSeriesBody from '@/features/my-hockey/components/PlayoffSeriesBody';
import TankingModeBody from '@/features/my-hockey/components/TankingModeBody';
import TeamInjuries from '@/features/my-hockey/components/TeamInjuries';
import shared from '@/styles/shared.module.css';
import styles from '@/features/my-hockey/components/FavoriteTeamCard.module.css';

const SCHEDULE_ERROR = "Couldn't load your team's schedule.";

/** A team's standings row; `id` is the team's tri-code. */
interface StandingsRow {
  id: string;
  wins: number;
  losses: number;
  otLosses: number;
  points: number;
  leagueStanding: number;
  wildCardRank: number;
  clinchingIndicator: string;
}

/** The NHL favorites the card and the strip under it follow. */
interface CardTeams {
  primaryTeam: FavoriteTeam | null;
  secondTeam: FavoriteTeam | null;
}

/**
 * The primary and second NHL favorites while the card may show: signed in,
 * the saved session settled, and the current season selected (the card's
 * record is always the current one).
 */
function useCardTeams(): CardTeams {
  const { isSignedIn, favorites } = useAfterActionReports();
  const { isRestoring } = useAuth();
  const { season } = useSeason();
  if (!isSignedIn || isRestoring || season !== getCurrentSeasonId()) {
    return { primaryTeam: null, secondTeam: null };
  }
  return {
    primaryTeam: selectPrimaryTeam(favorites),
    secondTeam: selectSecondTeam(favorites),
  };
}

/** The standings rows of the conference the team plays in. */
function findConferenceRows<Row extends { id: string }>(
  easternRows: Row[],
  westernRows: Row[],
  triCode: string,
): Row[] {
  return easternRows.some((row) => row.id === triCode)
    ? easternRows
    : westernRows;
}

interface TeamCardPanelProps {
  team: FavoriteTeam;
  /** The league's simulated playoff odds, shared by both cards. */
  playoffOdds: PlayoffOdds | null;
}

/**
 * A favorite team's full card: its badge, name, record and league rank, the
 * mode tag from the simulated playoff odds (none on the neutral card,
 * without odds), the mode body, "who's back" from injury in every mode, and
 * its next game. Hidden in the team's off-season. Its standings or schedule
 * failing shows the card's own error, whose Try again re-runs only the
 * failed fetch.
 */
function TeamCardPanel({ team, playoffOdds }: TeamCardPanelProps) {
  const listedTeam = localTeamList.find(
    (listed) => listed.triCode === team.triCode,
  );
  const triCode = listedTeam?.triCode ?? null;
  const { load: scheduleLoad, retry: retrySchedule } = useTeamSchedule(triCode);
  const {
    easternStandingsData,
    westernStandingsData,
    draftLotteryOdds,
    loadingStandingsData,
    errorStandingsData,
    refetchStandings,
  } = useStandingsData();
  const { listOfGamesData, loadingListOfGamesData, errorListOfGamesData } =
    useListOfGames();
  const { theme } = useTheme();
  const scheme = useMemo(
    () => (listedTeam ? buildTeamScheme(listedTeam, theme) : null),
    [listedTeam, theme],
  );
  if (!listedTeam || !scheme) return null;

  const standingsRow = findStandingsRow(
    [...easternStandingsData, ...westernStandingsData],
    listedTeam.triCode,
  );
  const isEliminated =
    standingsRow?.clinchingIndicator === ELIMINATED_INDICATOR;
  const isLoading =
    loadingStandingsData ||
    scheduleLoad.status === 'idle' ||
    scheduleLoad.status === 'loading';
  const error =
    errorStandingsData ??
    (scheduleLoad.status === 'error' ? SCHEDULE_ERROR : null);
  if (
    !loadingStandingsData &&
    !errorStandingsData &&
    scheduleLoad.status === 'ready' &&
    isTeamInOffSeason({
      triCode: listedTeam.triCode,
      games: scheduleLoad.games,
      isEliminated,
      now: new Date(scheduleLoad.loadedAt),
    })
  ) {
    return null;
  }

  const retryFailedFetches = () => {
    if (errorStandingsData) refetchStandings();
    if (scheduleLoad.status === 'error') retrySchedule();
  };

  return (
    <div
      className={`ds-enter ${shared.surface} ${styles.card}`}
      style={toTeamColorProperties(scheme)}
    >
      <span
        className={styles.stripe}
        data-testid="team-color-stripe"
        aria-hidden="true"
      />
      <SectionLoadState
        loading={isLoading}
        error={error}
        loadingLabel="Loading your team"
        onRetry={retryFailedFetches}
        className={styles.placeholder}
      >
        {scheduleLoad.status === 'ready' && (
          <FavoriteTeamCardContent
            team={team}
            teamId={listedTeam.id}
            teamName={listedTeam.fullName}
            standingsRow={standingsRow}
            isEliminated={isEliminated}
            games={scheduleLoad.games}
            loadedAt={scheduleLoad.loadedAt}
            conferenceRows={findConferenceRows(
              easternStandingsData,
              westernStandingsData,
              listedTeam.triCode,
            )}
            leagueGames={
              loadingListOfGamesData || errorListOfGamesData
                ? null
                : listOfGamesData
            }
            playoffOdds={playoffOdds}
            lotterySpot={findLotterySpot(draftLotteryOdds, listedTeam.triCode)}
          />
        )}
      </SectionLoadState>
    </div>
  );
}

interface FavoriteTeamSlotProps {
  team: FavoriteTeam;
  /** The region's name: "Your team" or "Your second team". */
  label: string;
  isExpanded: boolean;
  /** The team expanded when the page opened (its card shows without animating). */
  startsExpanded: boolean;
  playoffOdds: PlayoffOdds | null;
  onExpand: () => void;
}

/**
 * One favorite team's place on home: its collapsed card or, once tapped,
 * its full card, animating between the two (the full card comes first in
 * the page, so the team's colored card root is found first). The full card mounts on first
 * expanding and then stays mounted, so collapsing animates too; there is no
 * way to collapse the expanded card except expanding the other.
 */
function FavoriteTeamSlot({
  team,
  label,
  isExpanded,
  startsExpanded,
  playoffOdds,
  onExpand,
}: FavoriteTeamSlotProps) {
  const [hasExpanded, setHasExpanded] = useState(startsExpanded);
  const panelRef = useRef<HTMLDivElement>(null);
  const { easternStandingsData, westernStandingsData, draftLotteryOdds } =
    useStandingsData();
  if (isExpanded && !hasExpanded) setHasExpanded(true);

  // Keyboard and screen-reader users land on the card they just expanded.
  const focusPanel = () => panelRef.current?.focus({ preventScroll: true });

  return (
    <section className={styles.slot} aria-label={label}>
      {hasExpanded && (
        <CardCollapse
          open={isExpanded}
          startsOpen={startsExpanded}
          onOpened={focusPanel}
        >
          <div ref={panelRef} tabIndex={-1} className={styles.panelFocus}>
            <TeamCardPanel team={team} playoffOdds={playoffOdds} />
          </div>
        </CardCollapse>
      )}
      <CardCollapse open={!isExpanded} startsOpen={!startsExpanded}>
        <CollapsedTeamCard
          team={team}
          standingsRows={[...easternStandingsData, ...westernStandingsData]}
          playoffOdds={playoffOdds}
          lotteryTeams={draftLotteryOdds}
          onExpand={onExpand}
        />
      </CardCollapse>
    </section>
  );
}

/**
 * The home page's favorite team cards, above Up next: the primary NHL
 * favorite, then the second, as an accordion. The primary starts expanded
 * on every visit; tapping the other team's collapsed card expands it and
 * collapses the first, with an animation. Exactly one is expanded; the
 * expanded card cannot be collapsed by itself. Hidden signed out, without
 * an NHL favorite and for a past season; a team in its off-season shows
 * nothing, so in the primary's off-season the second team's collapsed card
 * stands on its own.
 */
export default function FavoriteTeamCard() {
  const { primaryTeam, secondTeam } = useCardTeams();
  const playoffOdds = usePlayoffOdds(primaryTeam !== null);
  const [chosenTriCode, setChosenTriCode] = useState<string | null>(null);
  if (!primaryTeam) return null;

  const teams = secondTeam ? [primaryTeam, secondTeam] : [primaryTeam];
  const expandedTriCode = teams.some((team) => team.triCode === chosenTriCode)
    ? chosenTriCode
    : primaryTeam.triCode;
  return (
    <>
      {teams.map((team, index) => (
        <FavoriteTeamSlot
          key={team.triCode}
          team={team}
          label={index === 0 ? 'Your team' : 'Your second team'}
          isExpanded={team.triCode === expandedTriCode}
          startsExpanded={index === 0}
          playoffOdds={playoffOdds}
          onExpand={() => setChosenTriCode(team.triCode)}
        />
      ))}
    </>
  );
}

interface FavoriteTeamCardContentProps {
  team: FavoriteTeam;
  /** The NHL team id. */
  teamId: number;
  teamName: string;
  standingsRow: StandingsRow | null;
  isEliminated: boolean;
  games: FeedGame[];
  loadedAt: number;
  conferenceRows: ConferenceStandingsRow[];
  /** The league schedule; null while it loads or after it failed (no strip). */
  leagueGames: LeagueScheduleGame[] | null;
  /** The latest nightly run; null before the first run or when it failed. */
  playoffOdds: PlayoffOdds | null;
  lotterySpot: LotterySpot | null;
}

/**
 * The regular season's first day from the league schedule, or from the
 * team's own schedule while the league's is missing.
 */
function findRegularSeasonFirstDay(
  leagueGames: LeagueScheduleGame[] | null,
  games: FeedGame[],
): string | null {
  return leagueGames
    ? getSeasonAgeDate(
        leagueGames
          .filter((game) => !game.isPlayoff && !game.isPreseason)
          .map((game) => game.gameTime),
      )
    : getSeasonAgeDate(
        games
          .filter((game) => isRegularSeasonGameId(game.gameId))
          .map((game) => game.startTime),
      );
}

/**
 * The loaded card: header, mode tag and body when there is a mode (the
 * playoff body with tonight's clinch scenario, or once clinched the badge
 * and Game 1 countdown), injuries, next game.
 */
function FavoriteTeamCardContent({
  team,
  teamId,
  teamName,
  standingsRow,
  isEliminated,
  games,
  loadedAt,
  conferenceRows,
  leagueGames,
  playoffOdds,
  lotterySpot,
}: FavoriteTeamCardContentProps) {
  const teamOdds = findTeamOddsEntry(playoffOdds, team.triCode);
  const mode = getTeamCardMode({
    playoffOdds: teamOdds?.playoffOdds ?? null,
    isEliminated,
    hasPlayoffGames: hasPlayoffGames(games),
    hasStartedPlayoffs: hasStartedPlayoffs(games),
  });
  const series =
    mode === 'series' ? buildPlayoffSeriesCard(team.triCode, games) : null;
  const clinchScenario =
    mode === 'playoff' && leagueGames
      ? findClinchScenario({
          triCode: team.triCode,
          conferenceRows,
          leagueGames,
          now: new Date(loadedAt),
        })
      : null;
  const playoffSpotSettled = findSettledPlayoffSpot(standingsRow);
  return (
    <>
      <FavoriteTeamCardHeader
        triCode={team.triCode}
        teamName={teamName}
        record={standingsRow}
      />
      {mode && (
        <FavoriteTeamModeTag
          mode={mode}
          // In playoff mode the odds section below shows the odds.
          playoffOdds={
            mode === 'tanking' ? (teamOdds?.playoffOdds ?? null) : null
          }
          oddsSettled={playoffSpotSettled}
        />
      )}
      {mode === 'tanking' && (
        <TankingModeBody
          triCode={team.triCode}
          teamId={teamId}
          youngCoreAgeDate={findRegularSeasonFirstDay(leagueGames, games)}
          lotterySpot={lotterySpot}
        />
      )}
      {mode === 'playoff' && (
        <PlayoffModeBody
          triCode={team.triCode}
          clinchScenario={clinchScenario}
          clinchStatus={standingsRow ? getClinchStatus(standingsRow) : null}
          gameOne={findGameOne(games)}
          outlook={
            teamOdds && {
              teamOdds,
              playoffSpotSettled,
              basedOnGamesThrough: playoffOdds?.basedOnGamesThrough,
            }
          }
        />
      )}
      {series && (
        <PlayoffSeriesBody
          triCode={team.triCode}
          series={series}
          now={new Date(loadedAt)}
        />
      )}
      <TeamInjuries triCode={team.triCode} />
      {/* In series mode the series shows its own next game. */}
      {!series && (
        <FavoriteTeamNextGame
          team={{ triCode: team.triCode, tier: team.tier, label: team.label }}
          game={selectNextGame(games, loadedAt)}
          now={new Date(loadedAt)}
        />
      )}
    </>
  );
}
