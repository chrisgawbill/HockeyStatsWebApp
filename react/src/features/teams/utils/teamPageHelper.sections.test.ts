import { describe, expect, it } from 'vitest';
import {
  isScrolledToPageBottom,
  pickHighlightedSection,
} from '@/features/teams/utils/teamPageHelper';

describe('isScrolledToPageBottom', () => {
  it('is true only for a scrollable page scrolled to its end', () => {
    const page = { viewportHeight: 700, pageHeight: 2000 };
    expect(isScrolledToPageBottom({ ...page, scrollY: 1300 })).toBe(true);
    expect(isScrolledToPageBottom({ ...page, scrollY: 1299 })).toBe(true);
    expect(isScrolledToPageBottom({ ...page, scrollY: 1200 })).toBe(false);
    // A page that fits the viewport never counts as scrolled to the bottom.
    expect(
      isScrolledToPageBottom({
        scrollY: 0,
        viewportHeight: 700,
        pageHeight: 600,
      }),
    ).toBe(false);
  });
});

describe('pickHighlightedSection', () => {
  it('prefers the held section, then the last one at the bottom, then the spied one', () => {
    expect(
      pickHighlightedSection({
        heldSection: 'roster',
        isAtPageBottom: true,
        spiedSection: 'stats',
      }),
    ).toBe('roster');
    expect(
      pickHighlightedSection({
        heldSection: null,
        isAtPageBottom: true,
        spiedSection: 'injuries',
      }),
    ).toBe('schedule');
    expect(
      pickHighlightedSection({
        heldSection: null,
        isAtPageBottom: false,
        spiedSection: 'leaders',
      }),
    ).toBe('leaders');
  });
});
