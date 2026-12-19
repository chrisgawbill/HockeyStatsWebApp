import {
  BoxscoreTeamStats,
  GameDetailBoxscore,
  GameDetailStatus,
  GameLanding,
  LandingScoringPeriod,
  PeriodGoalBreakdownViewModel,
  TeamTotalsViewModel,
} from '@/features/game-detail/types/gameDetail';
import { formatLocalTime, formatLongDate } from '@/lib/dateFormat';
import { isCompletedGameState } from '@/domain/gameStatus';

/**
 * Anti-corruption layer for the game-detail feature. All raw NHL property
 * chaining/optional-chaining for the landing + boxscore payloads lives here.
 * Components must only receive the typed view models these functions return.
 */

/**
 * Live games are polled no more often than this. Matches the API's 5-minute
 * gamecenter cache, so a faster poll would only return the same data.
 */
export const LIVE_POLL_INTERVAL_MS = 5 * 60 * 1000;

/**
 * Maps the raw NHL `gameState` string into the page's discriminated status.
 * FUT/PRE = preview, FINAL/OFF = final, everything else (LIVE, CRIT, etc.) = live.
 */
export function mapGameStateToStatus(
  gameState: string | undefined,
): GameDetailStatus {
  if (gameState === 'FUT' || gameState === 'PRE') return 'preview';
  if (gameState != null && isCompletedGameState(gameState)) return 'final';
  return 'live';
}

/** Compact status chip label shown in the hero (e.g. "Live · P2", "F/OT"). */
export function getStateLabel(
  boxscore: GameDetailBoxscore,
  status: GameDetailStatus,
): string {
  if (status === 'preview') return 'Scheduled';
  if (status === 'live')
    return `Live · P${boxscore.periodDescriptor?.number ?? ''}`;
  if (boxscore.gameOutcome?.lastPeriodType === 'OT') return 'F/OT';
  if (boxscore.gameOutcome?.lastPeriodType === 'SO') return 'F/SO';
  return 'FINAL';
}

/**
 * Period clock for a live game ("12:34", or "INT" during an intermission).
 * Returns null when the game isn't live or the boxscore has no clock.
 */
export function getLiveClockLabel(
  boxscore: GameDetailBoxscore,
  status: GameDetailStatus,
): string | null {
  if (status !== 'live' || !boxscore.clock) return null;
  if (boxscore.clock.inIntermission) return 'INT';
  return boxscore.clock.timeRemaining || null;
}

/**
 * Period and clock for a live game's schedule card ("P2 · 12:34",
 * "P2 · INT"). Null when the boxscore isn't live or has no clock.
 */
export function getScheduleClockLabel(
  boxscore: GameDetailBoxscore,
): string | null {
  const clock = getLiveClockLabel(
    boxscore,
    mapGameStateToStatus(boxscore.gameState),
  );
  const period = boxscore.periodDescriptor?.number;
  if (!clock || period == null) return null;
  return `P${period} · ${clock}`;
}

/**
 * Formats an NHL "YYYY-MM-DD" calendar date as a local long-form date string.
 */
export function formatGameDate(gameDate: string): string {
  return formatLongDate(gameDate);
}

/**
 * Converts the game's UTC puck-drop timestamp into the viewer's local
 * "h:mm AM/PM" display string. Returns null when the timestamp is missing,
 * so preview UI can fall back to "TBD" instead of showing "Invalid Date".
 */
export function getLocalPuckDropTime(
  startTimeUTC: string | undefined,
): string | null {
  if (!startTimeUTC) return null;
  return formatLocalTime(startTimeUTC);
}

/** Per-period home/away goal counts, derived from the landing scoring feed. */
export function getPeriodGoalsBreakdown(
  scoring: LandingScoringPeriod[],
  homeAbbrev: string,
  awayAbbrev: string,
): PeriodGoalBreakdownViewModel[] {
  return scoring.map((period) => ({
    periodNum: period.periodDescriptor.number,
    periodType: period.periodDescriptor.periodType,
    homeGoals: period.goals.filter(
      (goal) => goal.teamAbbrev.default === homeAbbrev,
    ).length,
    awayGoals: period.goals.filter(
      (goal) => goal.teamAbbrev.default === awayAbbrev,
    ).length,
  }));
}

/** Aggregates a team's skater box-score rows into headline team totals. */
export function computeTeamTotals(
  teamStats: BoxscoreTeamStats,
  teamSog: number,
): TeamTotalsViewModel {
  const skaters = [...teamStats.forwards, ...teamStats.defense];
  /** Sums a stat the feed may lack (the AHL); null when no skater has it. */
  const sumTrackedStat = (
    stat: 'powerPlayGoals' | 'giveaways' | 'takeaways',
  ): number | null =>
    skaters.some((skater) => skater[stat] != null)
      ? skaters.reduce((sum, skater) => sum + (skater[stat] ?? 0), 0)
      : null;
  return {
    sog: teamSog,
    hits: skaters.reduce((sum, skater) => sum + skater.hits, 0),
    blockedShots: skaters.reduce((sum, skater) => sum + skater.blockedShots, 0),
    pim: skaters.reduce((sum, skater) => sum + skater.pim, 0),
    powerPlayGoals: sumTrackedStat('powerPlayGoals'),
    giveaways: sumTrackedStat('giveaways'),
    takeaways: sumTrackedStat('takeaways'),
  };
}

/**
 * Section-level fallback guards. Historical/older games are sometimes missing
 * whole blocks of the landing/boxscore payload (no three stars, no scoring
 * summary, no per-player stats) — these let the page skip a section cleanly
 * instead of rendering it empty or throwing on missing nested fields.
 */
export function hasScoringSummary(landing: GameLanding | null): boolean {
  return (
    landing?.summary?.scoring?.some((period) => period.goals.length > 0) ??
    false
  );
}

/** Whether the landing payload lists any three stars. */
export function hasThreeStars(landing: GameLanding | null): boolean {
  return (landing?.summary?.threeStars?.length ?? 0) > 0;
}

/** Whether the boxscore includes player-by-game stats. */
export function hasBoxscoreStats(boxscore: GameDetailBoxscore | null): boolean {
  return !!boxscore?.playerByGameStats;
}
