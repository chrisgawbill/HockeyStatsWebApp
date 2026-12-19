import { getWithRetry } from '@/lib/apiClient';
import { READ_RETRY_POLICY } from '@/config/queryDefaults';

/** One injured player (`GET /team/injuries/:triCode`, API-TEAMCARD-05). */
export interface TeamInjury {
  /** NHL player id; null when the source's player could not be matched. */
  playerId: number | null;
  name: string | null;
  /** NHL position code: C, L, R, D or G. */
  position: string | null;
  /** `day-to-day`, `out`, `injured-reserve`, or the source's own wording. */
  status: string | null;
  /** "Lower Body", "Right Knee (Surgery)". */
  detail: string | null;
  /** YYYY-MM-DD, or null with no timeline. */
  expectedReturn: string | null;
  lastUpdated: string | null;
  source: 'espn' | 'manual';
}

/** A team's injuries; `source` is `manual` when ESPN was down and only manual entries were served. */
export interface TeamInjuries {
  updatedAt: string;
  source: 'espn' | 'manual';
  players: TeamInjury[];
}

/** An NHL team's injured players (`GET /team/injuries/:triCode`); 503 when no source answers. */
export function fetchTeamInjuries(triCode: string): Promise<TeamInjuries> {
  return getWithRetry<TeamInjuries>(
    READ_RETRY_POLICY,
    `/team/injuries/${encodeURIComponent(triCode)}`,
  );
}
