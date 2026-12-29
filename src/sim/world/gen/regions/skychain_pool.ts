/**
 * Der endlose Aufstieg: der Vorrat, aus dem der Startwert die Glieder, Ambosse und Rastplätze zieht (free_kit). Die einen stammen aus den Karten der Aufträge, die anderen gibt es nur hier (skychain_alone).
 * Die Funktion geht vor: Erst kommen Umriss, Durchbrüche, Halteringe und Bolzen, dann erst die Einrichtung. Um jeden Ring bleibt Platz für vier, die Mitte bleibt frei für Karren und Lasten.
 */
import { exact } from '../../../../core/exact';
import { TAU, dist, wrapAngle } from '../../../../core/math';
import { sdCircle, type MapCanvas, type Pt } from '../canvas';
import type { Plan } from '../plan';
import { Stage, type RoomCtx } from '../stage';
import { crown, plug, type Piece, type Pool } from './free_kit';
import { CAMPS, FORGES, LINKS, STARTS } from './skychain_alone';
import { rim } from './skychain_kit';
import { STAIRS } from './skychain_stairs';
import type { RoomModule } from './types';
import { WORKS } from './skychain_works';
import { YARDS } from './skychain_yards';

/** Nicht dabei sind Orte mit einem Loch in der Mitte: Dort fände der Karren keine Bahn. */
const ALL = { ...WORKS, ...STAIRS, ...YARDS };
/** Was am Rand liegen bleibt, wo sonst nichts steht */
const HEMS: Parameters<typeof rim>[2][] = [['rubble', null, 'lantern', null], [null, 'crate', null, 'rubble', 'chain_pillar'], ['barrel', null, null, 'chain_link'], ['bridge_rail', null, 'rubble'], [null, 'urn', 'rubble', null, 'lantern']];
type Kind = 'link' | 'forge' | 'rest';
type Rail = { a: Pt; b: Pt };
const beside = (l: Rail | null, q: Pt) => { if (!l) return 99; const dx = l.b.x - l.a.x, dz = l.b.z - l.a.z, t = Math.max(0, Math.min(1, ((q.x - l.a.x) * dx + (q.z - l.a.z) * dz) / (dx * dx + dz * dz))); return dist(q.x, q.z, l.a.x + dx * t, l.a.z + dz * t); };
/** Die Gerade für den Karren (climb/links `track`), so lang wie möglich. Auf ihr steht nichts, und kein Ring oder Bolzen kommt ihr nahe. */
function rail(x: RoomCtx): Rail | null {
  const { c, room: r } = x, from = x.rng.int(0, 35);
  for (const far of [0.74, 0.62, 0.5]) for (let i = 0; i < 36; i++) {
    const a = ((i + from) / 36) * TAU, s = exact.sin(a), k = exact.cos(a), at = (d: number): Pt => ({ x: r.x + s * d + k * 2.6, z: r.z + k * d - s * 2.6 }), len = r.r * far; let free = true;
    for (let d = -len; free && d <= len; d += 0.8) { const q = at(d); free = c.clear(q.x, q.z, 1.4, { lane: true }); }
    if (!free) continue; const l = { a: at(-len), b: at(len) }; c.keep((u, v) => beside(l, { x: u, z: v }) - 1.5, r, r.r + 3, 2); return l;
  }
  return null;
}
/** Halteringe und Bolzen auf Plätzen mit Durchbrüchen: vier Ringe rundum, jeder mit Platz für vier, dazwischen drei Bolzen. Gewählt wird unter allen freien Stellen, darum fehlt nie einer. */
function moor(x: RoomCtx, bolts: boolean) {
  const { c, room: r } = x, way = bolts ? rail(x) : null, off = x.rng.range(0, TAU), set: Pt[] = [], space = (q: Pt, rad: number) => { let all = 0, free = 0; c.each(sdCircle(q.x, q.z, rad), q, rad + 1, 0, (i) => { all++; if (!c.solid[i]) free++; }); return free / all; };
  const best = (want: number, dists: readonly number[], far: number, rate: (q: Pt, a: number, d: number) => number): Pt | null => { let top = -1e9, out: Pt | null = null; for (let k = 0; k < 60; k++) for (const d of dists) { const a = (k / 60) * TAU, q = { x: r.x + exact.sin(a) * d * r.r, z: r.z + exact.cos(a) * d * r.r }; if (x.exits.some((e) => Math.abs(wrapAngle(e - a)) < 0.34) || set.some((o) => dist(o.x, o.z, q.x, q.z) < 3.2) || beside(way, q) < far || !c.clear(q.x, q.z, 0.9, { lane: true })) continue; const v = rate(q, a, d) - Math.abs(wrapAngle(a - want)) * 1.2; if (v > top) { top = v; out = q; } } return out; };
  for (let i = 0; i < 4; i++) { const q = best(off + (i / 4) * TAU, [0.62, 0.56, 0.68, 0.5, 0.74], 2.45, (p, _a, d) => { const f = space(p, 2.7); return (f < 0.72 ? -40 : 0) + f * 4 - Math.abs(d - 0.62) * 3 + Math.min(4, ...set.map((o) => dist(o.x, o.z, p.x, p.z) * 0.5)); }); if (!q || space(q, 2.7) < 0.72) continue; set.push(q); new Stage(c, x.rng, q.x, q.z, 0, r.id).thing('hold_ring', 0, 0, { radius: 0.5 }); c.keep(sdCircle(q.x, q.z, 2.4), q, 4); }
  if (bolts) for (let i = 0; i < 3; i++) { const seek = (far: number) => best(off + 0.6 + (i / 3) * TAU, [0.8, 0.72, 0.88, 0.62, 0.5, 0.42, 0.96], far, (p, _a, d) => (space(p, 1.6) < 0.85 ? -20 : 0) + d * 6 + Math.min(6, ...set.map((o) => dist(o.x, o.z, p.x, p.z)))), q = seek(2.15) ?? seek(0); /* lieber eine kürzere Bahn als ein fehlender Bolzen */ if (!q) continue; set.push(q); new Stage(c, x.rng, q.x, q.z, 0, r.id).thing('chain_bolt', 0, 0, { radius: 1.3, hold: 1.6, data: { n: i } }); }
}
/** `rest` = was an einem Rastplatz vor der Einrichtung kommt: Feuer und Fundstück */
function open(m: RoomModule, kind: Kind, rest?: (x: RoomCtx) => void): RoomModule {
  return { ...m, mark: undefined,
    shape(x) {
      const { c, room: r } = x; if (kind === 'rest') { const s = x.at(x.spots[0]!, r.r - (r.slot === 'start' ? 2.2 : 3.2)); c.keep(sdCircle(s.x, s.z, 2.2), s, 4); } m.shape!(x); plug(c, r); if (kind === 'rest') return;
      moor(x, kind === 'link');
    },
    dress(x) { rest?.(x); m.dress(x); rim(x, kind === 'rest' ? 13 : 15, HEMS[(x.room.id * 3 + (x.room.x & 3)) % HEMS.length]!, 0.8); } };
}
/** Zieht den Ort `Karte.Zeichen` aus den Karten der Aufträge; Bauart ist die Karte */
const p = (list: string, kind: Kind): Piece[] => list.split(' ').map((s) => { const [id, k] = s.split('.') as [string, string], m = ALL[`chain_${id}`]?.rooms[k]; if (!m) throw new Error(`Ort fehlt: ${s}`); return { m: open(m, kind), kin: id }; });
const own = (l: Record<string, RoomModule>, kind: Kind, rest?: (x: RoomCtx) => void): Piece[] => Object.entries(l).map(([k, m]) => ({ m: open(m, kind, rest), kin: k, hero: [[-9, 4], [9, 4]] }));

export const chainPool = (start: (x: RoomCtx) => void, camp: (x: RoomCtx) => void): Pool => ({
  start: own(STARTS, 'rest', start), camp: own(CAMPS, 'rest', camp), secret: [], sides: {},
  fight: [...own(LINKS, 'link'), ...p('tracks.B frauke.A foreman.B foreman.C letters.C nail.A break.C crew.A crew.B rivets.A rivets.B rivets.C worm.A lanterns.A lanterns.C', 'link')],
  key: [...own(FORGES, 'forge'), ...p('frauke.C foreman.E', 'forge')],
});
/** Musste ein Wahrzeichen weichen, steht dort ein anderes */
const CROWNS = [['chain_pillar', 1.8], ['gearwork', 1.5], ['crane', 1.1], ['bell_frame', 1.3], ['drop_hammer', 1.3], ['obelisk', 1.4], ['mast', 1.2]] as const;
export const crownChain = (c: MapCanvas, plan: Plan) => crown(c, plan, CROWNS);
