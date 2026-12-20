import { afterEach, describe, expect, it, vi } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import {
  GetSkaterStatLeaders,
  StatLeaderDto,
} from '@/features/stat-leaders/api/statLeadersApi';
import {
  statLeadersKeys,
  statLeadersQueries,
} from '@/features/stat-leaders/api/statLeadersQueries';
import { TopStatLeader } from '@/features/stat-leaders/types/topStatLeader';

vi.mock('@/features/stat-leaders/api/statLeadersApi', () => ({
  GetSkaterStatLeaders: vi.fn(),
  GetGoalieStatLeaders: vi.fn(),
}));

const goals = { displayKey: 'Goals', apiKey: 'goals' };

/** One leader row from the API. */
function leaderDto(id: number, value: number): StatLeaderDto {
  return {
    id,
    firstName: 'First',
    lastName: `Last${id}`,
    sweaterNumber: 9,
    headshot: '',
    teamAbbrev: 'TOR',
    teamName: 'Toronto',
    teamLogo: '',
    position: 'C',
    value,
  };
}

afterEach(() => vi.mocked(GetSkaterStatLeaders).mockReset());

describe('statLeadersQueries', () => {
  it('keys a category by player type, stat, league and season', () => {
    expect(
      statLeadersQueries.category('skater', goals, '20252026', 'nhl').queryKey,
    ).toEqual(statLeadersKeys.category('skater', 'goals', '20252026', 'nhl'));
    expect(
      statLeadersKeys.category('skater', 'goals', '20252026', 'nhl'),
    ).toEqual(['statLeaders', 'skater', 'goals', 'nhl', '20252026']);
  });

  it('returns the top leader with the full list, labelled for the UI', async () => {
    vi.mocked(GetSkaterStatLeaders).mockResolvedValue([
      leaderDto(1, 30),
      leaderDto(2, 25),
    ]);

    const topLeader = await new QueryClient().fetchQuery(
      statLeadersQueries.category('skater', goals, '20252026', 'ahl'),
    );

    expect(GetSkaterStatLeaders).toHaveBeenCalledWith(
      'goals',
      '20252026',
      'ahl',
    );
    expect(topLeader).toBeInstanceOf(TopStatLeader);
    expect(topLeader?.statIndicator).toBe('Goals');
    expect(topLeader?.statLeadersList).toHaveLength(2);
  });

  it('answers null for a category with no leaders', async () => {
    vi.mocked(GetSkaterStatLeaders).mockResolvedValue([]);

    await expect(
      new QueryClient().fetchQuery(
        statLeadersQueries.category('skater', goals, '20252026', 'nhl'),
      ),
    ).resolves.toBeNull();
  });
});
