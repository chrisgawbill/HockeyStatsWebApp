import { describe, expect, it } from 'vitest';
import {
  findLeagueCardMode,
  LEAGUE_CARD_CONFIGS,
} from '@/features/my-hockey/config/leagueCardConfig';

const playoffRace = {
  playoffOdds: 60,
  isEliminated: false,
  hasPlayoffGames: false,
  hasStartedPlayoffs: false,
};

describe('LEAGUE_CARD_CONFIGS', () => {
  it('switches on only the NHL card', () => {
    expect(
      Object.values(LEAGUE_CARD_CONFIGS)
        .filter((config) => config.isEnabled)
        .map((config) => config.league),
    ).toEqual(['nhl']);
  });

  it('gives every league one primary and up to 3 teams', () => {
    for (const config of Object.values(LEAGUE_CARD_CONFIGS)) {
      expect(config.hasPrimary).toBe(true);
      expect(config.teamLimit).toBe(3);
    }
  });

  it('keeps the NHL-only modes and sections off for AHL and PWHL', () => {
    for (const config of [LEAGUE_CARD_CONFIGS.ahl, LEAGUE_CARD_CONFIGS.pwhl]) {
      expect(config.modes).toEqual([]);
      expect(Object.values(config.sections).some(Boolean)).toBe(false);
    }
    expect(Object.values(LEAGUE_CARD_CONFIGS.nhl.sections).every(Boolean)).toBe(
      true,
    );
  });
});

describe('findLeagueCardMode', () => {
  it("gives the team's mode when the league has it", () => {
    expect(findLeagueCardMode(LEAGUE_CARD_CONFIGS.nhl, playoffRace)).toBe(
      'playoff',
    );
    expect(
      findLeagueCardMode(LEAGUE_CARD_CONFIGS.nhl, {
        ...playoffRace,
        hasStartedPlayoffs: true,
      }),
    ).toBe('series');
  });

  it('is the neutral card when the league has the mode switched off', () => {
    expect(findLeagueCardMode(LEAGUE_CARD_CONFIGS.ahl, playoffRace)).toBeNull();
    expect(
      findLeagueCardMode(
        { ...LEAGUE_CARD_CONFIGS.nhl, modes: ['series'] },
        playoffRace,
      ),
    ).toBeNull();
  });
});
