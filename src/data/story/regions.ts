/** Regionstexte und Bossworte. */
import type { BossId, RegionId } from '../../contracts/ids';
import type { World } from '../../sim/World';
export interface RegionText { /** Ziel, solange Siegel bestehen */ seals: string; sealBroken: string; bossOpen: string; toBoss: string; bossDown: string; leave: string; /** Grundfinsternis 0..1 */ gloom: number }
export const REGION_TEXT: Partial<Record<RegionId, RegionText>> = {
  woods: { seals: 'Löst die Dornensiegel', sealBroken: 'Ein Dornensiegel zerfällt. Eines hält noch.', bossOpen: 'Der Schleier vor der Geweihlichtung reißt.', toBoss: 'Betretet die Geweihlichtung', bossDown: 'Der Wald atmet aus.', leave: 'Kehrt heim oder erkundet den Wald', gloom: 0.25 },
  valtheris: { seals: 'Brecht die Schwursiegel', sealBroken: 'Ein Schwur ist gelöst. Einer bindet noch.', bossOpen: 'Das Königstor steht offen.', toBoss: 'Tretet vor den Wächter', bossDown: 'Valtheris darf endlich schlafen.', leave: 'Kehrt heim oder durchsucht die Ruinen', gloom: 0.35 },
  sanctum: { seals: 'Läutet die versunkenen Glocken', sealBroken: 'Eine Glocke klingt unter Wasser. Eine schweigt noch.', bossOpen: 'Die Flut weicht vor der Orakelkammer.', toBoss: 'Steigt hinab zum Orakel', bossDown: 'Das Wasser wird still.', leave: 'Kehrt heim oder erkundet das Heiligtum', gloom: 0.45 },
  ashlands: { seals: 'Löscht die Schmiedefeuer', sealBroken: 'Ein Feuer erlischt. Eines brennt noch.', bossOpen: 'Die Kette zum Krater fällt.', toBoss: 'Überquert den Krater', bossDown: 'Die Asche sinkt zu Boden.', leave: 'Kehrt heim oder durchstreift die Aschelande', gloom: 0.5 },
  citadel: { seals: 'Zerschlagt die Anker der Finsternis', sealBroken: 'Ein Anker reißt. Einer hält die Nacht noch fest.', bossOpen: 'Das Auge öffnet sich.', toBoss: 'Geht zum Herzen', bossDown: 'Zum ersten Mal seit hundert Jahren: Licht.', leave: 'Kehrt heim, dem Morgen entgegen', gloom: 0.8 },
};
export type BossMoment = 'intro' | 'phase2' | 'phase3' | 'death';
export function bossLine(_w: World, _boss: BossId, _when: BossMoment): string | null { return null; }
