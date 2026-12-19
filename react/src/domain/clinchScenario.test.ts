import { describe, expect, it } from 'vitest';
import {
  buildClinchScenario,
  type ClinchRaceGame,
  type ClinchRaceTeam,
} from '@/domain/clinchScenario';
import { describeClinchScenario } from '@/domain/clinchScenarioText';

/*
 * A Western Conference where three Central and four Pacific teams are far
 * ahead with no games left: they hold the Central's top three, the Pacific's
 * top three and one wild card, so Dallas clinches only when no other
 * contender can still reach its points (ties count against it).
 */
const BASE_POINTS: Record<string, number> = {
  COL: 130,
  WPG: 128,
  MIN: 126,
  DAL: 60,
  STL: 60,
  NSH: 60,
  CHI: 60,
  UTA: 60,
  VGK: 130,
  EDM: 128,
  VAN: 126,
  SEA: 124,
  CGY: 60,
  ANA: 60,
  SJS: 60,
  LAK: 60,
};
const CENTRAL = new Set([
  'COL',
  'WPG',
  'MIN',
  'DAL',
  'STL',
  'NSH',
  'CHI',
  'UTA',
]);

const NOW = new Date(2027, 3, 10, 12, 0);
const TONIGHT = new Date(2027, 3, 10, 19, 0).toISOString();
const LATER = new Date(2027, 3, 12, 19, 0).toISOString();

function conference(
  points: Record<string, number>,
  clinchingIndicators: Record<string, string> = {},
): ClinchRaceTeam[] {
  return Object.entries({ ...BASE_POINTS, ...points }).map(
    ([triCode, teamPoints]) => ({
      triCode,
      divisionName: CENTRAL.has(triCode) ? 'Central' : 'Pacific',
      points: teamPoints,
      clinchingIndicator: clinchingIndicators[triCode] ?? '',
    }),
  );
}

function game(
  homeTeam: string,
  awayTeam: string,
  startTime: string,
  gameState = 'FUT',
): ClinchRaceGame {
  return { homeTeam, awayTeam, startTime, gameState, isRegularSeason: true };
}

/** Dallas's strip line, or null for no strip. */
function stripFor(
  conferenceTeams: ClinchRaceTeam[],
  games: ClinchRaceGame[],
): string | null {
  const scenario = buildClinchScenario({
    triCode: 'DAL',
    conferenceTeams,
    games,
    now: NOW,
  });
  return scenario ? describeClinchScenario(scenario) : null;
}

