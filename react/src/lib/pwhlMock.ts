import { ApiError } from '@/lib/apiClient';
import { pwhlTeamList } from '@/config/pwhlTeamListData';
import { teamLogoUrl } from '@/config/assetUrls';
import type { StandingsTeamDto } from '@/features/standings/api/standingsApi';
import type { ScheduleGameDto } from '@/features/schedule/api/scheduleApi';
import type { TeamHistoryDto } from '@/features/teams/api/teamsApi';
import type { StatLeaderDto } from '@/features/stat-leaders/api/statLeadersApi';
import type { GameDetailBoxscore } from '@/features/game-detail/types/gameDetail';
import type { SkaterSummaryContract } from '@/features/teams/types/teamPageTypes';

// A tiny PWHL league in the API's `?league=pwhl` shapes, for development and
// browser tests only; production builds never import it (see `apiClient.get`).

const league = 'pwhl' as const;
const club = (triCode: string) =>
  pwhlTeamList.find((team) => team.triCode === triCode)!;
const nickname = (triCode: string) => club(triCode).fullName.split(' ').pop()!;
const clubLogo = (triCode: string) =>
  teamLogoUrl(league, club(triCode), 'light');

/** A standings row with no games played; PWHL divisions carry the conference name. */
export function makeStanding(
  triCode: string,
  conferenceName: string,
  overrides: Partial<StandingsTeamDto> = {},
): StandingsTeamDto {
  return {
    teamId: triCode,
    teamLogo: clubLogo(triCode),
    name: nickname(triCode),
    conferenceName,
    divisionName: conferenceName,
    wins: 0,
    losses: 0,
    otLosses: 0,
    points: 0,
    pointPctg: null,
    leagueSequence: 1,
    conferenceSequence: 1,
    divisionSequence: 1,
    wildcardSequence: 0,
    clinchingIndicator: '',
    leagueL10Sequence: 0,
    ...overrides,
  };
}

/** A final, away team first, decided in `periodType`. */
function makeGame(
  gameId: number,
  [awayTeam, homeTeam]: [string, string],
  [awayScore, homeScore]: [number, number],
  periodType: 'REG' | 'OT' | 'SO',
): ScheduleGameDto {
  const date = `2026-11-${20 + (gameId % 10)}`;
  return {
    gameId,
    date,
    gameTime: `${date}T23:00:00Z`,
    dayOfWeek: 'Sat',
    venue: 'Mock Arena',
    awayTeam,
    awayLogo: clubLogo(awayTeam),
    awayScore,
    homeTeam,
    homeLogo: clubLogo(homeTeam),
    homeScore,
    ticketLink: '',
    gameCenter: '',
    periodType,
    gameState: 'OFF',
  };
}

/** A skater's season line. */
function makeSkater(
  playerId: number,
  name: string,
  position: string,
  overrides: Partial<SkaterSummaryContract> = {},
): SkaterSummaryContract {
  return {
    playerId,
    name,
    position,
    gamesPlayed: 2,
    goals: 1,
    assists: 1,
    points: 2,
    plusMinus: 0,
    penaltyMinutes: 0,
    shootingPct: null,
    faceoffWinPct: null,
    toiPerGame: null,
    ...overrides,
  };
}

const standings = [
  makeStanding('TOR', 'Eastern', { wins: 1, otLosses: 1, points: 4 }),
  makeStanding('BOS', 'Eastern', { wins: 1, losses: 1, points: 2 }),
  makeStanding('VAN', 'Western', { wins: 1, otLosses: 1, points: 3 }),
  makeStanding('MIN', 'Western'),
].map((row, index) => ({
  ...row,
  pointPctg: row.wins ? row.points / 6 : null,
  leagueSequence: index + 1,
  conferenceSequence: (index % 2) + 1,
  divisionSequence: (index % 2) + 1,
  league,
}));

const games = [
  makeGame(1001, ['BOS', 'TOR'], [1, 3], 'REG'),
  makeGame(1002, ['VAN', 'BOS'], [2, 3], 'OT'),
  makeGame(1003, ['TOR', 'VAN'], [2, 3], 'SO'),
];

