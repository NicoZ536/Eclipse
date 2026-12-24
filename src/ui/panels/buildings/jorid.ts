import type { BoardList } from '../../../meta/actions';

/** Jorids Gruß richtet sich nach dem, was hängt */
export function boardWord(l: Pick<BoardList, 'links' | 'hunts'>): string {
  const on = l.hunts.find((x) => x.picked); if (l.links >= 11) return 'Elf Nägel, elf Siegel. Wer noch einmal jagen will, darf das gern.';
  if (on) return `${on.def.name.split(',')[0]} also. Lies vorher meinen Rat!`; return l.links ? 'Wieder ein Gesicht weniger. Wen nehmt ihr als Nächstes?' : 'Sucht euch ein Gesicht aus. Ich weiß, worauf ihr achten müsst.';
}
