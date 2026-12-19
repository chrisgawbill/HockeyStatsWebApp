import type {
  ClinchScenario,
  LossResult,
  RivalCondition,
  TeamClinchResult,
} from '@/domain/clinchScenario';

/** Every word of the clinch-scenario strip, kept in one place. */
export const CLINCH_SCENARIO_WORDING = {
  clinched: 'Clinched',
  clinchTonight: 'Clinch tonight',
  needsHelp: 'needs help',
  eliminatedTonight: 'Eliminated tonight',
  couldBeEliminated: 'Could be eliminated tonight',
  conditionJoiner: ' + ',
  teamResults: {
    win: 'win',
    point: 'one point',
  } satisfies Record<TeamClinchResult, string>,
  teamLosses: {
    loss: 'any loss',
    'regulation loss': 'regulation loss',
  } satisfies Record<LossResult, string>,
  rivalLosses: {
    loss: 'loss',
    'regulation loss': 'regulation loss',
  } satisfies Record<LossResult, string>,
} as const;

const RIVAL_LOSS_ORDER: readonly LossResult[] = ['loss', 'regulation loss'];

/** "STL loss": one rival result the team needs. */
function describeRivalCondition({ triCode, result }: RivalCondition): string {
  return `${triCode} ${CLINCH_SCENARIO_WORDING.rivalLosses[result]}`;
}

/** The strip's line for a clinch scenario, e.g. "Clinch tonight: win + STL loss". */
export function describeClinchScenario(scenario: ClinchScenario): string {
  const wording = CLINCH_SCENARIO_WORDING;
  switch (scenario.kind) {
    case 'clinched':
      return wording.clinched;
    case 'clinch': {
      const rivalConditions = [...scenario.rivalResults]
        .sort(
          (first, second) =>
            RIVAL_LOSS_ORDER.indexOf(first.result) -
            RIVAL_LOSS_ORDER.indexOf(second.result),
        )
        .map(describeRivalCondition);
      const conditions = scenario.teamResult
        ? [wording.teamResults[scenario.teamResult], ...rivalConditions]
        : rivalConditions;
      return `${wording.clinchTonight}: ${conditions.join(wording.conditionJoiner)}`;
    }
    case 'clinch-with-help':
      return `${wording.clinchTonight}: ${wording.needsHelp}`;
    case 'eliminated':
      return `${wording.eliminatedTonight}: ${wording.teamLosses[scenario.teamResult]}`;
    case 'could-be-eliminated':
      return wording.couldBeEliminated;
  }
}
