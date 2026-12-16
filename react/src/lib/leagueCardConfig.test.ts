import { describe, expect, it } from 'vitest';
import {
  FAVORITE_TEAM_LIMIT,
  getLeagueCardConfig,
} from '@/lib/leagueCardConfig';

describe('getLeagueCardConfig', () => {
  it('TEAMCARD-17: switches on only the NHL card, with every section', () => {
    const nhl = getLeagueCardConfig('nhl');
    expect(nhl.isEnabled).toBe(true);
    expect(Object.values(nhl.sections).every(Boolean)).toBe(true);
    expect(getLeagueCardConfig('ahl').isEnabled).toBe(false);
    expect(getLeagueCardConfig('pwhl').isEnabled).toBe(false);
  });

  it('gives every league three teams and a primary', () => {
    for (const league of ['nhl', 'ahl', 'pwhl'] as const) {
      const config = getLeagueCardConfig(league);
      expect(config.league).toBe(league);
      expect(config.teamLimit).toBe(FAVORITE_TEAM_LIMIT);
      expect(FAVORITE_TEAM_LIMIT).toBe(3);
      expect(config.hasPrimary).toBe(true);
    }
  });
});
