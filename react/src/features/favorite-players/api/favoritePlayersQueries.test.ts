import { describe, expect, it } from 'vitest';
import { SKIP_STATS_INVALIDATION, USER_DATA } from '@/config/queryDefaults';
import { favoritePlayersQueries } from '@/features/favorite-players/api/favoritePlayersQueries';

describe('favoritePlayersQueries', () => {
  const reads = [
    favoritePlayersQueries.favorites('token-1'),
    favoritePlayersQueries.weeklyReports('token-1'),
    favoritePlayersQueries.weeklyReport('token-1', '2026-10-19'),
    favoritePlayersQueries.weeklyPush('token-1'),
  ];

  it('ARCH-11 keys every read on the session and flags it as user data', () => {
    for (const options of reads) {
      expect(options.queryKey).toContain('token-1');
      expect(options.meta?.[USER_DATA]).toBe(true);
    }
  });

  it('ARCH-11 polls the inbox every 15 minutes; only the inbox follows stats changes', () => {
    const [favorites, inbox, report, weeklyPush] = reads;
    expect(inbox.refetchInterval).toBe(15 * 60 * 1000);
    expect(inbox.meta?.[SKIP_STATS_INVALIDATION]).toBe(undefined);
    for (const options of [favorites, report, weeklyPush]) {
      expect(options.meta?.[SKIP_STATS_INVALIDATION]).toBe(true);
    }
  });
});
