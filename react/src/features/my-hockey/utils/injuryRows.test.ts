import { describe, expect, it } from 'vitest';
import type { TeamInjury } from '@/features/my-hockey/api/injuriesApi';
import { buildWhosBackRows } from '@/features/my-hockey/utils/injuryRows';

const TODAY = new Date(2026, 11, 12, 15, 30);

function injury(overrides: Partial<TeamInjury>): TeamInjury {
  return {
    playerId: 8480000,
    name: 'Player',
    position: 'C',
    status: 'out',
    detail: null,
    expectedReturn: null,
    lastUpdated: '2026-12-12T12:00:00.000Z',
    source: 'espn',
    ...overrides,
  };
}

describe('buildWhosBackRows', () => {
  it('lists the soonest back first with position, injury and status', () => {
    const rows = buildWhosBackRows(
      [
        injury({
          playerId: 1,
          name: 'Dan Vladar',
          position: 'G',
          status: 'injured-reserve',
          detail: 'Lower Body',
          expectedReturn: '2027-01-03',
        }),
        injury({
          playerId: 2,
          name: 'Porter Martone',
          position: 'R',
          status: 'day-to-day',
          detail: 'Illness',
          expectedReturn: '2026-12-14',
        }),
      ],
      TODAY,
    );

    expect(rows).toEqual([
      {
        key: '2-Porter Martone',
        name: 'Porter Martone',
        detail: 'RW · Illness',
        icon: 'illness',
        status: 'Day-to-day · back in ~2 days',
        statusTone: { lead: 'Day-to-day', tone: 'caution' },
      },
      {
        key: '1-Dan Vladar',
        name: 'Dan Vladar',
        detail: 'G · Lower Body',
        icon: 'lowerBody',
        status: 'Injured reserve · back in ~22 days',
        statusTone: { lead: 'Injured reserve', tone: 'serious' },
      },
    ]);
  });

  it('leaves out missing details and nameless players', () => {
    const rows = buildWhosBackRows(
      [
        injury({ playerId: null, name: 'Unmatched', position: null }),
        injury({ name: null }),
      ],
      TODAY,
    );

    expect(rows).toEqual([
      {
        key: 'unmatched-Unmatched',
        name: 'Unmatched',
        detail: null,
        icon: null,
        status: 'Out, no timeline',
        statusTone: null,
      },
    ]);
  });
});
