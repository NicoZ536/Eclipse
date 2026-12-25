import type { BoardList } from '../../../meta/actions';

/** Jorids Gruß richtet sich nach dem, was hängt */
export function boardWord(l: Pick<BoardList, 'links' | 'hunts' | 'last'>): string {
  const on = l.hunts.find((x) => x.picked); if (l.last.picked) return 'Dann treffen wir uns im Wald. Ich gehe vor.';
  if (l.links >= 11 && !l.last.done) return 'Elf Glieder! Ein Zettel ist noch da. Den habe ich für mich selbst geschrieben.';
  if (on) return `${on.def.name.split(',')[0]} also. Lies vorher meinen Rat!`; if (l.links >= 11) return 'Kein Zettel mehr übrig. Wer noch einmal jagen will, darf das gern.'; return l.links ? 'Wieder ein Gesicht weniger. Wen nehmt ihr als Nächstes?' : 'Sucht euch ein Gesicht aus. Ich weiß, worauf ihr achten müsst.';
}
