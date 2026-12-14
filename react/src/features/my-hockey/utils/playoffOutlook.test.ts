import { describe, expect, it } from 'vitest';
import {
  describeOddsUpdate,
  describeProjectedSeed,
  formatOddsPercent,
  pickLikelyOpponent,
} from '@/features/my-hockey/utils/playoffOutlook';

describe('formatOddsPercent', () => {
  it('rounds to a whole percent between 1 and 99', () => {
    expect(formatOddsPercent(1)).toBe('1%');
    expect(formatOddsPercent(61.6)).toBe('62%');
    expect(formatOddsPercent(98.6)).toBe('99%');
    expect(formatOddsPercent(99)).toBe('99%');
  });

  it('shows under 1% as "<1%", zero included, while nothing is settled', () => {
    expect(formatOddsPercent(0.6)).toBe('<1%');
    expect(formatOddsPercent(0.99)).toBe('<1%');
    expect(formatOddsPercent(0)).toBe('<1%');
  });

  it('shows over 99% as ">99%", 100 included, while nothing is settled', () => {
    expect(formatOddsPercent(99.1)).toBe('>99%');
    expect(formatOddsPercent(100)).toBe('>99%');
  });

  it('shows 100% once clinched and 0% once eliminated, whatever the run says', () => {
    expect(formatOddsPercent(99.6, 'certain')).toBe('100%');
    expect(formatOddsPercent(0.4, 'impossible')).toBe('0%');
  });
});

describe('pickLikelyOpponent', () => {
  it('picks the highest share of runs', () => {
    expect(
      pickLikelyOpponent([
        { triCode: 'NJD', pct: 0.2 },
        { triCode: 'CAR', pct: 0.4 },
        { triCode: 'OTT', pct: 0 },
      ]),
    ).toEqual({ triCode: 'CAR', pct: 0.4 });
  });

  it("keeps the API's order on a tie", () => {
    expect(
      pickLikelyOpponent([
        { triCode: 'BOS', pct: 22.5 },
        { triCode: 'TOR', pct: 22.5 },
      ])?.triCode,
    ).toBe('BOS');
  });

  it('has none when the team never made the playoffs in the runs', () => {
    expect(pickLikelyOpponent([])).toBeNull();
    expect(pickLikelyOpponent(undefined)).toBeNull();
  });
});

describe('describeProjectedSeed', () => {
  it('names division places and wild cards', () => {
    expect(describeProjectedSeed(1)).toBe('Div. 1st');
    expect(describeProjectedSeed(2)).toBe('Div. 1st');
    expect(describeProjectedSeed(4)).toBe('Div. 2nd');
    expect(describeProjectedSeed(5)).toBe('Div. 3rd');
    expect(describeProjectedSeed(7)).toBe('WC1');
    expect(describeProjectedSeed(8)).toBe('WC2');
  });

  it('has none without a projected seed', () => {
    expect(describeProjectedSeed(null)).toBeNull();
    expect(describeProjectedSeed(undefined)).toBeNull();
  });
});

describe('describeOddsUpdate', () => {
  it('names the night of games the run counts through', () => {
    expect(describeOddsUpdate('Estimates', '2026-12-12')).toBe(
      'Estimates · updated Sat, Dec 12',
    );
  });

  it('shows only the label when the run has no date', () => {
    expect(describeOddsUpdate('Projections', undefined)).toBe('Projections');
  });
});