describe('buildClinchScenario', () => {
  it('needs a win when a rival could tie an overtime-loss total', () => {
    expect(
      stripFor(conference({ DAL: 95, NSH: 94 }), [
        game('DAL', 'ANA', TONIGHT),
        game('NSH', 'CHI', LATER),
      ]),
    ).toBe('Clinch tonight: win');
  });

  it('needs one point when an overtime loss already passes every rival', () => {
    expect(
      stripFor(conference({ DAL: 96, NSH: 94 }), [
        game('DAL', 'ANA', TONIGHT),
        game('NSH', 'CHI', LATER),
      ]),
    ).toBe('Clinch tonight: one point');
  });

  it('counts a live game tonight and ignores a finished one', () => {
    const conferenceTeams = conference({ DAL: 95, NSH: 94 });
    expect(
      stripFor(conferenceTeams, [
        game('DAL', 'ANA', TONIGHT, 'LIVE'),
        game('NSH', 'CHI', LATER),
      ]),
    ).toBe('Clinch tonight: win');
    expect(
      stripFor(conferenceTeams, [
        game('DAL', 'ANA', TONIGHT, 'OFF'),
        game('NSH', 'CHI', LATER),
      ]),
    ).toBeNull();
  });

  it('names a rival loss with a win', () => {
    expect(
      stripFor(conference({ DAL: 95, NSH: 94, STL: 93 }), [
        game('DAL', 'ANA', TONIGHT),
        game('NSH', 'CHI', LATER),
        game('STL', 'CHI', TONIGHT),
        game('STL', 'UTA', LATER),
      ]),
    ).toBe('Clinch tonight: win + STL loss');
  });

  it('names a rival regulation loss when its overtime loss would tie', () => {
    expect(
      stripFor(conference({ DAL: 95, NSH: 94, STL: 94 }), [
        game('DAL', 'ANA', TONIGHT),
        game('NSH', 'CHI', LATER),
        game('STL', 'CHI', TONIGHT),
        game('STL', 'UTA', LATER),
      ]),
    ).toBe('Clinch tonight: win + STL regulation loss');
  });

  it('names two rival results, losses first', () => {
    expect(
      stripFor(conference({ DAL: 95, NSH: 94, STL: 93, CGY: 94 }), [
        game('DAL', 'ANA', TONIGHT),
        game('NSH', 'CHI', LATER),
        game('STL', 'CHI', TONIGHT),
        game('STL', 'UTA', LATER),
        game('CGY', 'LAK', TONIGHT),
        game('CGY', 'SJS', LATER),
      ]),
    ).toBe('Clinch tonight: win + STL loss + CGY regulation loss');
  });

  it('prefers one point plus a rival result over a win plus one', () => {
    expect(
      stripFor(conference({ DAL: 96, STL: 94 }), [
        game('DAL', 'ANA', TONIGHT),
        game('STL', 'CHI', TONIGHT),
        game('STL', 'UTA', LATER),
      ]),
    ).toBe('Clinch tonight: one point + STL regulation loss');
  });

  it('names only rival results when the team does not play, and a tie still blocks', () => {
    expect(
      stripFor(conference({ DAL: 96, NSH: 94 }), [game('NSH', 'CHI', TONIGHT)]),
    ).toBe('Clinch tonight: NSH loss');
    expect(
      stripFor(conference({ DAL: 96, STL: 92, CGY: 92 }), [
        game('STL', 'CHI', TONIGHT),
        game('STL', 'UTA', LATER),
        game('CGY', 'LAK', TONIGHT),
        game('CGY', 'SJS', LATER),
      ]),
    ).toBe('Clinch tonight: CGY loss + STL loss');
  });

  it('needs help when more than two rival results are needed', () => {
    expect(
      stripFor(conference({ DAL: 96, STL: 92, NSH: 92, CGY: 92 }), [
        game('STL', 'CHI', TONIGHT),
        game('STL', 'UTA', LATER),
        game('NSH', 'UTA', TONIGHT),
        game('NSH', 'CHI', LATER),
        game('CGY', 'LAK', TONIGHT),
        game('CGY', 'SJS', LATER),
      ]),
    ).toBe('Clinch tonight: needs help');
  });

  it('works out six games that matter and says nothing over six', () => {
    const contenders = ['STL', 'NSH', 'CGY', 'CHI', 'UTA', 'ANA', 'SJS'];
    const opponents = ['BOS', 'TOR', 'MTL', 'OTT', 'BUF', 'DET', 'FLA'];
    const contenderGames = (count: number) =>
      contenders
        .slice(0, count)
        .flatMap((triCode, index) => [
          game(triCode, opponents[index], TONIGHT),
          game(triCode, opponents[index], LATER),
        ]);
    const contenderPoints = (count: number) =>
      Object.fromEntries(
        contenders.slice(0, count).map((triCode) => [triCode, 92]),
      );
    expect(
      stripFor(
        conference({ DAL: 96, ...contenderPoints(6) }),
        contenderGames(6),
      ),
    ).toBe('Clinch tonight: needs help');
    expect(
      stripFor(
        conference({ DAL: 96, ...contenderPoints(7) }),
        contenderGames(7),
      ),
    ).toBeNull();
  });

  it('says nothing when the bound already proves the clinch the NHL has not marked', () => {
    expect(
      stripFor(conference({ DAL: 100, STL: 92 }), [
        game('STL', 'CHI', TONIGHT),
        game('STL', 'UTA', LATER),
      ]),
    ).toBeNull();
  });

  it('reads Clinched from the NHL mark, but not from an elimination mark', () => {
    const games = [game('DAL', 'ANA', TONIGHT), game('NSH', 'CHI', LATER)];
    expect(
      stripFor(conference({ DAL: 95, NSH: 94 }, { DAL: 'x' }), games),
    ).toBe('Clinched');
    expect(
      stripFor(conference({ DAL: 95, NSH: 94 }, { DAL: 'e' }), games),
    ).toBe('Clinch tonight: win');
  });

  it('is eliminated with any loss when an overtime loss leaves it short', () => {
    expect(
      stripFor(conference({ DAL: 90, STL: 94 }), [
        game('DAL', 'ANA', TONIGHT),
        game('DAL', 'CHI', LATER),
      ]),
    ).toBe('Eliminated tonight: any loss');
  });

  it('is eliminated only with a regulation loss when an overtime loss ties', () => {
    expect(
      stripFor(conference({ DAL: 90, STL: 93 }), [
        game('DAL', 'ANA', TONIGHT),
        game('DAL', 'CHI', LATER),
      ]),
    ).toBe('Eliminated tonight: regulation loss');
  });

  it('could be eliminated by a rival result when the team does not play', () => {
    expect(
      stripFor(conference({ DAL: 90, STL: 91 }), [
        game('DAL', 'CHI', LATER),
        game('STL', 'UTA', TONIGHT),
      ]),
    ).toBe('Could be eliminated tonight');
  });

  it('says nothing when no game tonight matters', () => {
    expect(
      stripFor(conference({ DAL: 95, NSH: 94 }), [
        game('DAL', 'ANA', LATER),
        game('NSH', 'CHI', LATER),
        game('CHI', 'UTA', TONIGHT),
      ]),
    ).toBeNull();
  });

  it('says nothing for a team missing from the conference', () => {
    expect(
      buildClinchScenario({
        triCode: 'TOR',
        conferenceTeams: conference({}),
        games: [],
        now: NOW,
      }),
    ).toBeNull();
  });
});
