/** Land im Morgen: Raumformen und alles, was sich öffnen lässt – Tücher auf der Fläche, Läden an Wänden und Häusern. Licht fällt in Blickrichtung (`rot`). */
import { TAU, clamp, dist, wrapAngle } from '../../../../core/math';
import type { PropPlacement } from '../../../../contracts/sim';
import { bodiesOf, bodyDist } from '../../../colliders';
import { BACK, GROUND, SOLID, sdBox, sdCircle, type MapCanvas, type Pt } from '../canvas';
import type { GenLink } from '../plan';
import { Stage, type RoomCtx } from '../stage';
import { around, beyond, mouths } from './frostcrown_scenes';

const G = GROUND;
export const CLOTH = { prompt: 'Tuch herunterreißen', hold: 0.8, radius: 0.9, state: 0 } as const, SHUTTER = { prompt: 'Laden öffnen', hold: 0.5, radius: 0.9, state: 0 } as const;
/** So weit vor dem Laden steht, wer ihn öffnet */ const STEP = 1.25;
export const isCover = (i: { kind: string }) => i.kind === 'sun_cloth' || i.kind === 'sun_shutter';
const apart = (a: number, b: number) => Math.abs(wrapAngle(a - b));
/** Höchstens so weit vorn im Bild, dass eine Wand die Bühne nicht verdeckt */ const behind = (a: number) => Math.cos(a - BACK) > -0.3;
/** Mitte der hellen Fläche, für den Abstand der Plätze untereinander */
const glow = (i: { kind: string; x: number; z: number; rot: number }): Pt => (i.kind === 'sun_cloth' ? i : { x: i.x + Math.sin(i.rot) * 6, z: i.z + Math.cos(i.rot) * 6 });

// ------------------------------------------------------------ Dinge
export function hang(c: MapCanvas, p: Pt, roomId: number, rot: number, data = {}) { const i = c.thing('sun_cloth', p.x, p.z, { ...CLOTH, rot, roomId, data }); c.keep(sdCircle(p.x, p.z, 2.1), p, 3); return i; }
export function pane(c: MapCanvas, p: Pt, roomId: number, rot: number, data = {}) { const i = c.thing('sun_shutter', p.x, p.z, { ...SHUTTER, rot, roomId, data }), f = around(p, rot, STEP); c.keep(sdCircle(f.x, f.z, 1.7), f, 3); return i; }
const free = (c: MapCanvas, p: Pt, rot: number) => { const f = around(p, rot, STEP), g = around(p, rot, 3.4); return c.clear(f.x, f.z, 1.15, { lane: true }) && c.open(g.x, g.z); };

// ------------------------------------------------------------ Raumformen
export interface Yard { rot: number; half: number; fill: number }
/** Räume mit Mauern, Hecke oder Wasser: Dort gräbt der Blickfang keine Nische */ export const walled = new WeakSet<object>();
/** Gerade gefasster Raum: gemauerter Saal, Hof oder Garten hinter einer Hecke (`fill`) */
export function yard(x: RoomCtx, ground: number, o: { cut?: number; rot?: number; fill?: number; rough?: number } = {}): Yard {
  const { c, room: r } = x, rot = o.rot ?? x.exits[0]!, fill = o.fill ?? SOLID.wall, half = r.r * 0.92, box = sdBox(r.x, r.z, half, half, rot, r.r * (o.cut ?? 0.3)), reach = r.r + 6;
  walled.add(r); c.carve(box, r, reach, ground, o.rough ?? 0, r.id + 1); const out = beyond(x, box, 4);
  c.block(out, r, reach, fill); c.tint((px, pz) => Math.max(out(px, pz), box(px, pz) - 3.4), r, reach, fill); return { rot, half, fill };
}
/** Ackerfläche mit geraden Kanten, quer über den Raum */
export function acre(x: RoomCtx, rot: number, hw = 0.96, hd = 0.8) { const r = x.room; x.c.paint(sdBox(r.x, r.z, r.r * hw, r.r * hd, rot, 2), r, r.r * 1.5, G.field, 0.5); }

