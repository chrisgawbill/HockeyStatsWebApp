import { describe, expect, it } from 'vitest';
import {
  describeTrimNotice,
  joinNames,
} from '@/features/my-hockey/utils/trimNoticeText';

describe('joinNames', () => {
  it('joins one, two and three names', () => {
    expect(joinNames([])).toBe('');
    expect(joinNames(['A'])).toBe('A');
    expect(joinNames(['A', 'B'])).toBe('A and B');
    expect(joinNames(['A', 'B', 'C'])).toBe('A, B and C');
  });
});

describe('describeTrimNotice (HOME-HUB-05)', () => {
  it('names the limit, the kept teams in keep order and the league', () => {
    const names: Record<string, string> = {
      TOR: 'Toronto Maple Leafs',
      MTL: 'Montréal Canadiens',
    };
    expect(
      describeTrimNotice(
        { league: 'nhl', kept: ['TOR', 'MTL', 'XYZ'] },
        3,
        (code) => names[code] ?? code,
      ),
    ).toBe(
      "You can follow 3 teams per league; we kept Toronto Maple Leafs, Montréal Canadiens and XYZ in the NHL. To swap one, use the star on a team's page.",
    );
  });
});
