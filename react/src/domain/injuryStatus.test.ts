import { describe, expect, it } from 'vitest';
import {
  describeInjuryStatus,
  getInjuryStatusTone,
  sortSoonestBack,
  type InjuryTiming,
} from '@/domain/injuryStatus';

/** Dec 12, 2026, mid-afternoon local time. */
const TODAY = new Date(2026, 11, 12, 15, 30);

const injury = (
  status: string | null,
  expectedReturn: string | null = null,
): InjuryTiming => ({ status, expectedReturn });

describe('describeInjuryStatus', () => {
  it('counts local days to the expected return', () => {
    expect(
      describeInjuryStatus(injury('day-to-day', '2026-12-14'), TODAY),
    ).toBe('Day-to-day · back in ~2 days');
    expect(
      describeInjuryStatus(injury('injured-reserve', '2027-01-03'), TODAY),
    ).toBe('Injured reserve · back in ~22 days');
    expect(describeInjuryStatus(injury('out', '2026-12-13'), TODAY)).toBe(
      'Out · back tomorrow',
    );
    expect(describeInjuryStatus(injury('out', '2026-12-12'), TODAY)).toBe(
      'Out · due back now',
    );
    expect(describeInjuryStatus(injury('out', '2026-12-10'), TODAY)).toBe(
      'Out · due back now',
    );
  });

  it('says when there is no timeline', () => {
    expect(describeInjuryStatus(injury('day-to-day'), TODAY)).toBe(
      'Day-to-day',
    );
    expect(describeInjuryStatus(injury('out'), TODAY)).toBe('Out, no timeline');
    expect(describeInjuryStatus(injury('injured-reserve'), TODAY)).toBe(
      'Injured reserve, no timeline',
    );
  });

  it('words an unknown or missing status plainly', () => {
    expect(describeInjuryStatus(injury('suspension'), TODAY)).toBe(
      'Suspension, no timeline',
    );
    expect(describeInjuryStatus(injury('long-term-ir'), TODAY)).toBe(
      'Long term ir, no timeline',
    );
    expect(describeInjuryStatus(injury(null), TODAY)).toBe('Out, no timeline');
  });
});

describe('sortSoonestBack', () => {
  it('puts dated returns first by date, then day-to-day, out and IR', () => {
    const injuries = [
      { ...injury('injured-reserve'), name: 'IR' },
      { ...injury('out', '2027-01-03'), name: 'January' },
      { ...injury('out'), name: 'Out' },
      { ...injury('day-to-day'), name: 'DTD' },
      { ...injury('suspension'), name: 'Other' },
      { ...injury('day-to-day', '2026-12-14'), name: 'December' },
    ];

    expect(sortSoonestBack(injuries).map((entry) => entry.name)).toEqual([
      'December',
      'January',
      'DTD',
      'Out',
      'IR',
      'Other',
    ]);
    expect(injuries[0].name).toBe('IR');
  });
});

describe('getInjuryStatusTone', () => {
  it('tints injured reserve serious and day-to-day caution', () => {
    expect(getInjuryStatusTone('injured-reserve')).toBe('serious');
    expect(getInjuryStatusTone('long-term-injured-reserve')).toBe('serious');
    expect(getInjuryStatusTone('day-to-day')).toBe('caution');
    expect(getInjuryStatusTone('out')).toBeNull();
    expect(getInjuryStatusTone(null)).toBeNull();
  });
});
