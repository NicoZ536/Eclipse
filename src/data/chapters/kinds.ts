/** Auftragsarten in der Oberfläche: Name, Zeichen, Ablauf in einem Satz und der besondere Lohn. Der Ablauf selbst steht in data/quests. */
import { REGION_RESOURCE, RESOURCE_NAME, type RegionId, type ResourceId } from '../../contracts/ids';
import type { QuestKind } from '../../contracts/sim';
import type { QuestKeep, QuestText } from './types';

/** Zusätzlicher Lohn: ein Rohstoff, der des Gebiets oder ein guter Fund. Er entscheidet mit, welchen Auftrag man wählt. */
export type QuestGift = 'gold' | 'essence' | 'region' | 'find';
export interface QuestKindText { name: string; icon: string; /** Was zu tun ist und wie es endet */ how: string; gift: QuestGift | null }
export const QUEST_KIND: Record<QuestKind, QuestKindText> = {
  traces: { name: 'Spurensuche', icon: 'eye', how: 'Folgt der Spur am Boden zu drei Stellen und übersteht den Hinterhalt an der letzten.', gift: 'essence' },
  free: { name: 'Befreiung', icon: 'unlock', how: 'Öffnet drei bewachte Käfige. Die Befreiten helfen euch und gehen mit bis zum Ausgang.', gift: 'gold' },
  seals: { name: 'Siegel brechen', icon: 'void_rift', how: 'Brecht drei Siegel, jedes ist anders geschützt. Danach entkommt ihr den Verfolgern nach vorn.', gift: 'region' },
  hunt: { name: 'Jagd', icon: 'markprey', how: 'Stellt einen starken Gegner. Er flieht zweimal, dann folgt ihr seiner Spur.', gift: 'find' },
  escort: { name: 'Geleit', icon: 'duo', how: 'Euer Schützling geht voraus zu drei Orten. Beschützt ihn dort und bringt ihn dann zum Ausgang.', gift: 'gold' },
  hold: { name: 'Feuer halten', icon: 'fire', how: 'Holt Brennholz. Danach verteidigt ihr das Feuer gegen sechs Angriffe und legt Holz nach, wenn es klein wird.', gift: 'essence' },
  salvage: { name: 'Bergung', icon: 'chestbox', how: 'Der Wagen fährt mit. Ladet unterwegs drei Lasten auf und verteidigt ihn am Ende.', gift: 'region' },
  dark: { name: 'Dunkle Stunde', icon: 'shadow', how: 'Schließt bis zu drei Risse. Nach dem ersten dürft ihr heimkehren. Wer bleibt, bekommt mehr Lohn und stärkere Gegner.', gift: 'find' },
  light: { name: 'Licht fangen', icon: 'sp_mirror', how: 'Füllt drei Spiegel mit Turmlicht. Mit der Kurbel holt ihr den Strahl, und kein Gegner darf vor dem Spiegel stehen.', gift: 'region' },
  pilot: { name: 'Lotsenfahrt', icon: 'anchor', how: 'Rudert von Insel zu Insel, holt drei Boote ans Seil und wehrt im Hafen den letzten Angriff ab. Stoßt ihr hart an, reißt das letzte Boot los und muss erst wieder aufholen.', gift: 'gold' },
  sled: { name: 'Schlittenzug', icon: 'cold', how: 'Zieht einen Schlitten mit Ofen durch den Schnee und schaufelt drei Wehen weg. Nur neben ihm ist es warm.', gift: 'gold' },
  bell: { name: 'Der Glocke nach', icon: 'sp_soulbell', how: 'Führt blinde Leute mit einer Handglocke. Sie folgen nur dem Klang, aber die Gegner hören ihn auch.', gift: 'region' },
  dawn: { name: 'Morgenzug', icon: 'daylit', how: 'Geht mit einer Laterne durch das dunkle Tal und holt drei Verlorene ab. Sie geht nur weiter, solange ihr in ihrem Licht steht.', gift: 'essence' },
  door: { name: 'Vereiste Tür', icon: 'ice', how: 'Schafft auf dem Weg drei Ziele und taut dann mit Linns Laterne die Tür auf. Dahinter wartet ein Wärter in einem Raum mit eigener Regel.', gift: 'find' },
  captain: { name: 'Hauptmannsjagd', icon: 'markprey', how: 'Lest zwei Spuren und stürmt das Lager. Von dort flieht eure Beute, und ihr stellt sie in ihrem Versteck.', gift: null },
  own: { name: 'Auftrag', icon: 'flag', how: 'Erfüllt die Schritte der Reihe nach. Oben im Bild steht immer, was gerade zu tun ist.', gift: null },
  boss: { name: 'Bosskampf', icon: 'crown', how: 'Geht zum Boss des Gebiets und besiegt ihn.', gift: null },
};
/** Name der Art auf der Karte: Nicht jeder Auftrag dieser Art hat ein Feuer. */
export const kindName = (kind: QuestKind, keep?: QuestKeep): string => (kind === 'hold' && keep ? `${keep.short} verteidigen` : QUEST_KIND[kind].name);
const COUNT: Record<number, string> = { 3: 'drei', 4: 'vier', 5: 'fünf', 6: 'sechs' };
/** Ablauf dieses Auftrags. Spuren und Siegel nennen ihr Ziel: Sonst wüsste niemand, wonach er suchen soll, und schlüge vergeblich auf eine Wurzel ein. */
export function howOf(kind: QuestKind, text: Partial<Pick<QuestText, 'goal' | 'then' | 'keep' | 'how'>> | undefined): string {
  if (text?.how) return text.how;
  const goal = text?.goal;
  if (kind === 'door' && goal) return `${goal} und taut dann mit Linns Laterne die Tür auf. Dahinter wartet ein Wärter in einem Raum mit eigener Regel.`;
  if (kind === 'escort' && goal) return `${goal}. Euer Schützling geht voraus. Beschützt ihn an drei Orten und bringt ihn dann zum Ausgang.`;
  if (kind === 'traces' && goal) return `${goal}. Folgt der Spur zu drei Stellen, an der letzten wartet ein Hinterhalt.`;
  if (kind === 'seals' && goal) return `${goal}. Jeder der drei Orte ist anders geschützt. Danach entkommt ihr nach vorn zum Portal.`;
  if (kind === 'sled' && goal) return `${goal}. Nehmt das Seil und schaufelt drei Schneewehen weg. Warm ist es nur neben dem Ofen auf dem Schlitten.`;
  if (kind === 'dawn' && goal) return `${goal}. Bleibt im Licht der Laterne, sonst geht es nicht weiter. An drei Orten wartet jemand unter einem großen Tuch.`;
  if (kind === 'bell' && goal) return `${goal}. Wer die Handglocke trägt, läutet beim Laufen, und die Leute folgen dem Klang. Die Gegner hören ihn leider auch. Bleibt ihr stehen, warten alle.`;
  // Nicht überall wird ein Feuer gehalten: Am Tor der Zitadelle ist es ein Schloss, auf dem Marktplatz ein Portal.
  if (kind === 'hold' && goal && text?.keep && !text.keep.fire) return `${goal}. ${text.then ?? 'Haltet durch'}. Es kommen ${COUNT[text.keep.waves ?? 6]} Angriffe. Mit dem Vorrat daneben macht ihr ${text.keep.name.replace(/^D/, 'd')} wieder stark.`;
  if (kind === 'hold' && goal && text?.keep) return `${goal}. ${text.then ?? 'Haltet durch'}. Es kommen ${COUNT[text.keep.waves ?? 6]} Angriffe. Legt Holz nach, wenn das Feuer klein wird.`;
  return QUEST_KIND[kind].how;
}
/** Name und Zeichen auf der Auftragskarte */
export const signOf = (kind: QuestKind, text: Pick<QuestText, 'keep'> | undefined): { name: string; icon: string } => ({ name: kindName(kind, text?.keep), icon: kind === 'hold' && text?.keep && !text.keep.fire ? 'fortify' : QUEST_KIND[kind].icon });
/** Menge auf dem Gebietslevel `level`, etwa ein Viertel dessen, was ein Lauf sonst einbringt */
export const giftAmount = (g: Exclude<QuestGift, 'find'>, level: number): number => Math.round(g === 'gold' ? 45 + 15 * level : g === 'essence' ? 7 + 2 * level : 4 + 0.6 * level);
export const giftResource = (g: Exclude<QuestGift, 'find'>, r: RegionId): ResourceId => (g !== 'region' ? g : r === 'hub' ? 'gold' : REGION_RESOURCE[r]);
export function giftText(kind: QuestKind, r: RegionId, level: number): string {
  const g = QUEST_KIND[kind].gift; return !g ? (kind === 'captain' ? 'Ein Kettenglied' : 'Beute des Bosses') : g === 'find' ? 'Ein seltener Fund' : `${giftAmount(g, level)} ${RESOURCE_NAME[giftResource(g, r)]}`;
}
