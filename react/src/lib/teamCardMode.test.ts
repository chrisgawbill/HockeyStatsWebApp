import { describe, expect, it } from 'vitest';
import { getOddsLabel, getTeamCardMode } from '@/lib/teamCardMode';

const inRace = { isEliminated: false, hasPlayoffGames: false };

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
    const eliminated = { isEliminated: true, hasPlayoffGames: false };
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
        playoffOdds: 100,
      }),
    ).toBe('playoff');
  });
});

describe('getOddsLabel', () => {
  it('reads Projections through the 10th game and Estimates from the 11th', () => {
    expect(getOddsLabel(0)).toBe('Projections');
    expect(getOddsLabel(10)).toBe('Projections');
    expect(getOddsLabel(11)).toBe('Estimates');
  });
});
