import { getWithRetry } from '@/lib/apiClient';
import { READ_RETRY_POLICY } from '@/config/queryDefaults';

/** One team's simulated odds; percentages are 0-100. */
export interface TeamPlayoffOdds {
  triCode: string;
  playoffOdds: number;
  seedOdds?: Record<string, number>;
  projectedSeed?: number;
  firstRoundOpponents?: { triCode: string; pct: number }[];
  cupOdds?: number;
}

/** The latest nightly playoff simulation; `simulatedAt` is null before the first run. */
export interface PlayoffOdds {
  simulatedAt: string | null;
  basedOnGamesThrough?: string;
  runs?: number;
  teams: TeamPlayoffOdds[];
}

/** The latest simulated playoff odds (`GET /standings/playoff-odds`). */
export function fetchPlayoffOdds(): Promise<PlayoffOdds> {
  return getWithRetry<PlayoffOdds>(
    READ_RETRY_POLICY,
    '/standings/playoff-odds',
  );
}
