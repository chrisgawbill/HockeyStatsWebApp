import { afterEach, describe, expect, it, vi } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import { GetCurrentStandings } from '@/features/standings/api/standingsApi';
import {
  standingsKeys,
  standingsQueries,
} from '@/features/standings/api/standingsQueries';

vi.mock('@/features/standings/api/standingsApi', () => ({
  GetCurrentStandings: vi.fn(),
}));

afterEach(() => vi.mocked(GetCurrentStandings).mockReset());

describe('standingsQueries', () => {
  it('keys a season by league then season', () => {
    expect(standingsKeys.season('20252026', 'ahl')).toEqual([
      'standings',
      'season',
      'ahl',
      '20252026',
    ]);
    expect(standingsQueries.season('20252026', 'ahl').queryKey).toEqual(
      standingsKeys.season('20252026', 'ahl'),
    );
  });

  it("fetches the league's season and returns its split lists", async () => {
    vi.mocked(GetCurrentStandings).mockResolvedValue({ standings: [] });

    const slices = await new QueryClient().fetchQuery(
      standingsQueries.season('20252026', 'ahl'),
    );

    expect(GetCurrentStandings).toHaveBeenCalledWith('20252026', 'ahl');
    expect(slices.easternStandingsData).toEqual([]);
    expect(slices.draftLotteryOdds).toEqual([]);
  });
});
