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
 * left it as is (gap 8, 2026-12-19; ticket ARCH-03).
 */
const SHARED_FEATURE_IMPORT_ALLOWED = [
  `${SRC}/lib/pwhlMock.ts`,
  `${SRC}/lib/pwhlMock.test.ts`,
];

/** Every folder under src/features, read when the config loads. */
function listFeatures() {
  const featuresDir = fileURLToPath(new URL(FEATURES, import.meta.url));
  return readdirSync(featuresDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
}

/** A feature imports no other feature. */
function featureZone(feature) {
  return {
    target: `${FEATURES}/${feature}`,
    from: FEATURES,
    except: [`./${feature}`],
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

/** The import rule over the given zones, as a warning. */
function restrictedPaths(zones) {
  return [
    'warn',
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
      ]),
    },
  },
  {
    files: SHARED_FEATURE_IMPORT_ALLOWED,
    rules: {
      // Allowed to import features only: app/ stays off limits.
      'import/no-restricted-paths': restrictedPaths([
        ...FEATURE_ZONES,
        { ...SHARED_ZONE, from: APP },
      ]),
    },
  },
];
