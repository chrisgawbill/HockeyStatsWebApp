import { describe, expect, it } from 'vitest';
import type { ClinchScenario } from '@/domain/clinchScenario';
import { describeClinchScenario } from '@/domain/clinchScenarioText';

describe('describeClinchScenario', () => {
  it.each<[ClinchScenario, string]>([
    [{ kind: 'clinched' }, 'Clinched'],
    [
      { kind: 'clinch', teamResult: 'win', rivalResults: [] },
      'Clinch tonight: win',
    ],
    [
      { kind: 'clinch', teamResult: 'point', rivalResults: [] },
      'Clinch tonight: one point',
    ],
    [
      {
        kind: 'clinch',
        teamResult: 'win',
        rivalResults: [{ triCode: 'STL', result: 'loss' }],
      },
      'Clinch tonight: win + STL loss',
    ],
    [
      {
        kind: 'clinch',
        teamResult: 'win',
        rivalResults: [{ triCode: 'STL', result: 'regulation loss' }],
      },
      'Clinch tonight: win + STL regulation loss',
    ],
    [
      {
        kind: 'clinch',
        teamResult: 'point',
        rivalResults: [{ triCode: 'STL', result: 'loss' }],
      },
      'Clinch tonight: one point + STL loss',
    ],
    [
      {
        kind: 'clinch',
        teamResult: 'win',
        rivalResults: [
          { triCode: 'CGY', result: 'regulation loss' },
          { triCode: 'STL', result: 'loss' },
        ],
      },
      'Clinch tonight: win + STL loss + CGY regulation loss',
    ],
    [
      {
        kind: 'clinch',
        teamResult: null,
        rivalResults: [{ triCode: 'STL', result: 'loss' }],
      },
      'Clinch tonight: STL loss',
    ],
    [
      {
        kind: 'clinch',
        teamResult: null,
        rivalResults: [
          { triCode: 'STL', result: 'loss' },
          { triCode: 'CGY', result: 'loss' },
        ],
      },
      'Clinch tonight: STL loss + CGY loss',
    ],
    [{ kind: 'clinch-with-help' }, 'Clinch tonight: needs help'],
    [
      { kind: 'eliminated', teamResult: 'loss' },
      'Eliminated tonight: any loss',
    ],
    [
      { kind: 'eliminated', teamResult: 'regulation loss' },
      'Eliminated tonight: regulation loss',
    ],
    [{ kind: 'could-be-eliminated' }, 'Could be eliminated tonight'],
  ])('words %o as "%s"', (scenario, line) => {
    expect(describeClinchScenario(scenario)).toBe(line);
  });
});
