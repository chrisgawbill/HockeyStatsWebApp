import { getWithRetry } from '@/lib/apiClient';
import { READ_RETRY_POLICY } from '@/config/queryDefaults';

/** A young player's totals over their last 10 regular-season games (fewer when they have played fewer). */
export type YoungCoreRecentLine =
  | { type: 'skater'; gamesPlayed: number; points: number }
  | {
      type: 'goalie';
      gamesPlayed: number;
      saves: number;
      shotsAgainst: number;
    };

interface RecentPlayerDto {
  playerId: number;
  /** Null when the API could not read the player's game log. */
  last10:
    | { gamesPlayed: number; goals: number; assists: number; points: number }
    | { gamesPlayed: number; saves: number; shotsAgainst: number }
    | null;
}

/**
 * Last-10 totals for the team's young core
 * (`GET /team/young-core-recent/:triCode`, API-TEAMCARD-08), by player id;
 * a player whose game log could not be read is left out.
 */
export async function fetchYoungCoreRecent(
  triCode: string,
  season: string,
): Promise<Map<number, YoungCoreRecentLine>> {
  const response = await getWithRetry<{ players: RecentPlayerDto[] }>(
    READ_RETRY_POLICY,
    `/team/young-core-recent/${triCode}`,
    { season },
  );
  const lines = new Map<number, YoungCoreRecentLine>();
  for (const { playerId, last10 } of response.players ?? []) {
    if (!last10) continue;
    lines.set(
      playerId,
      'saves' in last10
        ? {
            type: 'goalie',
            gamesPlayed: last10.gamesPlayed,
            saves: last10.saves,
            shotsAgainst: last10.shotsAgainst,
          }
        : {
            type: 'skater',
            gamesPlayed: last10.gamesPlayed,
            points: last10.points,
          },
    );
  }
  return lines;
}