// ------------------------------------------------------------ Plätze im Raum
/** Hängt `n` Tücher auf: neben den Laufwegen, weit auseinander, damit zusammen möglichst viel hell wird. */
export function cloths(x: RoomCtx, n: number) {
  const { c, room: r } = x, ways = mouths(x), least = Math.max(r.core + 2.8, r.r * 0.44 + 0.6);
  for (let k = 0; k < n; k++) {
    let best: Pt | null = null, top = -Infinity, turn = 0; const lit = c.interactables.filter((i) => isCover(i) && i.roomId === r.id).map(glow);
    for (const [slack, room] of [[2.7, 1.5], [2.2, 1.25]] as const) {
      for (let i = 0; i < 48; i++) for (const f of [0.54, 0.62, 0.7]) {
        const a = (i / 48) * TAU, p = around(r, a, Math.max(least, r.r * f)), way = Math.min(...ways.map((q) => dist(q.x, q.z, p.x, p.z))); if (way < slack || !c.clear(p.x, p.z, room, { lane: true }) || c.interactables.some((o) => dist(o.x, o.z, p.x, p.z) < 4.2)) continue;
        const s = Math.min(way, 5) * 0.12 + Math.cos(a - BACK) * 0.25 + (lit.length ? Math.min(...lit.map((q) => dist(q.x, q.z, p.x, p.z))) * 0.55 : 0) - Math.abs(f - 0.62) * 2; if (s > top) { top = s; best = p; turn = a + Math.PI; }
      }
      if (best) break;
    }
    if (best) hang(c, best, r.id, turn);
  }
}
/** Läden an den geraden Mauern eines Saals. Was keinen Platz findet, wird ein Tuch. */
export function panes(x: RoomCtx, y: Yard, n: number) {
  const { c, room: r } = x, ways = mouths(x); let set = 0;
  for (let k = 0; k < n; k++) {
    let best: Pt | null = null, top = -Infinity, turn = 0; const lit = c.interactables.filter((i) => isCover(i) && i.roomId === r.id);
    for (let side = 0; side < 4; side++) {
      const a = y.rot + (side * TAU) / 4; if (!behind(a)) continue; const s = new Stage(c, x.rng, r.x + Math.sin(a) * y.half, r.z + Math.cos(a) * y.half, a + Math.PI, r.id);
      for (let lx = -y.half * 0.6; lx <= y.half * 0.6; lx += 0.75) {
        // Bis an die Mauer heran: Dahinter muss wirklich eine stehen
        for (const lz of [-0.1, 0.35, 0.8]) {
          const p = s.w(lx, lz), wallAt = (o: number) => { const b = s.w(lx + o, lz - 1.3), i = c.idx(b.x, b.z); return !!c.solid[i] && c.fill[i] === y.fill; }; if (!c.open(p.x, p.z) || ![-1.4, 0, 1.4].every(wallAt) || !free(c, p, s.rot)) continue; if (ways.some((q) => dist(q.x, q.z, p.x, p.z) < 3.1) || lit.some((o) => dist(o.x, o.z, p.x, p.z) < 3)) break; if ([1.8, 2.8, 3.8, 4.8, 6].some((d) => { const q = around(p, s.rot, d); return !c.open(q.x, q.z); })) break;
          const v = Math.cos(a - BACK) * 0.8 - Math.abs(lx) * 0.05 + (lit.length ? Math.min(...lit.map((o) => Math.min(dist(o.x, o.z, p.x, p.z), dist(glow(o).x, glow(o).z, glow({ kind: 'sun_shutter', ...p, rot: s.rot }).x, glow({ kind: 'sun_shutter', ...p, rot: s.rot }).z)))) * 0.5 : 0); if (v > top) { top = v; best = p; turn = s.rot; } break;
        }
      }
    }
    if (best) { const q: Pt = best; pane(c, q, r.id, turn); set++; const a = Math.atan2(q.x - r.x, q.z - r.z), rest = x.spots.filter((v) => apart(v, a) > 0.5); if (rest.length) x.spots = rest; } // dort höhlt keine Szene die Mauer aus
  }
  if (set < n) cloths(x, n - set);
}
/** Stellt ein Haus an den Raumrand und rückt es nach hinten, bis der Platz davor frei bleibt. */
export function house(s: Stage, o: { lx?: number; scale?: number; back?: number; ground?: number } = {}): PropPlacement | null {
  const c = s.c, id = s.roomId + 1, k = o.scale ?? 1, lx = o.lx ?? 0;
  for (const back of [0, 0.8, 1.6, 2.4, 3.2]) {
    const z = (o.back ?? -1.6) - back, p = s.w(lx, z), reach = 3.4 * k; if (!c.inside(p.x, p.z, reach + 3)) continue; let ok = true;
    const box = sdBox(p.x, p.z, 3.4 * k, 2.9 * k, s.rot); if (c.interactables.some((i) => { const q = i.kind === 'sun_shutter' ? around(i, i.rot, STEP) : i; return isCover(i) && box(q.x, q.z) < 1.5; })) continue; /* nie vor einen anderen Lichtplatz */ c.each(sdCircle(p.x, p.z, reach + 1.2), p, reach + 2, 0, (i) => { if (!c.solid[i] && c.owner[i] !== id) ok = false; }); if (!ok) continue;
    c.each(box, p, reach + 2, 0, (i) => { if (c.solid[i]) { c.solid[i] = 0; c.fill[i] = SOLID.none; c.ground[i] = o.ground ?? G.dirt; c.owner[i] = id; } });
    const q = s.put('farmhouse', lx, z, 0, { scale: k }); if (q?.kind === 'farmhouse') return q; if (q) return null;
  }
  return null;
}
/** Macht vor einem Laden Platz, wo nur Hecke steht */
export function apron(c: MapCanvas, p: Pt, rot: number, roomId: number) { const at = around(p, rot, 2), id = roomId + 1; let ok = c.inside(at.x, at.z, 5); c.each(sdCircle(at.x, at.z, 3.6), at, 5, 0, (i) => { if (!c.solid[i] && c.owner[i] !== id) ok = false; }); if (ok) c.each(sdCircle(at.x, at.z, 2.3), at, 4, 0, (i) => { if (c.solid[i]) { c.solid[i] = 0; c.fill[i] = SOLID.none; c.ground[i] = G.grass; c.owner[i] = id; } }); }
/** Bauernhäuser mit geschlossenen Läden in der Vorderwand. `each` = Läden je Haus; was nicht passt, wird ein Tuch. */
export function homes(x: RoomCtx, each: number[], yardScene?: (s: Stage) => void) {
  for (const n of each) {
    let q: PropPlacement | null = null; const a = x.take((v) => { if (!behind(v)) return false; const s = x.at(v, x.room.r - 2.2); q = house(s, { scale: 0.95 }) ?? house(s, { scale: 0.8 }); return !!q; });
    const h = q as PropPlacement | null; if (a === undefined || !h) { cloths(x, n); continue; }
    const s = new Stage(x.c, x.rng, h.x, h.z, h.rot, x.room.id), z = 2.5 * h.scale + 0.3; let set = 0;
    for (const lx of n === 1 ? [1.75, -1.75] : [-1.75, 1.75]) { if (set >= n) break; const p = s.w(lx * h.scale, z); if (!free(x.c, p, s.rot)) continue; pane(x.c, p, x.room.id, s.rot); set++; }
    if (set < n) cloths(x, n - set); yardScene?.(s);
  }
}
/** Webhaus: genau vier Tücher im Kreuz, keines vor einem Zugang */
export function fourCloths(x: RoomCtx) { let rot = 0, most = -1; for (let i = 0; i < 60; i++) { const t = (i / 60) * (TAU / 4), gap = Math.min(...x.exits.flatMap((e) => [0, 1, 2, 3].map((k) => apart(e, t + (k * TAU) / 4)))); if (gap > most + 0.001) { most = gap; rot = t; } } for (let k = 0; k < 4; k++) { const a = rot + (k * TAU) / 4; hang(x.c, around(x.room, a, x.room.r * 0.58), x.room.id, a + Math.PI); } }
/** Wintergarten: vier Fenster im Kreuz am Rand, vier Tücher dazwischen, so gedreht, dass kein Zugang an einem Fenster liegt. */
export function arenaLight(x: RoomCtx): number {
  let rot = 0, most = -1; for (let i = 0; i < 90; i++) { const t = (i / 90) * (TAU / 4), gap = Math.min(...x.exits.map((e) => Math.min(...[0, 1, 2, 3].flatMap((k) => [apart(e, t + (k * TAU) / 4), apart(e, t + ((k + 0.5) * TAU) / 4) * 1.5 + 0.1])))); if (gap > most + 0.001) { most = gap; rot = t; } }
  for (let k = 0; k < 4; k++) { const a = rot + (k * TAU) / 4; pane(x.c, around(x.room, a, x.room.r - 0.7), x.room.id, a + Math.PI, { arena: true }); hang(x.c, around(x.room, a + TAU / 8, x.room.r * 0.6), x.room.id, a + TAU / 8 + Math.PI, { arena: true }); }
  return rot;
}

