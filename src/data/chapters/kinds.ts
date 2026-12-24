/** Auftragsarten in der Oberfläche: Name, Zeichen, Ablauf in einem Satz und der besondere Lohn. Der Ablauf selbst steht in data/quests. */
import { REGION_RESOURCE, RESOURCE_NAME, type RegionId, type ResourceId } from '../../contracts/ids';
import type { QuestKind } from '../../contracts/sim';

/** Zusätzlicher Lohn: ein Rohstoff, der des Gebiets oder ein guter Fund. Er entscheidet mit, welchen Auftrag man wählt. */
export type QuestGift = 'gold' | 'essence' | 'region' | 'find';
export interface QuestKindText { name: string; icon: string; /** Was zu tun ist und wie es endet */ how: string; gift: QuestGift | null }
export const QUEST_KIND: Record<QuestKind, QuestKindText> = {
  traces: { name: 'Spurensuche', icon: 'eye', how: 'Findet drei Stellen und übersteht den Hinterhalt an der letzten.', gift: 'essence' },
  free: { name: 'Befreiung', icon: 'unlock', how: 'Öffnet drei bewachte Käfige und bringt alle zurück zum Portal.', gift: 'gold' },
  seals: { name: 'Siegel brechen', icon: 'void_rift', how: 'Gewinnt drei Kämpfe hinter verschlossenen Toren und entkommt den Verfolgern.', gift: 'region' },
  hunt: { name: 'Jagd', icon: 'markprey', how: 'Stellt einen starken Gegner, der zweimal vor euch flieht.', gift: 'find' },
  escort: { name: 'Geleit', icon: 'duo', how: 'Begleitet jemanden an drei Orte und bringt ihn heil zurück zum Portal.', gift: 'gold' },
  hold: { name: 'Verteidigung', icon: 'fire', how: 'Holt Vorrat von zwei Stellen und verteidigt dann einen Ort gegen sechs Wellen.', gift: 'essence' },
  salvage: { name: 'Bergung', icon: 'chestbox', how: 'Tragt drei Lasten einzeln zum Karren und wehrt dort den letzten Angriff ab.', gift: 'region' },
  dark: { name: 'Dunkle Stunde', icon: 'shadow', how: 'Schließt bis zu drei Risse. Nach dem ersten dürft ihr heimkehren, für alle drei gibt es mehr Lohn.', gift: 'find' },
  boss: { name: 'Bosskampf', icon: 'crown', how: 'Geht zum Boss des Gebiets und besiegt ihn.', gift: null },
};
/** Ablauf dieses Auftrags. Spuren und Siegel nennen ihr Ziel: Sonst wüsste niemand, wonach er suchen soll, und schlüge vergeblich auf eine Wurzel ein. */
export function howOf(kind: QuestKind, goal: string | undefined): string {
  if (kind === 'traces' && goal) return `${goal}. Es sind drei Stellen, und an der letzten wartet ein Hinterhalt.`;
  if (kind === 'seals' && goal) return `${goal}. Dafür besiegt ihr an drei Orten die Wächter, dann entkommt ihr zum Portal.`;
  return QUEST_KIND[kind].how;
}
/** Menge auf dem Gebietslevel `level`, etwa ein Viertel dessen, was ein Lauf sonst einbringt */
export const giftAmount = (g: Exclude<QuestGift, 'find'>, level: number): number => Math.round(g === 'gold' ? 45 + 15 * level : g === 'essence' ? 7 + 2 * level : 4 + 0.6 * level);
export const giftResource = (g: Exclude<QuestGift, 'find'>, r: RegionId): ResourceId => (g !== 'region' ? g : r === 'hub' ? 'gold' : REGION_RESOURCE[r]);
export function giftText(kind: QuestKind, r: RegionId, level: number): string {
  const g = QUEST_KIND[kind].gift; return !g ? 'Beute des Bosses' : g === 'find' ? 'Ein seltener Fund' : `${giftAmount(g, level)} ${RESOURCE_NAME[giftResource(g, r)]}`;
}
