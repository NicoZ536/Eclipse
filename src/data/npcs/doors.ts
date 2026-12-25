/** Alltagszeilen der Bewohner zu den vereisten Türen: Vermutungen, sobald man eine gesehen hat, und danach, wo man suchen muss. */
import { DOORS_READY } from '../stages';
import { BOSS_FLAG as B, type NpcDef, type TalkLine } from '../story/types';

const seen = { needs: ['door_near'], until: B.nurse };
const LINES: Record<string, TalkLine[]> = {
  ysolde: [{ ...seen, tone: 'think', text: 'Eine zugefrorene Tür mit Licht dahinter? So dickes Eis gab es zuletzt vor hundert Jahren. Gewöhnliches Feuer taut das nicht. Ich suche in meinen Büchern nach einem Rat!' }],
  maera: [{ ...seen, tone: 'think', text: 'Ihr habt eine vereiste Tür gefunden? Von dort ist nie eine Seele zu mir gekommen. Das ist ein gutes Zeichen: Wer dahinter ist, lebt noch.' }],
  veyra: [{ needs: ['talk_veyra_doors'], until: ['door_freed', 'chapter_doors'], tone: 'neutral', text: 'Vereiste Türen gibt es in den Wäldern, in Valtheris, im Heiligtum und in den Aschelanden. Am Portal seht ihr, welche noch zu sind.' }],
};
export const withDoors = (n: NpcDef): NpcDef => (DOORS_READY && LINES[n.id] ? { ...n, idle: [...n.idle, ...LINES[n.id]!] } : n);
