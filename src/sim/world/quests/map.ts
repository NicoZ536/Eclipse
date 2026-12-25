/** Aufträge beim Bau der Karte: Zielräume auszeichnen und ihre Objekte setzen. */
import type { QuestSpec } from '../../../contracts/sim';
import { questText, type QuestMark } from '../../../data/chapters';
import { tradeOf } from '../../../data/chapters/folk';
import { COLLIDE, sdCircle, type MapCanvas } from '../gen/canvas';
import type { GenRoom, Plan } from '../gen/plan';
import { endKey, siteOf, type Site } from '../gen/sites';
import type { Stage } from '../gen/stage';
import { placeBeat } from './beatmap';
import { QuestKinds } from './registry';

/** Szenen an den Zielen (./dress). Sie wiegen 10 kB und zählen nur beim Kartenbau: `../generator` meldet sie an, der Titel lädt sie nicht mit (siehe ../maker). */
let dress: ((id: string, s: Stage, n: number) => void) | null = null;
export const setDress = (f: (id: string, s: Stage, n: number) => void) => { dress = f; };
export function questSite(q: QuestSpec): Site { const s = siteOf(q.site); if (!s) throw new Error(`Unbekannter Schauplatz: ${q.site}`); return q.long && s.long ? { ...s, ...s.long } : s; }
/** Nach dem Raumplan: Siegelräume werden gewöhnliche Räume, die Auftragsart bestimmt, was sich absperren lässt. */
export function planQuest(q: QuestSpec, p: Plan, s: Site): GenRoom[] {
  if (q.kind === 'boss') { for (const r of p.rooms) if (r.slot === 'key') r.type = 'combat'; return []; }
  for (const r of p.rooms) { if (r.slot === 'key') r.type = 'combat'; r.lock = false; }
  const marks = s.marks.map((k) => p.byKey[k]!); marks.forEach((r, n) => r.tags.push(`mark:${n}`)); (p.byKey[endKey(q.kind, s)] ?? p.start).tags.push('end'); QuestKinds.get(q.kind).plan?.(marks); return marks;
}
export function placeMark(q: QuestSpec, s: Stage, n: number, /** Der Raum bringt seine Szene um das Ziel selbst mit */ drawn = false) {
  if (!drawn) { if (!dress) throw new Error('Die Szenen der Ziele sind nicht geladen (sim/world/generator).'); dress(q.id, s, n); } // zuerst die Szene: Sie lässt die Mitte frei, das Ziel findet immer Platz
  const text = questText(q.id), m = text?.mark, d = QuestKinds.get(q.kind); if (d.place) d.place(s, m, n, text); else if (m) putMark(s, m, n);
  const folk = tradeOf(q.id); if (folk) for (const i of s.c.interactables) if (i.kind === 'quest') i.data.folk = folk;
  placeBeat(q, siteOf(q.site)!.region, s, n); s.c.keep(sdCircle(s.x, s.z, 2.6), s, 4, 2); // was der Raum danach aufstellt, rückt dem Ziel nicht auf den Leib
}
/** Kronen, die von der Kamera aus über einem Ziel hingen: Höhe des Baums als Strecke am Boden, halbe Breite. */
const CROWN: Partial<Record<string, [number, number]>> = { tree_giant: [8.5, 4.6], tree_pine: [5, 2], tree_twisted: [4, 2.2], tree_dead: [3.6, 1.6], charred_tree: [3.6, 1.6] };
/** Gibt den Blick auf die Ziele frei: Bäume davor sind gefällt, der Stumpf bleibt stehen. */
export function openView(c: MapCanvas) {
  const goals = c.interactables.filter((i) => i.kind === 'quest' || (i.kind === 'beat' && i.data.look));
  for (const p of c.props) {
    const k = CROWN[p.kind]; if (!k) continue;
    if (!goals.some((g) => { const dx = p.x - g.x, dz = p.z - g.z, along = (dx + dz) * Math.SQRT1_2, side = Math.abs(dx - dz) * Math.SQRT1_2; return along > -0.5 && along < k[0] * p.scale && side < k[1] * p.scale + 0.8; })) continue;
    const giant = p.kind === 'tree_giant'; p.kind = 'stump'; p.scale *= giant ? 2 : 1; if (p.collide) p.collide = 0.5 * p.scale;
  }
}
/** Größe, damit man das Ziel auch zwischen anderen Requisiten erkennt */
const SIZE: Partial<Record<QuestMark['look'], number>> = { rune_stone: 1.5, altar: 1.3, gravestone: 1.7, roots: 2.1, mushroom_glow: 1.7, crate: 1.1, cage: 1.2, brazier: 1.4, bookshelf: 1.1, banner_torn: 1.5, rift: 1.2, coffin: 1.3, lantern: 1.3, crystal_violet: 1.3, urn: 1.5, coral: 1.6, weapon_rack: 1.2, crystal_blue: 1.6, sun_link: 0.75, fire_bowl: 0.8, glass_kiln: 0.75, telescope: 1.3 };
/** Das Objekt eines Ziels samt freiem Platz davor. Sein Bild zeichnet das Objekt selbst, die Karte trägt nur den Körper. */
export function putMark(s: Stage, m: QuestMark, n: number, lx = 0, lz = 0) {
  const scale = SIZE[m.look] ?? 1; s.put(m.look, lx, lz, 0, { tall: true, onLane: true, inSolid: true, light: false, hidden: true, variant: 0, scale });
  return s.thing('quest', lx, lz, { radius: Math.max(m.look === 'cage' ? 1.4 : 0.9, (COLLIDE[m.look] ?? 0) * scale + 0.4) /* bis vor den Körper, sonst gälte ein großes Ziel als versperrt und der Raum würde leergeräumt */, prompt: m.prompt, hold: m.hold ?? 1, data: { n, look: m.look, ...(scale !== 1 ? { scale } : {}), ...(m.lit ? { lit: true } : {}), ...(m.open ? { open: true } : {}) } });
}