const roster = ['C', 'F', 'D', 'G'].map((position, index) => ({
  id: 101 + index,
  name: `Mock ${position}`,
  number: 11 + index,
  position,
  headshot: '',
}));

const skaters = [
  makeSkater(101, 'Mock C', 'C', { goals: 2, points: 3 }),
  makeSkater(103, 'Mock D', 'D'),
];

const goalie = {
  goalieId: 104,
  name: 'Mock G',
  gamesPlayed: 2,
  wins: 1,
  losses: 0,
  savePctg: 0.92,
  goalsAgainstAverage: 2,
  shutouts: 0,
  toiPerGame: null,
  league,
};

/** A club's season totals, from its standings row. */
function makeTeamTotals(row: StandingsTeamDto): TeamHistoryDto {
  return {
    teamFullName: club(row.teamId).fullName,
    seasonId: 20262027,
    wins: row.wins,
    losses: row.losses,
    otLosses: row.otLosses,
    points: row.points,
    regulationWins: row.wins,
    otWins: 0,
    faceoffWinPct: 0.5,
    goalsFor: 6,
    goalsAgainst: 6,
    goalsForPerGame: 3,
    goalsAgainstPerGame: 3,
    powerPlayPct: 0.2,
    penaltyKillPct: 0.8,
    shotsForPerGame: 25,
    shotsAgainstPerGame: 25,
  };
}

/** The boxscore of a shootout final, without player lines. */
function makeShootoutBoxscore(game: ScheduleGameDto): GameDetailBoxscore {
  const side = (triCode: string, score: number | null) => ({
    id: club(triCode).id,
    abbrev: triCode,
    score: score ?? 0,
    sog: 20,
    darkLogo: null,
    logo: clubLogo(triCode),
    commonName: { default: nickname(triCode) },
  });
  return {
    id: game.gameId,
    gameState: game.gameState,
    gameDate: game.date,
    startTimeUTC: game.gameTime,
    venue: { default: game.venue },
    awayTeam: side(game.awayTeam, game.awayScore),
    homeTeam: side(game.homeTeam, game.homeScore),
    periodDescriptor: { number: 5, periodType: 'SO' },
    gameOutcome: { lastPeriodType: 'SO' },
  };
}

type LeaderStat = 'goals' | 'assists' | 'points';

/** The mock skaters as stat leaders, best first. */
function listLeaders(stat: LeaderStat): StatLeaderDto[] {
  const { fullName } = club('TOR');
  return [...skaters]
    .sort((a, b) => b[stat] - a[stat])
    .map((skater) => ({
      id: skater.playerId,
      firstName: 'Mock',
      lastName: skater.position,
      sweaterNumber: 11,
      position: skater.position,
      headshot: '',
      teamAbbrev: 'TOR',
      teamName: fullName,
      teamLogo: clubLogo('TOR'),
      value: skater[stat],
    }));
}

const teams = standings.map(makeTeamTotals);
const answersByPath: Record<string, unknown> = {
  '/standings': { standings, league },
  '/schedule/': { games, league },
  '/schedule/1003': makeShootoutBoxscore(games[2]),
  '/team/schedule/TOR': { games: [games[0], games[2]], league },
  '/team': { data: teams, total: teams.length, league },
  '/team/6': { data: [teams[0]], total: 1, league },
  '/team/roster/TOR': { players: roster, league },
  '/player/skater/summary': skaters.map((skater) => ({ ...skater, league })),
  '/player/goalie/summary': [goalie],
};

/** Answers one `league=pwhl` GET path; anything unmocked is a 404, as for NHL-only routes. */
export function answerPwhlRequest(path: string): unknown {
  const leaderStat = path.match(
    /\/skater\/statLeaders\/(goals|assists|points)$/,
  );
  if (leaderStat) {
    return listLeaders(leaderStat[1] as LeaderStat).map((leader) => ({
      ...leader,
      league,
    }));
  }
  if (path.includes('/statLeaders/')) return [];
  const answer = answersByPath[path === '/team/' ? '/team' : path];
  if (answer === undefined) throw new ApiError(404, 'Not Found');
  return answer;
}
