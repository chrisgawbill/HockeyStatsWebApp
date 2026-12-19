// Import rules from docs/architecture.md, checked by ESLint. Prettier owns
// formatting; only import rules are switched on here.
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import tsParser from '@typescript-eslint/parser';
import importPlugin from 'eslint-plugin-import';
import reactHooksPlugin from 'eslint-plugin-react-hooks';

const SRC = 'src';
const APP = `${SRC}/app`;
const FEATURES = `${SRC}/features`;

/** Shared layers: they import no feature and nothing from app/. */
const SHARED = ['components', 'lib', 'styles', 'hooks', 'config', 'domain'].map(
  (folder) => `${SRC}/${folder}`,
);

/**
 * The only shared files allowed to import features: the PWHL mock fakes the
 * features' API DTOs, and its test checks it against them. The Product Owner
 * left it as is (gap 8, 2026-12-19; ticket ARCH-03). They also read the PWHL
 * team table in config/, since apiClient keeps the mock in lib/ (ARCH-05), and
 * the schedule contract in domain/ (ARCH-07).
 */
const SHARED_FEATURE_IMPORT_ALLOWED = [
  `${SRC}/lib/pwhlMock.ts`,
  `${SRC}/lib/pwhlMock.test.ts`,
];

/**
 * Cross-feature imports the Product Owner kept (ARCH-07, 2026-12-19), by
 * importing feature: each names the one file it may read in another feature.
 * Data contexts are read through their context file only (the `useX` hook and
 * its provider); the schedule reaches game-detail only for live scores.
 */
const NAMED_EXCEPTIONS = {
  'after-action-reports': [
    // The report bell lists the weekly player reports.
    'favorite-players/hooks/FavoritePlayersContext.tsx',
  ],
  matchup: [
    // The head-to-head games and both teams' DNA.
    'schedule/hooks/ScheduleContext.tsx',
    'teams/hooks/ListOfTeamsContext.tsx',
  ],
  'my-hockey': [
    // Home shows the fan's favorites, their reports and each league's
    // standings and games, mounting a league's own standings and games
    // providers for a card of another league.
    'after-action-reports/hooks/AfterActionReportsContext.tsx',
    'favorite-players/hooks/FavoritePlayersContext.tsx',
    'favorite-teams/hooks/FavoriteTeamsContext.tsx',
    'schedule/hooks/ScheduleContext.tsx',
    'standings/hooks/StandingsContext.tsx',
  ],
  schedule: [
    // Live games refresh their score and clock from the box score.
    'game-detail/api/liveGameScore.ts',
  ],
  standings: [
    // The standings page reads the season's games.
    'schedule/hooks/ScheduleContext.tsx',
  ],
  teams: [
    // The team page and list read standings and the league schedule.
    'schedule/hooks/ScheduleContext.tsx',
    'standings/hooks/StandingsContext.tsx',
  ],
};

/** Every folder under src/features, read when the config loads. */
function listFeatures() {
  const featuresDir = fileURLToPath(new URL(FEATURES, import.meta.url));
  return readdirSync(featuresDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
}

/** A feature imports no other feature, except its named exceptions. */
function featureZone(feature) {
  const exceptions = NAMED_EXCEPTIONS[feature] ?? [];
  return {
    target: `${FEATURES}/${feature}`,
    from: FEATURES,
    except: [`./${feature}`, ...exceptions.map((file) => `./${file}`)],
    message:
      'A feature imports only itself and shared code (docs/architecture.md#import-rules).',
  };
}

/** Zones every file follows: features stay apart and never import app/. */
function featureZones(features) {
  return [
    ...features.map(featureZone),
    {
      target: FEATURES,
      from: APP,
      message:
        'Features never import app/ (docs/architecture.md#import-rules).',
    },
  ];
}

const SHARED_ZONE = {
  target: SHARED,
  from: [FEATURES, APP],
  message:
    'Shared code imports no feature and nothing from app/ (docs/architecture.md#import-rules).',
};

/** Shared folders a given shared folder may not import, by folder. */
const SHARED_FOLDER_RULES = {
  lib: ['components', 'hooks', 'config', 'domain'],
  config: ['components', 'hooks', 'lib', 'domain'],
  domain: ['components', 'hooks'],
  hooks: ['components'],
};

/** A shared folder imports only the folders the rules page allows it. */
function sharedFolderZone(folder, forbidden) {
  return {
    target: `${SRC}/${folder}`,
    from: forbidden.map((other) => `${SRC}/${other}`),
    message: `${folder}/ may not import ${forbidden.join('/, ')}/ (docs/architecture.md#shared-folders).`,
  };
}

/** One zone per shared folder, with optional extra imports allowed. */
function sharedFolderZones(allowed = {}) {
  return Object.entries(SHARED_FOLDER_RULES).map(([folder, forbidden]) =>
    sharedFolderZone(
      folder,
      forbidden.filter((other) => !(allowed[folder] ?? []).includes(other)),
    ),
  );
}

/** The import rule over the given zones, as an error. */
function restrictedPaths(zones) {
  return [
    'error',
    { basePath: fileURLToPath(new URL('.', import.meta.url)), zones },
  ];
}

const FEATURE_ZONES = featureZones(listFeatures());

export default [
  {
    files: [`${SRC}/**/*.{ts,tsx}`],
    languageOptions: {
      parser: tsParser,
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    // react-hooks is registered only so existing disable comments name a known
    // rule; none of its rules are switched on, so those comments go unreported.
    plugins: { import: importPlugin, 'react-hooks': reactHooksPlugin },
    settings: {
      'import/resolver': { typescript: { project: './tsconfig.json' } },
    },
    linterOptions: { reportUnusedDisableDirectives: 'off' },
    rules: {
      'import/no-restricted-paths': restrictedPaths([
        ...FEATURE_ZONES,
        SHARED_ZONE,
        ...sharedFolderZones(),
      ]),
    },
  },
  {
    files: SHARED_FEATURE_IMPORT_ALLOWED,
    rules: {
      // Allowed to import features, config/ (for the PWHL team table) and
      // domain/ (for the schedule contract): app/ stays off limits.
      'import/no-restricted-paths': restrictedPaths([
        ...FEATURE_ZONES,
        { ...SHARED_ZONE, from: APP },
        ...sharedFolderZones({ lib: ['config', 'domain'] }),
      ]),
    },
  },
];
