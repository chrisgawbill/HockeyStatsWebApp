import { getWithRetry } from '@/lib/apiClient';
import { READ_RETRY_POLICY } from '@/config/queryDefaults';

/** A prospect's real stats with their current club this season. */
export interface ProspectSeason {
  league: string;
  gamesPlayed: number;
  goals: number;
  assists: number;
  points: number;
  /** A goalie's save percentage as a fraction (0.915); null for skaters. */
  savePct?: number | null;
}

/**
 * One of a team's prospects (`GET /team/prospects/:triCode`). Fields the
 * NHL source lacks are null. The ranking fields come from API-TEAMCARD-07
 * and are missing until it deploys.
 */
export interface TeamProspect {
  playerId: number;
  name: string | null;
  /** NHL position code: C, L, R, D or G. */
  position: string | null;
  birthDate: string | null;
  headshot: string | null;
  currentTeam: string | null;
  currentLeague: string | null;
  draftYear: number | null;
  draftRound: number | null;
  draftOverall: number | null;
  draftDate: string | null;
  /** 1 is the team's best prospect by the API's blended score. */
  rank?: number;
  score?: number;
  rankBasis?: 'draftPosition' | 'performance';
  /** Last year's first-round picks, always on the card. */
  alwaysListed?: boolean;
  currentSeason?: ProspectSeason | null;
  nhlEquivalentPoints?: number | null;
}

/** A team's prospects from the API's weekly copy; `updatedAt` is null when it has none. */
export interface TeamProspects {
  updatedAt: string | null;
  prospects: TeamProspect[];
}

/** An NHL team's prospects (`GET /team/prospects/:triCode`). */
export function fetchTeamProspects(triCode: string): Promise<TeamProspects> {
  return getWithRetry<TeamProspects>(
    READ_RETRY_POLICY,
    `/team/prospects/${encodeURIComponent(triCode)}`,
  );
}
