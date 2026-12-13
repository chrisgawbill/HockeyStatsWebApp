import { describe, expect, it } from 'vitest';
import type { YoungCoreSeasonLine } from '@/features/my-hockey/api/youngCoreApi';
import {
  buildYoungCore,
  describeYoungCoreTrend,
  formatYoungCoreValue,
  getAgeOn,
  getSeasonAgeDate,
} from '@/features/my-hockey/utils/youngCore';

const AGE_DATE = '2026-09-29';

function player(
  id: number,
  birthDate: string | null | undefined,
  position = 'C',
) {
  return { id, name: `Player ${id}`, position, headshot: '', birthDate };
}
const skater = (gamesPlayed: number, points: number): YoungCoreSeasonLine => ({
  type: 'skater',
  gamesPlayed,
  points,
});
const goalie = (
  gamesPlayed: number,
  savePct: number | null,
): YoungCoreSeasonLine => ({
  type: 'goalie',
  gamesPlayed,
  savePct,
});

describe('getAgeOn', () => {
  it('counts whole years, turning a year older on the birthday', () => {
    expect(getAgeOn('2001-09-15', '2026-09-15')).toBe(25);
    expect(getAgeOn('2001-09-16', '2026-09-15')).toBe(24);
    expect(getAgeOn('2000-09-15', '2026-09-15')).toBe(26);
    expect(getAgeOn('nope', '2026-09-15')).toBeNull();
  });

  it('takes ages on the regular season first day, Eastern time', () => {
    expect(
      getSeasonAgeDate([
        '2026-10-08T23:00:00Z',
        '2026-09-30T02:00:00Z',
        '2026-10-01T23:30:00Z',
      ]),
    ).toBe('2026-09-29');
    expect(getSeasonAgeDate([])).toBeNull();
  });
});

describe('buildYoungCore', () => {
  it('keeps 25-year-olds and drops 26-year-olds on the first day', () => {
    const core = buildYoungCore({
      players: [player(1, '2000-09-30'), player(2, '2000-09-29')],
      thisSeason: new Map([
        [1, skater(20, 10)],
        [2, skater(20, 10)],
      ]),
      lastSeason: new Map(),
      ageDate: AGE_DATE,
    });
    expect(core.rows.map((row) => row.playerId)).toEqual([1]);
  });

  it('needs 10 games this season and a birth date', () => {
    const core = buildYoungCore({
      players: [
        player(1, '2005-01-01'),
        player(2, '2005-01-01'),
        player(3, null),
        player(4, undefined),
      ],
      thisSeason: new Map([
        [1, skater(9, 9)],
        [2, skater(10, 5)],
        [3, skater(30, 30)],
        [4, skater(30, 30)],
      ]),
      lastSeason: new Map(),
      ageDate: AGE_DATE,
    });
    expect(core.rows.map((row) => row.playerId)).toEqual([2]);
  });

  it('compares with last season, which needs 10 games too', () => {
    const core = buildYoungCore({
      players: [1, 2, 3, 4, 5].map((id) => player(id, '2004-03-01')),
      thisSeason: new Map([
        [1, skater(20, 20)],
        [2, skater(20, 10)],
        [3, skater(20, 15)],
        [4, skater(20, 12)],
        [5, skater(20, 8)],
      ]),
      lastSeason: new Map([
        [1, skater(80, 60)],
        [2, skater(80, 60)],
        [3, skater(40, 30)],
        [4, skater(5, 1)],
      ]),
      ageDate: AGE_DATE,
    });
    expect(core.rows.map((row) => [row.playerId, row.trend])).toEqual([
      [1, 'up'],
      [3, 'same'],
      [4, 'firstFull'],
      [2, 'down'],
    ]);
    expect(core.moreRows.map((row) => row.playerId)).toEqual([5]);
    expect(describeYoungCoreTrend(core.rows[0])).toBe('Up 0.25');
    expect(describeYoungCoreTrend(core.rows[1])).toBe('Same as last season');
    expect(describeYoungCoreTrend(core.rows[2])).toBe('First full season');
    expect(describeYoungCoreTrend(core.rows[3])).toBe('Down 0.25');
  });

  it('lists goalies by save percentage after the skaters', () => {
    const core = buildYoungCore({
      players: [
        player(1, '2003-01-01', 'G'),
        player(2, '2003-01-01'),
        player(3, '2003-01-01', 'G'),
      ],
      thisSeason: new Map([
        [1, goalie(12, 0.905)],
        [2, skater(20, 4)],
        [3, goalie(15, 0.921)],
      ]),
      lastSeason: new Map([[3, goalie(30, 0.913)]]),
      ageDate: AGE_DATE,
    });
    expect(core.rows.map((row) => row.playerId)).toEqual([2, 3, 1]);
    expect(core.rows[1].trend).toBe('up');
    expect(describeYoungCoreTrend(core.rows[1])).toBe('Up .008');
    expect(describeYoungCoreTrend(core.rows[2])).toBe('First season');
  });

  it('is empty without qualifying players', () => {
    expect(
      buildYoungCore({
        players: [player(1, undefined)],
        thisSeason: new Map(),
        lastSeason: new Map(),
        ageDate: AGE_DATE,
      }),
    ).toEqual({ rows: [], moreRows: [] });
  });
});

describe('formatYoungCoreValue', () => {
  it('shows points per game and save percentage', () => {
    expect(formatYoungCoreValue('skater', 0.8512)).toBe('0.85 pts/game');
    expect(formatYoungCoreValue('goalie', 0.9154)).toBe('.915 SV%');
  });
});
