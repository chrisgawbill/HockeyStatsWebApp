import { useQuery } from '@tanstack/react-query';
import type { PlayoffOdds } from '@/features/my-hockey/api/playoffOddsApi';
import { myHockeyQueries } from '@/features/my-hockey/api/myHockeyQueries';

/**
 * The latest simulated playoff odds while `enabled`. Null while loading and
 * when the request fails (the API client logs the failure): without odds the
 * team card is neutral, never an error.
 */
export function usePlayoffOdds(enabled: boolean): PlayoffOdds | null {
  const oddsQuery = useQuery({ ...myHockeyQueries.playoffOdds(), enabled });
  return oddsQuery.data ?? null;
}
