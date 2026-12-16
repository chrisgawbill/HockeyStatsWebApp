import SectionLoadState from '@/components/SectionLoadState';
import type { LeagueCardSections } from '@/lib/leagueCardConfig';
import { toTeamColorProperties } from '@/lib/teamScheme';
import { isTeamInOffSeason } from '@/lib/teamOffSeason';
import type { FavoriteTeam } from '@/features/after-action-reports/types/afterActionReport';
import { useStandingsData } from '@/features/standings/hooks/StandingsContext';
import { useListOfGames } from '@/features/schedule/hooks/ScheduleContext';
import type { PlayoffOdds } from '@/features/my-hockey/api/playoffOddsApi';
import { useListedCardTeam } from '@/features/my-hockey/hooks/useListedCardTeam';
import { useTeamSchedule } from '@/features/my-hockey/hooks/useTeamSchedule';
import {
  ELIMINATED_INDICATOR,
  findLotterySpot,
  findStandingsRow,
} from '@/features/my-hockey/utils/favoriteTeamCard';
import FavoriteTeamCardContent from '@/features/my-hockey/components/FavoriteTeamCardContent';
import shared from '@/styles/shared.module.css';
import styles from '@/features/my-hockey/components/TeamCardPanel.module.css';

const SCHEDULE_ERROR = "Couldn't load your team's schedule.";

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

export interface TeamCardPanelProps {
  team: FavoriteTeam;
  /** The parts of the card the team's league shows. */
  sections: LeagueCardSections;
  /** The league's simulated playoff odds, shared by every card. */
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
export default function TeamCardPanel({
  team,
  sections,
  playoffOdds,
}: TeamCardPanelProps) {
  const cardTeam = useListedCardTeam(team);
  const { load: scheduleLoad, retry: retrySchedule } = useTeamSchedule(
    cardTeam?.listedTeam.triCode ?? null,
  );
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
  if (!cardTeam) return null;

  const { listedTeam, scheme } = cardTeam;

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
      data-team-root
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
            sections={sections}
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
            lotterySpot={
              sections.draftLottery
                ? findLotterySpot(draftLotteryOdds, listedTeam.triCode)
                : null
            }
          />
        )}
      </SectionLoadState>
    </div>
  );
}
