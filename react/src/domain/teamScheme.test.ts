import { describe, expect, it } from 'vitest';
import { getContrastRatio } from '@/domain/teamColor';
import { localTeamList } from '@/config/teamListData';
import {
  buildTeamScheme,
  CARD_SURFACE_COLORS,
  type TeamBrandColors,
} from '@/domain/teamScheme';
import type { Theme } from '@/lib/themeSchedule';

const THEMES: Theme[] = ['light', 'dark'];

function brandColors(triCode: string): TeamBrandColors {
  const team = localTeamList.find((listed) => listed.triCode === triCode);
  if (!team) throw new Error(`No team ${triCode}`);
  return team;
}

/** Dark brands, black brands, and white or pale secondaries. */
const TEAMS = [
  'NYR',
  'TBL',
  'SEA',
  'WPG',
  'PIT',
  'BOS',
  'CAR',
  'NSH',
  'TOR',
  'DET',
  'LAK',
];

describe('buildTeamScheme', () => {
  for (const theme of THEMES) {
    const surface = CARD_SURFACE_COLORS[theme];

    it.each(TEAMS)(
      `keeps %s readable on the ${theme} card surface`,
      (triCode) => {
        const scheme = buildTeamScheme(brandColors(triCode), theme);
        expect(scheme.stripe).toBe(scheme.accent);
        expect(scheme.badge).toBe(scheme.accent);
        expect(getContrastRatio(scheme.accent, surface)).toBeGreaterThanOrEqual(
          4.5,
        );
        expect(
          getContrastRatio(scheme.onAccent, scheme.accent),
        ).toBeGreaterThanOrEqual(4.5);
        expect(
          getContrastRatio(scheme.secondary, surface),
        ).toBeGreaterThanOrEqual(3);
        expect(
          getContrastRatio(scheme.onSecondary, scheme.secondary),
        ).toBeGreaterThanOrEqual(4.5);
      },
    );

    it(`gives a team without a secondary a readable tonal secondary in ${theme}`, () => {
      const scheme = buildTeamScheme({ primary: '#0038A8' }, theme);
      expect(
        getContrastRatio(scheme.secondary, surface),
      ).toBeGreaterThanOrEqual(3);
      expect(
        getContrastRatio(scheme.onSecondary, scheme.secondary),
      ).toBeGreaterThanOrEqual(4.5);
    });
  }

  it('keeps a stored secondary that stands out and replaces a white one in light mode', () => {
    expect(buildTeamScheme(brandColors('NYR'), 'light').secondary).toBe(
      '#CE1126',
    );
    const lightToronto = buildTeamScheme(brandColors('TOR'), 'light');
    expect(lightToronto.secondary).not.toBe('#FFFFFF');
    expect(buildTeamScheme(brandColors('TOR'), 'dark').secondary).toBe(
      '#FFFFFF',
    );
  });

  it('replaces a black secondary in dark mode with a neutral shade', () => {
    const darkCarolina = buildTeamScheme(brandColors('CAR'), 'dark');
    expect(darkCarolina.secondary).not.toBe('#000000');
    const [red, green, blue] = [1, 3, 5].map((start) =>
      parseInt(darkCarolina.secondary.slice(start, start + 2), 16),
    );
    expect(
      Math.max(red, green, blue) - Math.min(red, green, blue),
    ).toBeLessThan(8);
  });

  it('keeps a black primary neutral rather than tinting it', () => {
    const lightBoston = buildTeamScheme(brandColors('BOS'), 'light');
    expect(lightBoston.accent).toBe('#000000');
  });
});
