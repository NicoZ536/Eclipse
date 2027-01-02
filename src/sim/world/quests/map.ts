/** Aufträge beim Bau der Karte: Zielräume auszeichnen und ihre Objekte setzen. */
import type { QuestSpec } from '../../../contracts/sim';
import { questText, rootQuest } from '../../../data/chapters';
import { tradeOf } from '../../../data/chapters/folk';
import type { After } from '../../../data/quests/afterKinds';
import { sdCircle, type MapCanvas } from '../gen/canvas';
import type { GenRoom, Plan } from '../gen/plan';
import { endKey, siteOf, type Site } from '../gen/sites';
import type { Stage } from '../gen/stage';
import { placeBeat } from './beatmap';
import { putMark } from './mark';
import { optsOf } from './beats';
import { QuestKinds } from './registry';

/** Szenen an den Zielen (./dress). Sie wiegen 10 kB und zählen nur beim Kartenbau: `../gen/parts/map_sections` meldet sie an, der Titel lädt sie nicht mit (siehe ../maker). */
let dress: ((id: string, s: Stage, n: number) => void) | null = null;
/** Was von den Zielen bleibt (data/quests/after), kommt mit demselben Teil */ let afterOf: ((quest: string, kind: string, n: number) => After | undefined) | null = null;
export const setDress = (f: (id: string, s: Stage, n: number) => void, left: typeof afterOf, trails: typeof questTrails, ways: typeof beatWays) => { dress = f; afterOf = left; questTrails = trails; beatWays = ways; };
/** Tore der Abläufe (./trails), aus demselben Teil */ export let beatWays: (q: QuestSpec, region: string, c: MapCanvas, plan: Plan, marks: GenRoom[], end: GenRoom) => void = () => { throw new Error('Die Tore der Abläufe sind nicht geladen (sim/world/gen/parts/map_sections).'); };
/** Spuren von Ziel zu Ziel, ebenso */ export let questTrails: (q: QuestSpec, c: MapCanvas, plan: Plan, marks: GenRoom[]) => void = () => { throw new Error('Die Spuren sind nicht geladen (sim/world/gen/parts/map_sections).'); };
export function questSite(q: QuestSpec): Site { const s = siteOf(q.site); if (!s) throw new Error(`Unbekannter Schauplatz: ${q.site}`); return q.long && s.long ? { ...s, ...s.long } : s; }
/** Nach dem Raumplan: Siegelräume werden gewöhnliche Räume, die Auftragsart bestimmt, was sich absperren lässt. */
export function planQuest(q: QuestSpec, p: Plan, s: Site): GenRoom[] {
  if (q.kind === 'boss') { for (const r of p.rooms) if (r.slot === 'key') r.type = 'combat'; return []; }
  for (const r of p.rooms) { if (r.slot === 'key') r.type = 'combat'; r.lock = false; }
  const marks = s.marks.map((k) => p.byKey[k]!); marks.forEach((r, n) => r.tags.push(`mark:${n}`)); (p.byKey[endKey(q.kind, s)] ?? p.start).tags.push('end'); QuestKinds.get(q.kind).plan?.(marks); return marks;
}
export function placeMark(q: QuestSpec, s: Stage, n: number, /** Der Raum bringt seine Szene um das Ziel selbst mit */ drawn = false) {
  if (!drawn) { if (!dress) throw new Error('Die Szenen der Ziele sind nicht geladen (sim/world/gen/parts/map_sections).'); dress(rootQuest(q.id), s, n); } // zuerst die Szene: Sie lässt die Mitte frei, das Ziel findet immer Platz
  const text = questText(q.id), own = optsOf(q, n).target, m = text?.mark && own ? { ...text.mark, look: own } : text?.mark, d = QuestKinds.get(q.kind); if (d.place) d.place(s, m, n, text); else if (m) putMark(s, m, n);
  if (!afterOf) throw new Error('Was von den Zielen bleibt, ist nicht geladen (sim/world/gen/parts/map_sections).'); const left = m?.lit ? undefined : afterOf(rootQuest(q.id), q.kind, n), after = own === 'cellar_door' ? 'open' : own && left !== 'out' /* ein anderes Ding endet anders, aber auch eine andere Laterne geht aus */ ? undefined : left; if (after) for (const i of s.c.interactables) if (i.kind === 'quest' && i.data.n === n) i.data.after = after; const { cover, form } = optsOf(q, n); if (cover || form !== undefined) for (const i of s.c.interactables) if (i.kind === 'quest' && i.data.n === n) { if (cover === 'heat') i.data.hot = 3; else if (cover) i.data.cover = cover; if (form !== undefined) i.data.form = form; }
  const folk = tradeOf(rootQuest(q.id)); if (folk) for (const i of s.c.interactables) if (i.kind === 'quest') i.data.folk = folk;
  const site = siteOf(q.site)!; placeBeat(q, site.region, s, n, site.layout?.tower); s.c.keep(sdCircle(s.x, s.z, 2.6), s, 4, 2); // was der Raum danach aufstellt, rückt dem Ziel nicht auf den Leib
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
