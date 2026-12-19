import { describe, expect, it } from 'vitest';
import { weeklyReportTitle } from '@/domain/favoritePlayer';

describe('weeklyReportTitle', () => {
  it('titles a report with its week label', () => {
    expect(weeklyReportTitle({ label: 'Oct 13–19' })).toBe(
      'Weekly Player Report · Oct 13–19',
    );
  });
});
