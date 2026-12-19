/** The kinds of injury icon the injury list draws. */
export type InjuryIconKind =
  | 'illness'
  | 'head'
  | 'face'
  | 'arm'
  | 'upperBody'
  | 'lowerBody'
  | 'personal'
  | 'rest'
  | 'general';

/**
 * Injury wording to icon, checked in order; the first row with a keyword in
 * the text wins. Keywords match whole words, any case. Text with none of
 * them gets the plain `general` icon.
 */
export const INJURY_ICON_KEYWORDS: ReadonlyArray<
  readonly [InjuryIconKind, readonly string[]]
> = [
  [
    'illness',
    [
      'illness',
      'ill',
      'sick',
      'flu',
      'virus',
      'viral',
      'covid',
      'infection',
      'fever',
      'mono',
      'stomach',
    ],
  ],
  ['head', ['head', 'concussion', 'neck']],
  [
    'face',
    [
      'face',
      'facial',
      'eye',
      'orbital',
      'jaw',
      'mouth',
      'dental',
      'tooth',
      'teeth',
      'nose',
    ],
  ],
  [
    'arm',
    [
      'shoulder',
      'collarbone',
      'clavicle',
      'arm',
      'bicep',
      'biceps',
      'tricep',
      'triceps',
      'elbow',
      'forearm',
      'wrist',
      'hand',
      'finger',
      'thumb',
    ],
  ],
  [
    'lowerBody',
    [
      'lower body',
      'lower-body',
      'hip',
      'groin',
      'pelvis',
      'leg',
      'thigh',
      'hamstring',
      'quad',
      'quadriceps',
      'knee',
      'acl',
      'mcl',
      'meniscus',
      'calf',
      'shin',
      'achilles',
      'ankle',
      'foot',
      'feet',
      'toe',
    ],
  ],
  [
    'upperBody',
    [
      'upper body',
      'upper-body',
      'chest',
      'rib',
      'ribs',
      'sternum',
      'core',
      'abdominal',
      'abdomen',
      'oblique',
      'back',
      'spine',
      'torso',
    ],
  ],
  ['personal', ['personal', 'family', 'bereavement', 'paternity']],
  ['rest', ['rest', 'maintenance', 'load management']],
];

function escapeForRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const MATCHERS = INJURY_ICON_KEYWORDS.map(
  ([kind, keywords]) =>
    [
      kind,
      new RegExp(`\\b(${keywords.map(escapeForRegExp).join('|')})\\b`, 'i'),
    ] as const,
);

/**
 * The icon for an injury's wording ("Illness", "Lower Body", "Upper body -
 * shoulder"); `general` when nothing matches, null without wording.
 */
export function getInjuryIconKind(
  injuryText: string | null,
): InjuryIconKind | null {
  if (!injuryText?.trim()) return null;
  for (const [kind, matcher] of MATCHERS) {
    if (matcher.test(injuryText)) return kind;
  }
  return 'general';
}
