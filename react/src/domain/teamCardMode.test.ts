import { describe, expect, it } from 'vitest';
import { getTeamCardMode } from '@/domain/teamCardMode';

const inRace = {
  isEliminated: false,
  hasPlayoffGames: false,
  hasStartedPlayoffs: false,
};

describe('getTeamCardMode', () => {
  it('is tanking at exactly 25% and playoff just above', () => {
    expect(getTeamCardMode({ ...inRace, playoffOdds: 25 })).toBe('tanking');
    expect(getTeamCardMode({ ...inRace, playoffOdds: 25.01 })).toBe('playoff');
    expect(getTeamCardMode({ ...inRace, playoffOdds: 26 })).toBe('playoff');
    expect(getTeamCardMode({ ...inRace, playoffOdds: 0 })).toBe('tanking');
  });

  it('is neutral without odds', () => {
    expect(getTeamCardMode({ ...inRace, playoffOdds: null })).toBeNull();
  });

  it('keeps an eliminated team without playoff games tanking whatever its odds', () => {
    const eliminated = { ...inRace, isEliminated: true };
    expect(getTeamCardMode({ ...eliminated, playoffOdds: 80 })).toBe('tanking');
    expect(getTeamCardMode({ ...eliminated, playoffOdds: null })).toBe(
      'tanking',
    );
  });

  it('follows the odds for a team with playoff games', () => {
    expect(
      getTeamCardMode({
        isEliminated: true,
        hasPlayoffGames: true,
        hasStartedPlayoffs: false,
        playoffOdds: 100,
      }),
    ).toBe('playoff');
  });

  it('is series mode once a playoff game has started, whatever the odds', () => {
    for (const playoffOdds of [null, 0, 100]) {
      expect(
        getTeamCardMode({
          isEliminated: false,
          hasPlayoffGames: true,
          hasStartedPlayoffs: true,
          playoffOdds,
        }),
      ).toBe('series');
    }
  });
});
