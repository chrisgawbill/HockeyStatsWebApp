export interface TeamOverview {
  name: string;
  triCode: string;
  wins: number;
  losses: number;
  otLosses: number;
  points: number;
  divisionRank: number;
  division: string;
  conference: string;
  conferenceRank: number;
  playoffLineDelta: number;
  founded: number;
  arena: string;
  stanleyCups: number;
  conferenceChampionships: number;
  hallOfFamers: number;
}

/** Anchor sections of the team detail page (`#stats`, `#roster`, etc). */
export type TeamSection =
  'stats' | 'leaders' | 'roster' | 'injuries' | 'schedule';

export const TEAM_SECTIONS: { key: TeamSection; label: string }[] = [
  { key: 'stats', label: 'Stats' },
  { key: 'leaders', label: 'Leaders' },
  { key: 'roster', label: 'Roster' },
  { key: 'injuries', label: 'Injuries' },
  { key: 'schedule', label: 'Schedule' },
];

export type Position =
  'Center' | 'Left Wing' | 'Right Wing' | 'Defenseman' | 'Goalie';

export interface RosterPlayer {
  id: number;
  name: string;
  number: number;
  stat: string;
  headshot?: string;
}

/**
 * A line-based grouping of forwards ("Line 1"..."Line 4") or defense pairs
 * ("Pair 1"..."Pair 3"), built by zipping each position's already
 * time-on-ice-sorted roster arrays together (see `buildForwardLines` /
 * `buildDefensePairs` in teamPageHelper.ts). An empty `label` marks overflow
 * groups beyond the numbered lines/pairs, which render unlabeled rather than
 * implying a fake "Line 5".
 */
export interface RosterLine {
  label: string;
  players: RosterPlayer[];
}

export const POSITIONS: Position[] = [
  'Center',
  'Left Wing',
  'Right Wing',
  'Defenseman',
  'Goalie',
];

/** Coarse roster grouping used by the Roster tab (built on top of {@link Position}). */
export type PositionGroup = 'Forwards' | 'Defense' | 'Goalies';

export const POSITION_GROUPS: PositionGroup[] = [
  'Forwards',
  'Defense',
  'Goalies',
];

/** Normalized roster player contract returned by `/team/roster/:triCode`. */
export interface RosterPlayerContract {
  id: number;
  name: string;
  number: number;
  position: string; // raw NHL position code: C | L | R | D | G
  headshot: string;
}

/** Normalized skater summary contract returned by `/player/skater/summary`. */
export interface SkaterSummaryContract {
  playerId: number;
  name: string;
  position: string;
  gamesPlayed: number;
  goals: number;
  assists: number;
  points: number;
  plusMinus: number;
  penaltyMinutes: number;
  faceoffWinPct: number | null;
  toiPerGame: number | null;
  /** Goals per shot as a fraction (0.173); absent from older API responses. */
  shootingPct?: number | null;
}

/** Normalized goalie summary contract returned by `/player/goalie/summary`. */
export interface GoalieSummaryContract {
  goalieId: number;
  name: string;
  gamesPlayed: number;
  wins: number;
  losses: number;
  savePctg: number | null;
  goalsAgainstAverage: number | null;
  shutouts: number;
  toiPerGame: number | null;
}

/** One row of the separate skater Corsi (SAT%) endpoint, merged in by playerId. */
export interface SkaterCorsiEntry {
  playerId: number;
  satPercentage: number | null;
}

/** One row of the separate skater faceoff endpoint, merged in by playerId. */
export interface SkaterFaceoffEntry {
  playerId: number;
  offensiveZoneFaceoffs: number | null;
  defensiveZoneFaceoffs: number | null;
}

/** Fields TeamPage reads off the team summary response (`/team/:teamId`). */
export interface TeamStatsContract {
  teamFullName: string;
  points?: number;
  wins?: number;
  losses?: number;
  otLosses?: number;
  goalsForPerGame?: number;
  goalsAgainstPerGame?: number;
  powerPlayPct?: number;
  penaltyKillPct?: number;
  shotsForPerGame?: number;
  shotsAgainstPerGame?: number;
  faceoffWinPct?: number;
}

