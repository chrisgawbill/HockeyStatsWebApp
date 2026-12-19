/** NHL position codes as fans read them; the forward wings get their usual names. */
const POSITION_NAMES: Record<string, string> = {
  C: 'C',
  L: 'LW',
  R: 'RW',
  D: 'D',
  G: 'G',
};

/** "LW" for `L`, "RW" for `R`; any other code as it is. */
export function formatPositionCode(positionCode: string): string {
  return POSITION_NAMES[positionCode] ?? positionCode;
}
