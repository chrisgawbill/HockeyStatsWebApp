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

function importZones(features) {
  return [
    ...features.map(featureZone),
    {
      target: FEATURES,
      from: APP,
      message:
        'Features never import app/ (docs/architecture.md#import-rules).',
    },
    {
      target: SHARED,
      from: [FEATURES, APP],
      message:
        'Shared code imports no feature and nothing from app/ (docs/architecture.md#import-rules).',
    },
  ];
}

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
      'import/no-restricted-paths': [
        'warn',
        {
          basePath: fileURLToPath(new URL('.', import.meta.url)),
          zones: importZones(listFeatures()),
        },
      ],
    },
  },
];
