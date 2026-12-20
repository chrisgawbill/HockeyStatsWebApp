import { describe, expect, it } from 'vitest';
import { SKIP_STATS_INVALIDATION, USER_DATA } from '@/config/queryDefaults';
import { favoriteTeamsQueries } from '@/features/favorite-teams/api/favoriteTeamsQueries';

describe('favoriteTeamsQueries', () => {
  it('ARCH-11 keys the favorites on the session, as user data a stats change skips', () => {
    const options = favoriteTeamsQueries.snapshot('token-1');
    expect(options.queryKey).toContain('token-1');
    expect(options.meta?.[USER_DATA]).toBe(true);
    expect(options.meta?.[SKIP_STATS_INVALIDATION]).toBe(true);
  });
});
