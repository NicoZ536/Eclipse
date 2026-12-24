/** Auftragsarten in der Oberfläche: Name, Zeichen, Ablauf in einem Satz und der besondere Lohn. Der Ablauf selbst steht in data/quests. */
import { REGION_RESOURCE, RESOURCE_NAME, type RegionId, type ResourceId } from '../../contracts/ids';
import type { QuestKind } from '../../contracts/sim';
import type { QuestKeep, QuestText } from './types';

/** Zusätzlicher Lohn: ein Rohstoff, der des Gebiets oder ein guter Fund. Er entscheidet mit, welchen Auftrag man wählt. */
export type QuestGift = 'gold' | 'essence' | 'region' | 'find';
export interface QuestKindText { name: string; icon: string; /** Was zu tun ist und wie es endet */ how: string; gift: QuestGift | null }
export const QUEST_KIND: Record<QuestKind, QuestKindText> = {
  traces: { name: 'Spurensuche', icon: 'eye', how: 'Findet drei Stellen und übersteht den Hinterhalt an der letzten.', gift: 'essence' },
  free: { name: 'Befreiung', icon: 'unlock', how: 'Öffnet drei bewachte Käfige und bringt alle zurück zum Portal.', gift: 'gold' },
  seals: { name: 'Siegel brechen', icon: 'void_rift', how: 'Gewinnt drei Kämpfe hinter verschlossenen Toren und entkommt den Verfolgern.', gift: 'region' },
  hunt: { name: 'Jagd', icon: 'markprey', how: 'Stellt einen starken Gegner, der zweimal vor euch flieht.', gift: 'find' },
  escort: { name: 'Geleit', icon: 'duo', how: 'Geht zu drei Orten und beschützt dort euren Schützling. Bleibt bei ihm, sonst wartet er. Dann bringt ihr ihn zum Portal.', gift: 'gold' },
  hold: { name: 'Feuer halten', icon: 'fire', how: 'Holt Brennholz. Danach verteidigt ihr das Feuer gegen sechs Angriffe und legt Holz nach, wenn es klein wird.', gift: 'essence' },
  salvage: { name: 'Bergung', icon: 'chestbox', how: 'Tragt drei Lasten einzeln zum Karren und wehrt dort den letzten Angriff ab.', gift: 'region' },
  dark: { name: 'Dunkle Stunde', icon: 'shadow', how: 'Schließt bis zu drei Risse. Nach dem ersten dürft ihr heimkehren. Wer bleibt, bekommt mehr Lohn und stärkere Gegner.', gift: 'find' },
  sled: { name: 'Schlittenzug', icon: 'cold', how: 'Zieht einen Schlitten mit Ofen durch den Schnee und schaufelt drei Wehen weg. Nur neben ihm ist es warm.', gift: 'gold' },
  bell: { name: 'Der Glocke nach', icon: 'sp_soulbell', how: 'Führt blinde Leute mit einer Handglocke durch die Unterstadt. Sie folgen nur dem Klang, aber die Gegner hören ihn auch.', gift: 'region' },
  boss: { name: 'Bosskampf', icon: 'crown', how: 'Geht zum Boss des Gebiets und besiegt ihn.', gift: null },
};
/** Name der Art auf der Karte: Nicht jeder Auftrag dieser Art hat ein Feuer. */
export const kindName = (kind: QuestKind, keep?: QuestKeep): string => (kind === 'hold' && keep ? `${keep.short} verteidigen` : QUEST_KIND[kind].name);
/** Ablauf dieses Auftrags. Spuren und Siegel nennen ihr Ziel: Sonst wüsste niemand, wonach er suchen soll, und schlüge vergeblich auf eine Wurzel ein. */
export function howOf(kind: QuestKind, text: Partial<Pick<QuestText, 'goal' | 'then' | 'keep'>> | undefined): string {
  const goal = text?.goal;
  if (kind === 'escort' && goal) return `${goal}. Beschützt euren Schützling an drei Orten und bleibt bei ihm, sonst wartet er. Dann geht es zurück zum Portal.`;
  if (kind === 'traces' && goal) return `${goal}. Es sind drei Stellen, und an der letzten wartet ein Hinterhalt.`;
  if (kind === 'seals' && goal) return `${goal}. Dafür besiegt ihr an drei Orten die Wächter, dann entkommt ihr zum Portal.`;
  if (kind === 'sled' && goal) return `${goal}. Nehmt das Seil und schaufelt drei Schneewehen weg. Warm ist es nur neben dem Ofen auf dem Schlitten.`;
  if (kind === 'bell' && goal) return `${goal}. Wer die Handglocke trägt, läutet beim Laufen. Die Leute folgen dem Klang, aber die Gegner hören ihn auch. Holt drei Gruppen ab und bringt alle zum Portal.`;
  // Nicht überall wird ein Feuer gehalten: Am Tor der Zitadelle ist es ein Schloss, auf dem Marktplatz ein Portal.
  if (kind === 'hold' && goal && text?.keep && !text.keep.fire) return `${goal}. ${text.then ?? 'Haltet durch'}. Es kommen sechs Angriffe. Mit dem Vorrat daneben macht ihr ${text.keep.name.replace(/^D/, 'd')} wieder stark.`;
  return QUEST_KIND[kind].how;
}
/** Name und Zeichen auf der Auftragskarte */
export const signOf = (kind: QuestKind, text: Pick<QuestText, 'keep'> | undefined): { name: string; icon: string } => ({ name: kindName(kind, text?.keep), icon: kind === 'hold' && text?.keep && !text.keep.fire ? 'fortify' : QUEST_KIND[kind].icon });
/** Menge auf dem Gebietslevel `level`, etwa ein Viertel dessen, was ein Lauf sonst einbringt */
export const giftAmount = (g: Exclude<QuestGift, 'find'>, level: number): number => Math.round(g === 'gold' ? 45 + 15 * level : g === 'essence' ? 7 + 2 * level : 4 + 0.6 * level);
export const giftResource = (g: Exclude<QuestGift, 'find'>, r: RegionId): ResourceId => (g !== 'region' ? g : r === 'hub' ? 'gold' : REGION_RESOURCE[r]);
export function giftText(kind: QuestKind, r: RegionId, level: number): string {
  const g = QUEST_KIND[kind].gift; return !g ? 'Beute des Bosses' : g === 'find' ? 'Ein seltener Fund' : `${giftAmount(g, level)} ${RESOURCE_NAME[giftResource(g, r)]}`;
}
