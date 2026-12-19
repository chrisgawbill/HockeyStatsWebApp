import {
  getGamePagePath,
  getGamePath,
  getMatchupPath,
  getMatchupPreviewPath,
  isPreviewGame,
  readGameLeague,
} from '@/domain/gamePath';
import { makeRouteGame as game } from '@/test/fixtures/matchup';
import { describe, expect, it } from 'vitest';

const NOW = new Date('2026-10-23T22:00:00Z');
const LATER = '2026-10-23T23:00:00Z';
const EARLIER = '2026-10-23T21:00:00Z';

describe('isPreviewGame', () => {
  it('is true for future and pregame games that start later', () => {
    expect(isPreviewGame('FUT', LATER, NOW)).toBe(true);
    expect(isPreviewGame('PRE', LATER, NOW)).toBe(true);
  });

  it('is false once the scheduled start has passed, even if the state lags', () => {
    expect(isPreviewGame('FUT', EARLIER, NOW)).toBe(false);
    expect(isPreviewGame('PRE', NOW.toISOString(), NOW)).toBe(false);
  });

  it('is false for live and final games', () => {
    expect(isPreviewGame('LIVE', LATER, NOW)).toBe(false);
    expect(isPreviewGame('CRIT', LATER, NOW)).toBe(false);
    expect(isPreviewGame('OFF', EARLIER, NOW)).toBe(false);
    expect(isPreviewGame('FINAL', EARLIER, NOW)).toBe(false);
  });

  it('treats a missing or unreadable start time as still ahead', () => {
    expect(isPreviewGame('FUT', '', NOW)).toBe(true);
    expect(isPreviewGame('FUT', 'TBD', NOW)).toBe(true);
  });

  it('accepts a Date start time', () => {
    expect(isPreviewGame('FUT', new Date(LATER), NOW)).toBe(true);
  });
});

describe('getMatchupPath', () => {
  it('opens the head-to-head page for two teams without a game', () => {
    expect(getMatchupPath('PHI', 'CAR')).toBe('/matchup?teamA=PHI&teamB=CAR');
  });
});

describe('getMatchupPreviewPath', () => {
  it('puts the away team first and names the game', () => {
    expect(getMatchupPreviewPath(game('FUT', LATER))).toBe(
      '/matchup?teamA=NYR&teamB=BOS&game=2026020123',
    );
  });
});

describe('getGamePath', () => {
  it('sends a game that has not started to its matchup preview', () => {
    expect(getGamePath(game('FUT', LATER), NOW, 'nhl')).toBe(
      '/matchup?teamA=NYR&teamB=BOS&game=2026020123',
    );
  });

  it('sends live, final and past-start games to the game page in their league', () => {
    for (const state of ['LIVE', 'OFF', 'PRE']) {
      expect(getGamePath(game(state, EARLIER), NOW, 'nhl')).toBe(
        '/game/2026020123?gameLeague=nhl',
      );
    }
  });

  it('sends AHL and PWHL games to the game page, since the matchup page is NHL only', () => {
    expect(getGamePath(game('FUT', LATER), NOW, 'ahl')).toBe(
      '/game/2026020123?gameLeague=ahl',
    );
    expect(getGamePath(game('FUT', LATER), NOW, 'pwhl')).toBe(
      '/game/2026020123?gameLeague=pwhl',
    );
  });
});

describe('getGamePagePath and readGameLeague', () => {
  it('names the game league in the link and reads it back', () => {
    const path = getGamePagePath(2026020123, 'nhl');
    expect(path).toBe('/game/2026020123?gameLeague=nhl');
    expect(readGameLeague(path.slice(path.indexOf('?')))).toBe('nhl');
  });

  it('reads the game league beside the app league and season', () => {
    expect(readGameLeague('?gameLeague=nhl&league=ahl&season=20262027')).toBe(
      'nhl',
    );
  });

  it('is null when the URL names no game league or an unknown one', () => {
    expect(readGameLeague('?league=ahl')).toBeNull();
    expect(readGameLeague('?gameLeague=khl')).toBeNull();
    expect(readGameLeague('')).toBeNull();
  });
});
