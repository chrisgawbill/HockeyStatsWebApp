import { findGameOne } from '@/domain/gameOneCountdown';
import { isRegularSeasonGameId } from '@/domain/nhlGameId';
import { hasStartedPlayoffs } from '@/domain/playoffSeries';
import { hasPlayoffGames } from '@/domain/teamOffSeason';
import type { FavoriteTeam } from '@/domain/favoriteTeam';
import { getClinchStatus } from '@/domain/clinchStatus';
import type { PlayoffOdds } from '@/features/my-hockey/api/playoffOddsApi';
import {
  findLeagueCardMode,
  type LeagueCardConfig,
} from '@/features/my-hockey/config/leagueCardConfig';
import {
  findClinchScenario,
  findSettledPlayoffSpot,
  findTeamOddsEntry,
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
import PlayoffModeBody from '@/features/my-hockey/components/PlayoffModeBody';
import PlayoffSeriesBody from '@/features/my-hockey/components/PlayoffSeriesBody';
import TankingModeBody from '@/features/my-hockey/components/TankingModeBody';
import { useMyHockeySlots } from '@/features/my-hockey/hooks/MyHockeySlots';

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

export interface FavoriteTeamCardContentProps {
  team: FavoriteTeam;
  /** The league's modes and sections. */
  config: LeagueCardConfig;
  /** The team's id in its league. */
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
export default function FavoriteTeamCardContent({
  team,
  config,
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
  const { renderTeamInjuries } = useMyHockeySlots();
  const teamOdds = findTeamOddsEntry(playoffOdds, team.triCode);
  const mode = findLeagueCardMode(config, {
    playoffOdds: teamOdds?.playoffOdds ?? null,
    isEliminated,
    hasPlayoffGames: hasPlayoffGames(games),
    hasStartedPlayoffs: hasStartedPlayoffs(games),
  });
  const series =
    mode === 'series' ? buildPlayoffSeriesCard(team.triCode, games) : null;
  const clinchScenario =
    mode === 'playoff' && config.sections.clinchScenario && leagueGames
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
          sections={config.sections}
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
          league={team.league}
          series={series}
          now={new Date(loadedAt)}
        />
      )}
      {renderTeamInjuries?.(team.triCode)}
      {/* In series mode the series shows its own next game. */}
      {!series && (
        <FavoriteTeamNextGame
          team={{ triCode: team.triCode, tier: team.tier, label: team.label }}
          league={team.league}
          game={selectNextGame(games, loadedAt)}
          now={new Date(loadedAt)}
        />
      )}
    </>
  );
}
