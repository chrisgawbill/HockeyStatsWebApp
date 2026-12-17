import { describe, expect, it } from 'vitest';
import {
  describeFavoriteTeamLimit,
  readFavoriteTeamLimit,
  readTrimNotices,
} from '@/features/after-action-reports/utils/favoriteTeamLimit';

describe('readFavoriteTeamLimit (HOME-HUB-05)', () => {
  it('reads the league and limit from the API 409 body', () => {
    expect(
      readFavoriteTeamLimit(
        {
          error: 'favorite_team_limit',
          league: 'ahl',
          limit: 3,
          message: 'You can favorite at most 3 AHL teams.',
        },
        'nhl',
      ),
    ).toEqual({ league: 'ahl', limit: 3 });
  });

  it('falls back to the attempted league and its rule when the body lacks them', () => {
    expect(readFavoriteTeamLimit(undefined, 'ahl')).toEqual({
      league: 'ahl',
      limit: 3,
    });
    expect(
      readFavoriteTeamLimit({ league: 'xhl', limit: 'three' }, 'nhl'),
    ).toEqual({ league: 'nhl', limit: 3 });
    expect(readFavoriteTeamLimit({ league: 'nhl', limit: 0 }, 'nhl')).toEqual({
      league: 'nhl',
      limit: 3,
    });
  });
});

describe('describeFavoriteTeamLimit', () => {
  it('names the league and its limit', () => {
    expect(describeFavoriteTeamLimit({ league: 'ahl', limit: 3 })).toBe(
      'You can follow up to 3 AHL teams. Unfavorite one first.',
    );
    expect(describeFavoriteTeamLimit({ league: 'nhl', limit: 1 })).toBe(
      'You can follow up to 1 NHL team. Unfavorite one first.',
    );
  });
});

describe('readTrimNotices (HOME-HUB-05)', () => {
  const notice = {
    league: 'nhl',
    kept: ['TOR', 'MTL', 'BOS'],
    removed: ['OTT', 'BUF'],
    trimmedAt: '2026-12-16T12:00:00.000Z',
  };

  it('reads each league notice the API lists', () => {
    expect(readTrimNotices([notice, { ...notice, league: 'ahl' }])).toEqual([
      notice,
      { ...notice, league: 'ahl' },
    ]);
  });

  it('reads a missing or malformed field as no notices, and drops bad entries', () => {
    expect(readTrimNotices(undefined)).toEqual([]);
    expect(readTrimNotices({ nhl: notice })).toEqual([]);
    expect(
      readTrimNotices([
        null,
        { ...notice, league: 'xhl' },
        { ...notice, kept: 'TOR' },
        { league: 'ahl', kept: ['LAV'] },
      ]),
    ).toEqual([{ league: 'ahl', kept: ['LAV'], removed: [], trimmedAt: '' }]);
  });
});
