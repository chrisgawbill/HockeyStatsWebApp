import type {
  YoungCoreRosterPlayer,
  YoungCoreSeasonLine,
} from '@/features/my-hockey/api/youngCoreApi';

/** Oldest age, on the regular season's first day, that counts as young core. */
export const YOUNG_CORE_MAX_AGE = 25;
/** Games a season needs before its line counts. */
export const YOUNG_CORE_MIN_GAMES = 10;
/** Rows the card shows at first; the rest open under "+N more". */
export const YOUNG_CORE_MAX_ROWS = 4;

/**
 * How the player's number moved against last season: `first` with no line
 * last season, `firstFull` when last season's line had too few games.
 */
export type YoungCoreTrend = 'up' | 'down' | 'same' | 'first' | 'firstFull';

export interface YoungCoreRow {
  playerId: number;
  name: string;
  headshot: string;
  kind: 'skater' | 'goalie';
  /** Points per game (skaters) or save percentage as a fraction (goalies). */
  value: number;
  /** Last season's value; null when the trend is first or firstFull. */
  previous: number | null;
  trend: YoungCoreTrend;
}

export interface YoungCore {
  /** The rows shown at first, up to four. */
  rows: YoungCoreRow[];
  /** The other qualifying players, in the same order, shown on request. */
  moreRows: YoungCoreRow[];
}

/**
 * The date ages are taken on: the regular season's first day, as the API
 * counts its young core. It is the Eastern-time date of the earliest
 * regular-season start; null without one.
 */
export function getSeasonAgeDate(regularSeasonStarts: string[]): string | null {
  let earliestMs = Infinity;
  for (const start of regularSeasonStarts) {
    const startMs = new Date(start).getTime();
    if (startMs < earliestMs) earliestMs = startMs;
  }
  if (earliestMs === Infinity) return null;
  // en-CA formats a date as YYYY-MM-DD.
  return new Date(earliestMs).toLocaleDateString('en-CA', {
    timeZone: 'America/New_York',
  });
}

/** Whole years from an ISO birth date to an ISO date; null when unreadable. */
export function getAgeOn(birthDate: string, onDate: string): number | null {
  const birth = /^(\d{4})-(\d{2})-(\d{2})/.exec(birthDate);
  const on = /^(\d{4})-(\d{2})-(\d{2})/.exec(onDate);
  if (!birth || !on) return null;
  const [birthYear, birthMonth, birthDay] = birth.slice(1).map(Number);
  const [year, month, day] = on.slice(1).map(Number);
  const hasHadBirthday =
    month > birthMonth || (month === birthMonth && day >= birthDay);
  return year - birthYear - (hasHadBirthday ? 0 : 1);
}

/** The line's measure, or null when it has too few games or no number. */
function readValue(line: YoungCoreSeasonLine | undefined): number | null {
  if (!line || line.gamesPlayed < YOUNG_CORE_MIN_GAMES) return null;
  if (line.type === 'skater') return line.points / line.gamesPlayed;
  return line.savePct;
}

function compare(
  kind: YoungCoreRow['kind'],
  value: number,
  previous: number,
): 'up' | 'down' | 'same' {
  // Compare at the precision the card shows, so "same" reads the same.
  const digits = kind === 'skater' ? 2 : 3;
  const delta = Number((value - previous).toFixed(digits));
  if (delta > 0) return 'up';
  if (delta < 0) return 'down';
  return 'same';
}

/**
 * The card's young core: roster players 25 and under on the regular
 * season's first day (a birthday that day already counts) with at least 10 games this season, skaters by points per game, then
 * goalies by save percentage: four, then the rest on request. A player without a birth date is
 * left out.
 */
export function buildYoungCore({
  players,
  thisSeason,
  lastSeason,
  ageDate,
}: {
  players: YoungCoreRosterPlayer[];
  thisSeason: Map<number, YoungCoreSeasonLine>;
  lastSeason: Map<number, YoungCoreSeasonLine>;
  /** ISO date ages are taken on: the regular season's first day. */
  ageDate: string;
}): YoungCore {
  const qualifying: YoungCoreRow[] = [];
  for (const player of players) {
    if (!player.birthDate) continue;
    const age = getAgeOn(player.birthDate, ageDate);
    if (age === null || age > YOUNG_CORE_MAX_AGE) continue;
    const line = thisSeason.get(player.id);
    const value = readValue(line);
    if (!line || value === null) continue;
    const lastLine = lastSeason.get(player.id);
    const previous = lastLine?.type === line.type ? readValue(lastLine) : null;
    qualifying.push({
      playerId: player.id,
      name: player.name,
      headshot: player.headshot,
      kind: line.type,
      value,
      previous,
      trend:
        previous !== null
          ? compare(line.type, value, previous)
          : lastLine?.type === line.type
            ? 'firstFull'
            : 'first',
    });
  }
  qualifying.sort((a, b) =>
    a.kind === b.kind ? b.value - a.value : a.kind === 'skater' ? -1 : 1,
  );
  return {
    rows: qualifying.slice(0, YOUNG_CORE_MAX_ROWS),
    moreRows: qualifying.slice(YOUNG_CORE_MAX_ROWS),
  };
}

/** "0.85 pts/game" or ".915 SV%". */
export function formatYoungCoreValue(
  kind: YoungCoreRow['kind'],
  value: number,
): string {
  return kind === 'skater'
    ? `${value.toFixed(2)} pts/game`
    : `${value.toFixed(3).replace(/^0/, '')} SV%`;
}

/** The trend in words: "Up 0.21", "Down .008", "Same as last season", "First season". */
export function describeYoungCoreTrend(row: YoungCoreRow): string {
  if (row.trend === 'first') return 'First season';
  if (row.trend === 'firstFull') return 'First full season';
  if (row.trend === 'same' || row.previous === null)
    return 'Same as last season';
  const change = Math.abs(row.value - row.previous);
  const amount =
    row.kind === 'skater'
      ? change.toFixed(2)
      : change.toFixed(3).replace(/^0/, '');
  return `${row.trend === 'up' ? 'Up' : 'Down'} ${amount}`;
}
