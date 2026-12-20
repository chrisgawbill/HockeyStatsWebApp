import { useQuery } from '@tanstack/react-query';
import {
  myHockeyQueries,
  type FeedPlayerRef,
  type LoadedMyHockeyData,
} from '@/features/my-hockey/api/myHockeyQueries';

export type MyHockeyDataLoad =
  { status: 'idle' | 'loading' } | ({ status: 'ready' } & LoadedMyHockeyData);

/**
 * Loads the feed data for the given favorite teams and players while
 * `enabled`. Query refreshes it on refocus once a minute old, every 5 minutes
 * while visible, and when the stats change (see `api/myHockeyQueries.ts`).
 * Pass no players for the home "Up next" strip, which needs schedules only.
 */
export function useMyHockeyData(
  enabled: boolean,
  teamTriCodes: string[],
  players: FeedPlayerRef[],
): MyHockeyDataLoad {
  const feedQuery = useQuery({
    ...myHockeyQueries.feed(teamTriCodes, players),
    enabled,
  });
  if (!enabled) return { status: 'idle' };
  if (!feedQuery.data) return { status: 'loading' };
  return { status: 'ready', ...feedQuery.data };
}
