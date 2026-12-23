/**
 * „Die alte Straße“: der Weg der ersten Mission, von Hand gebaut und immer gleich. Zwölf Orte liegen an einer Straße, die im Bild von unten nach oben führt.
 * Gerechnet wird in Straßenmaßen: `u` = Meter nach oben im Bild, `v` = Meter nach rechts. So bleibt im Hochformat stets sichtbar, was kommt.
 * Lageplan: prolog_sites, Ausstattung: prolog_dress. Ablauf der Mission: world/prolog.
 */
import type { LevelMap, MapRoom, MapSpec } from '../../../contracts/sim';
import { Rng } from '../../../core/rng';
import { BACK, GROUND as G, MapCanvas, SOLID, sdCircle, sdEllipse, type Pt } from './canvas';
import { dress, nature } from './prolog_dress';
import { BARS, LINKS, PLACES, RIVER, ROAD, SHORE, SIDE, SIZE, START, at, type Bar } from './prolog_sites';
import { landmass } from './regions/shared';
import { settle, sink } from './validate';

const SEED = 0x51a7;
export function generateProlog(spec: MapSpec): LevelMap {
  const c = new MapCanvas(SIZE, SIZE, new Rng(SEED), SOLID.forest, G.grass), rooms = PLACES.map((p, id): MapRoom => ({ id, type: p.type, ...at(p.u, p.v), r: p.r, name: p.name, links: LINKS.flatMap(([a, b]) => (a === id ? [b] : b === id ? [a] : [])), depth: id / PLACES.length, tags: [p.id] }));
  c.stages = rooms;
  land(c); things(c); dress(c); nature(c); settle(c); sink(c);
  const spawn = at(START.u, START.v); seal(c, spawn); bars(c); c.tone('#ffb35c', '#44e6cf');
  return { regionId: 'woods', scene: 'prolog', seed: spec.seed, w: SIZE, h: SIZE, solid: c.solid, fill: c.fill, ground: c.ground, rooms, props: c.props, lights: c.lights, interactables: c.interactables, gates: c.gates, spawn: { ...spawn, facing: BACK }, arena: null };
}

// ---------------------------------------------------------------- Gelände
const line = (pts: readonly (readonly [number, number])[]): Pt[] => pts.map(([u, v]) => at(u, v));
function land(c: MapCanvas) {
  landmass(c, SOLID.cliff, 36, 0.74, 11); landmass(c, SOLID.ruin, 24, 0.86, 13);
  const blob = (u: number, v: number, ru: number, rv: number, fill: number, rough: number) => { const p = at(u, v); c.tint(sdEllipse(p.x, p.z, rv, ru, Math.PI / 4), p, Math.max(ru, rv) + 4, fill, rough); };
  blob(56, -5, 17, 19, SOLID.cliff, 2.4); // Die Hohlgasse schneidet durch einen Felsrücken
  blob(167, -9, 14, 13, SOLID.ruin, 2); // Tempelbezirk um den Schrein
  for (let v = -150; v <= 150; v += 2.5) { const p = at(RIVER.u + Math.sin(v * 0.06) * 3, v); if (c.inside(p.x, p.z, 3)) c.tint(sdCircle(p.x, p.z, RIVER.half), p, RIVER.half + 3, SOLID.water, 1.6); } // der Totenbach quer durch das Bild
  for (const [id, p] of PLACES.entries()) { if (p.id === 'bridge') continue; const q = at(p.u, p.v); c.carve(sdEllipse(q.x, q.z, p.r * (p.wide ?? 1), p.r, Math.PI / 4), q, p.r * 1.4 + 4, G.grass, p.rough ?? 1.6, id + 1); }
  const shore = at(SHORE.u, SHORE.v); c.carve(sdCircle(shore.x, shore.z, SHORE.r), shore, SHORE.r + 3, G.grass, 0.8);
  for (const part of ROAD) c.carvePath(line(part.pts), part.half, part.ground ?? G.grass, part.rough ?? 1.1);
  for (const part of SIDE) c.carvePath(line(part), 2.1, G.grass, 1);
  // Laufwege und freie Kampfflächen
  for (const part of ROAD) c.keepPath(line(part.pts), Math.min(1.9, part.half - 0.4)); for (const part of SIDE) c.keepPath(line(part), 1.3);
  c.keep(sdCircle(shore.x, shore.z, SHORE.r * 0.6), shore, SHORE.r); for (const p of PLACES) c.keep(sdCircle(at(p.u, p.v).x, at(p.u, p.v).z, p.r * (p.open ?? 0.5)), at(p.u, p.v), p.r + 2);
}

// ---------------------------------------------------------------- Objekte
function things(c: MapCanvas) {
  for (const [roomId, p] of PLACES.entries()) for (const t of p.things ?? []) {
    const q = at(t.u, t.v);
    if (t.kind === 'breakable') { c.interactables.push({ kind: 'breakable', x: q.x, z: q.z, rot: 0, radius: 0.4, state: 0, prompt: '', hold: 0, roomId, data: { look: 'crate', ...t.data } }); c.keep(sdCircle(q.x, q.z, 0.8), q, 2, 2); }
    else c.thing(t.kind, q.x, q.z, { rot: t.rot ?? Math.PI / 4, radius: t.radius ?? 0.8, prompt: t.prompt ?? '', hold: t.hold ?? 0, roomId, data: { ...t.data } });
  }
}
/** Sperren über die Straße: Die Breite wird am fertigen Gelände gemessen, damit nichts daran vorbeiführt. */
function bars(c: MapCanvas) { for (const b of BARS) c.gates.push(bar(c, b)); }
function bar(c: MapCanvas, b: Bar): LevelMap['gates'][number] {
  const p = at(b.u, b.v), rot = Math.PI / 4 + (b.turn ?? 0); if (b.len) return { ...p, rot, len: b.len, closed: b.closed, look: b.look };
  const ux = Math.cos(rot), uz = -Math.sin(rot), scan = (s: number) => { let d = 0; while (d < 14 && c.open(p.x + ux * d * s, p.z + uz * d * s)) d += 0.25; return d; }, l1 = scan(1), l2 = scan(-1);
  return { x: p.x + (ux * (l1 - l2)) / 2, z: p.z + (uz * (l1 - l2)) / 2, rot, len: l1 + l2 + 1.4, closed: b.closed, look: b.look };
}
/** Schließt Geländetaschen, die vom Start aus niemand erreicht. */
function seal(c: MapCanvas, from: Pt) {
  const seen = new Uint8Array(c.solid.length), stack = [c.idx(from.x, from.z)]; seen[stack[0]!] = 1;
  while (stack.length) { const i = stack.pop()!; for (const n of [i - 1, i + 1, i - c.w, i + c.w]) if (!c.solid[n] && !seen[n]) { seen[n] = 1; stack.push(n); } }
  for (let i = 0; i < seen.length; i++) if (!c.solid[i] && !seen[i]) { c.solid[i] = 1; c.fill[i] = SOLID.forest; }
}
