import { describe, expect, it } from 'vitest';
import { getInjuryIconKind } from '@/domain/injuryIcon';

describe('getInjuryIconKind', () => {
  it.each([
    ['Illness', 'illness'],
    ['flu', 'illness'],
    ['Concussion', 'head'],
    ['Head', 'head'],
    ['Upper Body', 'upperBody'],
    ['upper-body', 'upperBody'],
    ['Lower Body', 'lowerBody'],
    ['Knee', 'lowerBody'],
    ['Ankle sprain', 'lowerBody'],
    ['Groin', 'lowerBody'],
    ['Shoulder', 'arm'],
    ['Broken finger', 'arm'],
    ['Eye', 'face'],
    ['Dental', 'face'],
    ['Back', 'upperBody'],
    ['Lower back', 'upperBody'],
    ['Ribs', 'upperBody'],
    ['Personal', 'personal'],
    ['Family matter', 'personal'],
    ['Rest', 'rest'],
    ['Undisclosed', 'general'],
    ['Skill work', 'general'],
  ])('%s reads as %s', (text, kind) => {
    expect(getInjuryIconKind(text)).toBe(kind);
  });

  it('has no icon without wording', () => {
    expect(getInjuryIconKind(null)).toBeNull();
    expect(getInjuryIconKind('  ')).toBeNull();
  });
});
