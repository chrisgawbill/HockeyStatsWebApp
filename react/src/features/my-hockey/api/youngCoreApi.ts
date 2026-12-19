import { getWithRetry } from '@/lib/apiClient';
import { READ_RETRY_POLICY } from '@/config/queryDefaults';

/** A roster player as `/team/roster/:triCode` returns them. */
export interface YoungCoreRosterPlayer {
  id: number;
  name: string;
  /** NHL position code: C, L, R, D or G. */
  position: string;
  headshot: string;
  /** ISO `YYYY-MM-DD`; missing until API-TEAMCARD-03, null when unknown. */
  birthDate?: string | null;
}

/** The season numbers the young core compares. */
export type YoungCoreSeasonLine =
  | { type: 'skater'; gamesPlayed: number; points: number }
  | { type: 'goalie'; gamesPlayed: number; savePct: number | null };

export interface YoungCoreSource {
  players: YoungCoreRosterPlayer[];
  /** This season's lines for the team, by player id. */
  thisSeason: Map<number, YoungCoreSeasonLine>;
  /** Last season's lines league-wide (a traded player's are elsewhere), by player id. */
  lastSeason: Map<number, YoungCoreSeasonLine>;
}

interface SkaterSummaryDto {
  playerId: number;
  gamesPlayed: number;
  points: number;
}

interface GoalieSummaryDto {
  goalieId: number;
  gamesPlayed: number;
  savePctg: number | null;
}

async function fetchSeasonLines(
  season: string,
  teamId?: number,
): Promise<Map<number, YoungCoreSeasonLine>> {
  const params = { season, teamId: teamId ? String(teamId) : undefined };
  const [skaters, goalies] = await Promise.all([
    getWithRetry<SkaterSummaryDto[]>(
      READ_RETRY_POLICY,
      '/player/skater/summary',
      params,
    ),
    getWithRetry<GoalieSummaryDto[]>(
      READ_RETRY_POLICY,
      '/player/goalie/summary',
      params,
    ),
  ]);
  const lines = new Map<number, YoungCoreSeasonLine>();
  for (const skater of skaters) {
    lines.set(skater.playerId, {
      type: 'skater',
      gamesPlayed: skater.gamesPlayed,
      points: skater.points,
    });
  }
  for (const goalie of goalies) {
    lines.set(goalie.goalieId, {
      type: 'goalie',
      gamesPlayed: goalie.gamesPlayed,
      savePct: goalie.savePctg,
    });
  }
  return lines;
}

/**
 * The team's roster with this and last season's lines. A roster without
 * birth dates (an API before API-TEAMCARD-03) asks for nothing more: the
 * section cannot show without ages.
 */
export async function fetchYoungCoreSource({
  triCode,
  teamId,
  season,
  lastSeason,
}: {
  triCode: string;
  teamId: number;
  season: string;
  lastSeason: string;
}): Promise<YoungCoreSource> {
  const roster = await getWithRetry<{ players: YoungCoreRosterPlayer[] }>(
    READ_RETRY_POLICY,
    `/team/roster/${triCode}`,
    { season },
  );
  const players = roster.players ?? [];
  if (!players.some((player) => player.birthDate)) {
    return { players, thisSeason: new Map(), lastSeason: new Map() };
  }
  const [thisSeasonLines, lastSeasonLines] = await Promise.all([
    fetchSeasonLines(season, teamId),
    fetchSeasonLines(lastSeason),
  ]);
  return {
    players,
    thisSeason: thisSeasonLines,
    lastSeason: lastSeasonLines,
  };
}
