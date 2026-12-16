import {
  argbFromHex,
  hexFromArgb,
  Hct,
  SchemeFidelity,
  TonalPalette,
} from '@material/material-color-utilities';
import type { CSSProperties } from 'react';
import { getContrastRatio, getContrastTextColor } from '@/lib/teamColor';
import type { Theme } from '@/lib/themeSchedule';

/**
 * The app's card surface per theme: `shared.module.css` `.surface`, which
 * mixes 4% of `--ds-color-primary` into `--ds-color-surface` (aero-md3-core:
 * light #3f5f90 into #fbf8ff, dark #aec6ff into #121318).
 */
export const CARD_SURFACE_COLORS: Record<Theme, string> = {
  light: '#f3f2fb',
  dark: '#181a21',
};

/** WCAG minimum for text. */
const TEXT_CONTRAST = 4.5;
/** WCAG minimum for non-text marks such as a chip's fill. */
const NON_TEXT_CONTRAST = 3;

/** MD3 custom color tones: the color role and the text drawn on it. */
const CUSTOM_COLOR_TONES: Record<Theme, { color: number; onColor: number }> = {
  light: { color: 40, onColor: 100 },
  dark: { color: 80, onColor: 20 },
};

const TEXT_COLORS = ['#111111', '#ffffff'] as const;

/** A team's stored brand colors. */
export interface TeamBrandColors {
  primary: string;
  secondary?: string;
}

/** The team colors a card may use, as hex strings for one theme. */
export interface TeamScheme {
  /** The thin top stripe. */
  stripe: string;
  /** The ring around the team badge. */
  badge: string;
  /** Small accents: rank number, links. */
  accent: string;
  /** Text on an accent fill. */
  onAccent: string;
  /** Chips and progress bars. */
  secondary: string;
  /** Text on a secondary fill. */
  onSecondary: string;
}

/**
 * The secondary as a tonal shade of its own palette, at the MD3 custom color
 * tones. The palette keeps the color's own chroma, so a white or black
 * secondary stays neutral instead of picking up an arbitrary hue.
 */
function buildTonalSecondary(
  secondaryHex: string,
  theme: Theme,
): Pick<TeamScheme, 'secondary' | 'onSecondary'> {
  const palette = TonalPalette.fromInt(argbFromHex(secondaryHex));
  const tones = CUSTOM_COLOR_TONES[theme];
  return {
    secondary: hexFromArgb(palette.tone(tones.color)),
    onSecondary: hexFromArgb(palette.tone(tones.onColor)),
  };
}

/** Black or white text that reaches text contrast on the fill, preferring the usual pick. */
function findReadableTextColor(fillHex: string): string | null {
  const preferred = getContrastTextColor(fillHex);
  const candidates = [
    preferred,
    ...TEXT_COLORS.filter((color) => color !== preferred),
  ];
  return (
    candidates.find(
      (color) => getContrastRatio(color, fillHex) >= TEXT_CONTRAST,
    ) ?? null
  );
}

/**
 * The stored secondary as it is when it stands out from the card surface and
 * carries readable text; otherwise (white or pale secondaries, or none) a
 * tonal shade. A team without a secondary takes the tonal shade of its
 * primary.
 */
function resolveSecondary(
  colors: TeamBrandColors,
  theme: Theme,
): Pick<TeamScheme, 'secondary' | 'onSecondary'> {
  const { secondary } = colors;
  if (
    secondary &&
    getContrastRatio(secondary, CARD_SURFACE_COLORS[theme]) >= NON_TEXT_CONTRAST
  ) {
    const onSecondary = findReadableTextColor(secondary);
    if (onSecondary) return { secondary, onSecondary };
  }
  return buildTonalSecondary(secondary ?? colors.primary, theme);
}

/**
 * A listed team's brand colors, or null when its league's list stores none
 * (the AHL and PWHL lists, for now).
 */
export function findTeamBrandColors(team: {
  primary?: string;
  secondary?: string;
}): TeamBrandColors | null {
  return team.primary
    ? { primary: team.primary, secondary: team.secondary }
    : null;
}

/**
 * Builds a team's MD3 colors for one theme with the stored primary as the
 * seed. Uses the fidelity scheme, which keeps the seed's own chroma, so black
 * or gray brand colors stay neutral. Stripe, badge and accents take the
 * scheme's primary role, which reads on the card surface.
 */
export function buildTeamScheme(
  colors: TeamBrandColors,
  theme: Theme,
): TeamScheme {
  const scheme = new SchemeFidelity(
    Hct.fromInt(argbFromHex(colors.primary)),
    theme === 'dark',
    0,
  );
  const primary = hexFromArgb(scheme.primary);
  return {
    stripe: primary,
    badge: primary,
    accent: primary,
    onAccent: hexFromArgb(scheme.onPrimary),
    ...resolveSecondary(colors, theme),
  };
}

/** The team colors as the CSS custom properties the team card's styles read. */
export function toTeamColorProperties(scheme: TeamScheme): CSSProperties {
  return {
    '--team-stripe': scheme.stripe,
    '--team-badge': scheme.badge,
    '--team-accent': scheme.accent,
    '--team-on-accent': scheme.onAccent,
    '--team-secondary': scheme.secondary,
    '--team-on-secondary': scheme.onSecondary,
  } as CSSProperties;
}
