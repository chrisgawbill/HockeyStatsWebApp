import { describe, expect, it } from 'vitest';
import { formatPositionCode } from '@/domain/positionName';

describe('formatPositionCode', () => {
  it('names the wings and keeps other codes', () => {
    expect(['C', 'L', 'R', 'D', 'G', 'F'].map(formatPositionCode)).toEqual([
      'C',
      'LW',
      'RW',
      'D',
      'G',
      'F',
    ]);
  });
});