export interface PlayerStatLine {
  playerId: number;
  name: string;
  position: string;
  gamesPlayed: number;
  goals: number;
  assists: number;
  points: number;
  plusMinus: number;
  penaltyMinutes: number;
  faceoffWinPct: number | null;
  offensiveZoneFaceoffs: number | null;
  defensiveZoneFaceoffs: number | null;
  corsiPct: number | null;
  /** Goals per shot as a fraction, or null when the feed lacks it. */
  shootingPct: number | null;
}

/** View model backing the sortable Goalies tab table. */
export interface GoalieStatLine {
  goalieId: number;
  name: string;
  gamesPlayed: number;
  wins: number;
  losses: number;
  savePctg: number | null;
  goalsAgainstAverage: number | null;
  shutouts: number;
}

export type SortDirection = 'asc' | 'desc';

export type StatCategoryKey =
  | 'goals'
  | 'assists'
  | 'points'
  | 'plusMinus'
  | 'penaltyMinutes'
  | 'faceoffWinPct'
  | 'corsiPct'
  | 'savePctg'
  | 'goalsAgainstAverage';

export interface StatCategory {
  key: StatCategoryKey;
  label: string;
  shortLabel: string;
  format: (val: number) => string;
  higherIsBetter: boolean;
  requiresMinGames?: boolean;
  /**
   * Which view model this category's values come from. Skater categories read
   * off `PlayerStatLine`, goalie categories off `GoalieStatLine` — the two are
   * separate arrays with different shapes (and different max-games-played,
   * which matters for `requiresMinGames`), so the leaderboard needs to know
   * which one to pull from before it can look up a value by key.
   */
  source: 'skater' | 'goalie';
}

export const STAT_CATEGORIES: StatCategory[] = [
  {
    key: 'goals',
    label: 'Goals',
    shortLabel: 'G',
    format: (value) => String(value),
    higherIsBetter: true,
    source: 'skater',
  },
  {
    key: 'assists',
    label: 'Assists',
    shortLabel: 'A',
    format: (value) => String(value),
    higherIsBetter: true,
    source: 'skater',
  },
  {
    key: 'points',
    label: 'Points',
    shortLabel: 'P',
    format: (value) => String(value),
    higherIsBetter: true,
    source: 'skater',
  },
  {
    key: 'plusMinus',
    label: 'Plus / Minus',
    shortLabel: '+/-',
    format: (value) => (value > 0 ? `+${value}` : String(value)),
    higherIsBetter: true,
    requiresMinGames: true,
    source: 'skater',
  },
  {
    key: 'penaltyMinutes',
    label: 'Penalty Minutes',
    shortLabel: 'PIM',
    format: (value) => String(value),
    higherIsBetter: true,
    requiresMinGames: true,
    source: 'skater',
  },
  {
    key: 'faceoffWinPct',
    label: 'Faceoff Win %',
    shortLabel: 'FO%',
    format: (value) => `${(value * 100).toFixed(1)}%`,
    higherIsBetter: true,
    requiresMinGames: true,
    source: 'skater',
  },
  {
    key: 'corsiPct',
    label: 'Corsi For %',
    shortLabel: 'CF%',
    format: (value) => `${(value * 100).toFixed(1)}%`,
    higherIsBetter: true,
    requiresMinGames: true,
    source: 'skater',
  },
  {
    key: 'savePctg',
    label: 'Save %',
    shortLabel: 'SV%',
    // NHL convention: three decimals with the leading zero stripped
    // (0.915 -> ".915"), never a percentage.
    format: (value) => value.toFixed(3).replace(/^0\./, '.'),
    higherIsBetter: true,
    requiresMinGames: true,
    source: 'goalie',
  },
  {
    key: 'goalsAgainstAverage',
    label: 'Goals Against Average',
    shortLabel: 'GAA',
    format: (value) => value.toFixed(2),
    // Lower is better for GAA — fewer goals allowed per game wins, unlike
    // every other leaderboard category here.
    higherIsBetter: false,
    requiresMinGames: true,
    source: 'goalie',
  },
];