// ------------------------------------------------------------ Am Weg
/** Tuch an einem langen Weg, in einer Bucht neben der Fahrbahn. Liefert die Bucht für die Szene dahinter. */
export function wayCloth(c: MapCanvas, l: GenLink, long = 22): Stage | null {
  const run = l.pts.filter((q) => !c.owner[c.idx(q.x, q.z)]), len = run.reduce((n, q, i) => (i ? n + dist(q.x, q.z, run[i - 1]!.x, run[i - 1]!.z) : 0), 0); if (l.kind === 'secret' || len < long || run.length < 7) return null;
  const mid = run.length >> 1; let best: (Pt & { h: number }) | null = null, top = -Infinity;
  for (let k = -5; k <= 5; k++) for (const side of [-1, 1]) for (const wide of [l.width / 2 + 1.2, l.width / 2 + 2]) {
    const i = clamp(mid + k, 2, run.length - 3), q = run[i]!, a = run[i - 1]!, b = run[i + 1]!, h = Math.atan2(b.x - a.x, b.z - a.z), out = h + (side * Math.PI) / 2, p = around(q, out, wide); if (Math.min(...l.pts.map((o) => dist(o.x, o.z, p.x, p.z))) < 3.2 || c.interactables.some((o) => dist(o.x, o.z, p.x, p.z) < 6)) continue;
    let ok = c.inside(p.x, p.z, 7); c.each(sdCircle(p.x, p.z, 4.6), p, 6, 0, (j) => { if (c.owner[j] || (c.solid[j] && (c.fill[j] === SOLID.water || c.fill[j] === SOLID.wall))) ok = false; }); if (!ok) continue;
    const s = -Math.abs(k) * 0.3 + Math.cos(out - BACK) * 1.2; if (s > top) { top = s; best = { ...p, h: out + Math.PI }; }
  }
  if (!best) return null; const { x, z, h } = best; c.each(sdCircle(x, z, 3.4), best, 5, 0.6, (i) => { if (c.solid[i]) { c.solid[i] = 0; c.fill[i] = SOLID.none; c.ground[i] = G.grass; } }); hang(c, best, -1, h); return new Stage(c, c.rng, x, z, h);
}

