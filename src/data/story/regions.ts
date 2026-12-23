/** Regionstexte und Bossworte. */
import type { BossId, RegionId } from '../../contracts/ids';
import type { World } from '../../sim/World';
import { hash2, hashString } from '../../core/rng';
import { storyOf } from '../../sim/world/api';
import { isGroup } from '../../sim/party';
import { BOSS_LINES } from './bossLines';
export interface RegionText { /** Ziel, solange Siegel bestehen */ seals: string; sealBroken: string; bossOpen: string; toBoss: string; bossDown: string; leave: string; /** Grundfinsternis 0..1 */ gloom: number }
export const REGION_TEXT: Partial<Record<RegionId, RegionText>> = {
  woods: { seals: 'Löst die Dornensiegel', sealBroken: 'Ein Dornensiegel ist zerfallen. Eines hält noch.', bossOpen: 'Der Weg zur Geweihlichtung ist frei.', toBoss: 'Betretet die Geweihlichtung', bossDown: 'Der Nebel hebt sich. Es gibt wieder Wege.', leave: 'Kehrt heim oder erkundet den Wald', gloom: 0.25 },
  valtheris: { seals: 'Brecht die Schwursiegel', sealBroken: 'Ein Schwursiegel ist gebrochen. Eines hält noch.', bossOpen: 'Das Königstor steht offen.', toBoss: 'Tretet vor den Wächter', bossDown: 'Am Königstor steht niemand mehr.', leave: 'Kehrt heim oder durchsucht die Ruinen', gloom: 0.35 },
  sanctum: { seals: 'Läutet die versunkenen Glocken', sealBroken: 'Eine Glocke läutet unter Wasser. Eine fehlt noch.', bossOpen: 'Der Weg zur Orakelkammer ist frei.', toBoss: 'Steigt hinab zum Orakel', bossDown: 'Das Wasser wird still.', leave: 'Kehrt heim oder erkundet das Heiligtum', gloom: 0.45 },
  ashlands: { seals: 'Löscht die Schmiedefeuer', sealBroken: 'Ein Schmiedefeuer ist aus. Eines brennt noch.', bossOpen: 'Der Weg zum Krater ist frei.', toBoss: 'Überquert den Krater', bossDown: 'Die Asche sinkt zu Boden.', leave: 'Kehrt heim oder durchstreift die Aschelande', gloom: 0.5 },
  citadel: { seals: 'Zerschlagt die Anker der Finsternis', sealBroken: 'Ein Anker ist zerschlagen. Einer hält noch.', bossOpen: 'Das Auge öffnet sich.', toBoss: 'Geht zum Herzen', bossDown: 'Zwischen den Fingern kommt Licht hindurch.', leave: 'Kehrt heim, es wird Morgen', gloom: 0.8 },
  frostcrown: { seals: 'Zerschlagt die Eisschlösser', sealBroken: 'Ein Eisschloss ist zersprungen. Eines hält noch.', bossOpen: 'Das Tor zum Schlittenhof ist frei.', toBoss: 'Betretet den Schlittenhof', bossDown: 'Der Wind legt sich.', leave: 'Kehrt heim oder durchsucht die Burg', gloom: 0.3 },
};
export type BossMoment = 'intro' | 'phase2' | 'phase3' | 'death';
/** Bosswort zum Kampfmoment. Wählt über den Kartenstartwert, damit der Zufallsstrom der Simulation unberührt bleibt. */
export function bossLine(w: World, boss: BossId, when: BossMoment): string | null {
  const lines = BOSS_LINES[boss]; if (!lines) return null;
  const players = w.players, known = players.length > 0 && players.every((p) => storyOf(w, p.id).has(`boss_${boss}`));
  const kind = known ? 'again' : 'first', list = (isGroup(w) ? lines.group?.[kind]?.[when] : undefined) ?? lines[kind][when];
  return list[hash2(w.state.run.seed, hashString(`${boss}:${when}`)) % list.length] ?? null;
}
