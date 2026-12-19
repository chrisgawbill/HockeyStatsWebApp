// Fails when ESLint reports more (or fewer) warnings for a rule than the
// committed baseline allows. `--update` rewrites the baseline after a fix.
import { readFileSync, writeFileSync } from 'node:fs';
import { relative } from 'node:path';
import { ESLint } from 'eslint';

const BASELINE_FILE = 'lint-import-baseline.json';
const LINT_TARGET = 'src';

function readBaseline() {
  return JSON.parse(readFileSync(BASELINE_FILE, 'utf8'));
}

function messagesByRule(results, rules) {
  const found = Object.fromEntries(rules.map((rule) => [rule, []]));
  for (const { filePath, messages } of results) {
    for (const { ruleId, line } of messages) {
      if (ruleId in found)
        found[ruleId].push(`${relative(process.cwd(), filePath)}:${line}`);
    }
  }
  return found;
}

function compare(rule, allowed, locations) {
  const count = locations.length;
  if (count > allowed) {
    return `${rule}: ${count} warnings, baseline allows ${allowed}. New violations are among:\n  ${locations.join('\n  ')}`;
  }
  if (count < allowed) {
    return `${rule}: ${count} warnings, below the baseline of ${allowed}. Lower it with: pnpm lint:imports --update`;
  }
  return null;
}

async function main() {
  const baseline = readBaseline();
  const rules = Object.keys(baseline);
  const results = await new ESLint().lintFiles([LINT_TARGET]);
  const found = messagesByRule(results, rules);

  if (process.argv.includes('--update')) {
    const next = Object.fromEntries(
      rules.map((rule) => [rule, found[rule].length]),
    );
    writeFileSync(BASELINE_FILE, `${JSON.stringify(next, null, 2)}\n`);
    console.log(`Baseline updated: ${JSON.stringify(next)}`);
    return;
  }

  const failures = rules
    .map((rule) => compare(rule, baseline[rule], found[rule]))
    .filter(Boolean);
  for (const rule of rules)
    console.log(`${rule}: ${found[rule].length} (baseline ${baseline[rule]})`);
  if (failures.length > 0) {
    console.error(failures.join('\n'));
    process.exitCode = 1;
  }
}

await main();
