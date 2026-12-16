import { describe, expect, it } from 'vitest';
import { formatUpdatedLabel } from '@/lib/dateFormat';

describe('formatUpdatedLabel', () => {
  it('shows the update day, or nothing without a valid time', () => {
    expect(formatUpdatedLabel('2026-12-07T15:00:00.000Z')).toBe(
      'Updated Dec 7',
    );
    expect(formatUpdatedLabel(null)).toBeNull();
    expect(formatUpdatedLabel('soon')).toBeNull();
  });
});
