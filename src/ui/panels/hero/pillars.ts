/** Die vier Säulen der Werte: Rechnung hinter der Vorschau (ohne DOM) und die gestochenen Teile, aus denen eine Säule steht. */
import type { AttributeId, CharacterSave, ProfileSave } from '../../../contracts/meta';
import { ATTRIBUTE_IDS } from '../../../contracts/meta';
import { statSheet } from '../../../meta/actions';
import { totalAttributes } from '../../../meta/setup';
import { Etch, rect } from '../stations/art/etch';
import { STONE } from '../stations/art/stuffs';
import { GOLD, oval, type Ware } from '../wares/plate';

/** Eine Zeile „vorher → nachher“ */ export interface Change { id: string; label: string; from: string; to: string }
/** Was `n` Punkte auf ein Attribut an den Werten des Helden ändern, so wie die Werteliste sie nennt */
export function pointGain(p: ProfileSave, c: CharacterSave, id: AttributeId, n: number): Change[] {
  const was = statSheet(p, c).slice(1).flatMap((g) => g.rows), now = new Map(statSheet(p, { ...c, attributes: { ...c.attributes, [id]: c.attributes[id] + n } }).flatMap((g) => g.rows).map((r) => [r.id, r.text]));
  return was.filter((r) => now.has(r.id) && now.get(r.id) !== r.text).map((r) => ({ id: r.id, label: r.label, from: r.text, to: now.get(r.id)! }));
}
/** Höhe je Säule in Prozent des Schaftraums: unten das Eigene, darauf der Anteil der Ausrüstung. Die höchste füllt ihn. */
export function heights(c: CharacterSave): Record<AttributeId, { own: number; gear: number; total: number }> {
  const all = totalAttributes(c), top = Math.max(1, ...ATTRIBUTE_IDS.map((a) => all[a]));
  return Object.fromEntries(ATTRIBUTE_IDS.map((a) => { const own = Math.min(c.attributes[a], all[a]); return [a, { own: (own / top) * 100, gear: ((all[a] - own) / top) * 100, total: all[a] }]; })) as Record<AttributeId, { own: number; gear: number; total: number }>;
}

const W = 120, SHAFT = 640, NIGHT: Ware = ['#6d6886', '#332d49'], BRASS: Ware = ['#c79a55', '#6d4a26'];
/** Schaft mit Kanneluren und Fugen; `m` ist der Stein. Er steht auf dem Boden, oben wird abgeschnitten. */
function shaft(m: Ware, bands: boolean): string {
  const p = new Etch(W, SHAFT, 4), step = bands ? 46 : 92; p.part(rect(20, -10, 80, SHAFT + 20), m, 9, 2.6);
  for (const [x, w] of [[33, 5], [48, 6], [66, 6], [83, 5]] as const) p.flat(rect(x, -10, w, SHAFT + 20), '#1a1528').line(`M${x + w + 1.4} -10L${x + w + 1.4} ${SHAFT + 10}`, 1.3, m[0], 0.8);
  for (let y = SHAFT - step; y > 0; y -= step) if (bands) p.part(rect(16, y, 88, 9), GOLD, 3, 2); else p.line(`M20 ${y}C50 ${y + 5} 70 ${y + 5} 100 ${y}`, 2.4).line(`M21 ${y + 3}C50 ${y + 8} 70 ${y + 8} 99 ${y + 3}`, 1.1, m[0], 0.7);
  return p.svg();
}
/** Kopfstück: Wulst und Platte, beim Hauptattribut vergoldet */
function head(m: Ware): string {
  const p = new Etch(W, 44, 4); p.part('M22 44C22 34 12 32 10 20L110 20C108 32 98 34 98 44Z', m, 6, 2.6).part(rect(3, 6, 114, 15), m, 6, 2.6).line('M16 26L104 26', 1.4, m[0], 0.9);
  for (const x of [30, 60, 90]) p.flat(oval(x, 33, 4.4, 3.6), m[1], 1.6); return p.svg();
}
export const PARTS = { own: () => shaft(STONE, false), gear: () => shaft(BRASS, true), head: () => head(NIGHT), lead: () => head(GOLD) };
