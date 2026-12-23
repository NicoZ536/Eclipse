/** Aufträge beim Bau der Karte: Zielräume auszeichnen und ihre Objekte setzen. */
import type { QuestSpec } from '../../../contracts/sim';
import { questText, type QuestMark } from '../../../data/chapters';
import type { GenRoom, Plan } from '../gen/plan';
import { siteOf, type Site } from '../gen/sites';
import type { Stage } from '../gen/stage';
import { QuestKinds } from './registry';

export function questSite(q: QuestSpec): Site { const s = siteOf(q.site); if (!s) throw new Error(`Unbekannter Schauplatz: ${q.site}`); return q.long && s.long ? { ...s, ...s.long } : s; }
/** Nach dem Raumplan: Siegelräume werden gewöhnliche Räume, die Auftragsart bestimmt, was sich absperren lässt. */
export function planQuest(q: QuestSpec, p: Plan, s: Site): GenRoom[] {
  if (q.kind === 'boss') { for (const r of p.rooms) if (r.slot === 'key') r.type = 'combat'; return []; }
  for (const r of p.rooms) { if (r.slot === 'key') r.type = 'combat'; r.lock = false; }
  const marks = s.marks.map((k) => p.byKey[k]!); marks.forEach((r, n) => r.tags.push(`mark:${n}`)); (p.byKey[s.end] ?? p.start).tags.push('end'); QuestKinds.get(q.kind).plan?.(marks); return marks;
}
export function placeMark(q: QuestSpec, s: Stage, n: number) {
  const m = questText(q.id)?.mark, d = QuestKinds.get(q.kind); if (d.place) d.place(s, m, n); else if (m) putMark(s, m, n);
}
/** Größe, damit man das Ziel auch zwischen anderen Requisiten erkennt */
const SIZE: Partial<Record<QuestMark['look'], number>> = { rune_stone: 1.5, altar: 1.3, gravestone: 1.7, roots: 1.5, mushroom_glow: 1.7, crate: 1.1, cage: 1.4, brazier: 1.4, bookshelf: 1.1, banner_torn: 1.5, rift: 1.2, coffin: 1.3, lantern: 1.3, crystal_violet: 1.3, urn: 1.5, coral: 1.6, weapon_rack: 1.2, crystal_blue: 1.6 };
/** Das Objekt eines Ziels samt freiem Platz davor. Sein Bild zeichnet das Objekt selbst, die Karte trägt nur den Körper. */
export function putMark(s: Stage, m: QuestMark, n: number, lx = 0, lz = 0) {
  const scale = SIZE[m.look] ?? 1; s.put(m.look, lx, lz, 0, { tall: true, onLane: true, inSolid: true, light: false, hidden: true, variant: 0, scale });
  return s.thing('quest', lx, lz, { radius: m.look === 'cage' ? 1.4 : 0.9, prompt: m.prompt, hold: m.hold ?? 1, data: { n, look: m.look, ...(scale !== 1 ? { scale } : {}), ...(m.lit ? { lit: true } : {}), ...(m.open ? { open: true } : {}) } });
}