// ------------------------------------------------------------ Zum Schluss
/** Vor jedem Laden und rund um jedes Tuch bleibt Platz, und nichts Hohes steht zwischen ihm und der Kamera. */
export function clearCovers(c: MapCanvas) {
  // In Aufträgen geht das Ziel vor: Was ihm zu nahe hängt, entfällt
  const goals = c.interactables.filter((i) => i.kind === 'quest'); for (let k = c.interactables.length - 1; k >= 0; k--) { const i = c.interactables[k]!; if (isCover(i) && goals.some((g) => dist(g.x, g.z, i.x, i.z) < g.radius + 1.9)) c.interactables.splice(k, 1); }
  const list = c.interactables.filter(isCover), kept = c.interactables.filter((i) => i.kind === 'event' || i.kind === 'merchant'), low = new Set<string>(['haystack', 'fence', 'garden_bench', 'long_table', 'sundial', 'flower_bed', 'rock', 'crate', 'barrel', 'stump', 'log', 'table', 'urn', 'cart', 'beehive', 'flour_sacks', 'altar', 'well', 'gravestone', 'farmhouse', 'greenhouse_wall', 'rubble', 'millstone']);
  // Hat eine Szene die Mauer hinter einem Laden ausgehöhlt, wird sie wieder zugemauert
  for (const i of list) {
    if (i.kind !== 'sun_shutter' || i.data.of || i.data.arena || c.props.some((q) => q.kind === 'farmhouse' && dist(q.x, q.z, i.x, i.z) < 5)) continue; const at = around(i, i.rot, -1.4), b = sdBox(at.x, at.z, 1.7, 0.85, i.rot); let open = false;
    c.each(b, at, 3, 0, (j) => { if (!c.solid[j]) open = true; }); if (!open) continue; c.removeProps((q) => b(q.x, q.z) < Math.min(0.6, q.collide)); c.block(b, at, 3, SOLID.wall);
  }
  c.removeProps((p) => {
    if (p.collide <= 0 || p.hidden || kept.some((i) => dist(i.x, i.z, p.x, p.z) < 0.3)) return false; const near = list.filter((i) => dist(i.x, i.z, p.x, p.z) < 9); if (!near.length) return false; const bodies = bodiesOf(p);
    return near.some((i) => {
      const at = i.kind === 'sun_cloth' ? i : around(i, i.rot, STEP), dx = p.x - i.x, dz = p.z - i.z, along = (dx + dz) * 0.7071, side = Math.abs(dx - dz) * 0.7071;
      return bodies.some((b) => bodyDist(b, at.x, at.z) < 1.25) || (!low.has(p.kind) && along > 0.2 && along < 4.2 && side < p.collide + 0.9);
    });
  });
}
