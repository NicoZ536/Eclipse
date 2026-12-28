/**
 * „Die alte Straße“: der Weg der ersten Mission, von Hand gebaut und immer gleich. Zwölf Orte liegen an einer Straße, die im Bild von unten nach oben führt.
 * Gerechnet wird in Straßenmaßen: `u` = Meter nach oben im Bild, `v` = Meter nach rechts. So bleibt im Hochformat stets sichtbar, was kommt.
 * Lageplan: prolog_sites, Ausstattung: prolog_dress. Ablauf der Mission: world/prolog.
 */
import { exact } from '../../../core/exact';
import type { LevelMap, MapRoom, MapSpec } from '../../../contracts/sim';
import { Rng } from '../../../core/rng';
import { BACK, GROUND as G, MapCanvas, SOLID, sdCircle, sdEllipse, type Pt } from './canvas';
import { PLACED, dress, nature } from './prolog_dress';
import { BARS, LINKS, PLACES, RIVER, ROAD, SHORE, SIDE, SIZE, START, at, placeId, type Bar } from './prolog_sites';
import { endKey, type Site } from './sites';
import { Stage } from './stage';
import { openView, placeMark } from '../quests/map';
import { QuestKinds } from '../quests/registry';
import { landmass } from './regions/shared';
import { BLESSINGS } from './populate';
import { makeRoom } from './room';
import { makeWay, settle, sink, unstick } from './validate';

const SEED = 0x51a7;
export function generateProlog(spec: MapSpec): LevelMap {
  const c = new MapCanvas(SIZE, SIZE, new Rng(SEED), SOLID.forest, G.grass), rooms = PLACES.map((p, id): MapRoom => ({ id, type: p.type, ...at(p.u, p.v), r: p.r, name: p.name, links: LINKS.flatMap(([a, b]) => (a === id ? [b] : b === id ? [a] : [])), depth: id / PLACES.length, tags: [p.id] }));
  c.stages = rooms;
  land(c); things(c); dress(c); nature(c); settle(c); sink(c);
  const spawn = at(START.u, START.v); seal(c, spawn); bars(c); makeRoom(c, c, { keep: (p) => PLACED.test(p.kind) }); makeWay(c, unstick(c, spawn)); c.tone('#ffb35c', '#44e6cf');
  return { regionId: 'woods', scene: 'prolog', seed: spec.seed, w: SIZE, h: SIZE, solid: c.solid, fill: c.fill, ground: c.ground, rooms, props: c.props, lights: c.lights, interactables: c.interactables, gates: c.gates, spawn: { ...spawn, facing: BACK }, arena: null };
}

/**
 * Dieselbe Straße als Schauplatz eines Auftrags: ohne Sperren und ohne die Handgriffe der ersten Mission, dafür mit den Zielen des Auftrags.
 * Man betritt sie an einem beliebigen Ort; Tiefe und damit Stärke der Kämpfe wachsen mit dem Abstand davon.
 */
export function generateRoad(spec: MapSpec, site: Site): LevelMap {
  const quest = spec.quest!, start = placeId(site.road!), way = steps(start), far = Math.max(...way), c = new MapCanvas(SIZE, SIZE, new Rng(SEED), SOLID.forest, G.grass);
  const rooms = PLACES.map((p, id): MapRoom => {
    const n = site.marks.indexOf(p.id), type = id === start ? 'start' : p.type === 'start' || p.type === 'boss' || p.type === 'event' ? 'combat' : p.type;
    return { id, type, ...at(p.u, p.v), r: p.r, name: p.name, links: LINKS.flatMap(([a, b]) => (a === id ? [b] : b === id ? [a] : [])), depth: way[id]! / far, tags: [p.id, ...(n >= 0 ? [`mark:${n}`] : []), ...(p.id === endKey(quest.kind, site) ? ['end'] : [])] };
  });
  c.stages = rooms; land(c); things(c, true);
  const marks = site.marks.map((m) => rooms[placeId(m as Parameters<typeof placeId>[0])]!), locks = new Set<number>(); QuestKinds.get(quest.kind).plan?.(marks.map((r) => ({ ...r, slot: 'fight', core: 0, get lock() { return locks.has(r.id); }, set lock(v: boolean) { if (v) locks.add(r.id); else locks.delete(r.id); } })));
  marks.forEach((r, n) => { const p = beside(c, r); placeMark(quest, new Stage(c, c.rng, p.x, p.z, exact.atan2(r.x - p.x, r.z - p.z), r.id), n); });
  dress(c); nature(c); openView(c); settle(c); sink(c);
  const s = rooms[start]!, next = rooms[s.links[0]!]!; seal(c, s); c.tone('#ffb35c', '#44e6cf');
  for (const id of locks) { rooms[id]!.tags.push('lock'); for (const b of ROOM_BARS[PLACES[id]!.id] ?? []) c.gates.push({ ...bar(c, { ...BARS.find((o) => o.id === b)!, closed: false, look: 'thorns' }), roomId: id }); } makeRoom(c, c, { keep: (p) => PLACED.test(p.kind) }); makeWay(c, unstick(c, s));
  return { regionId: 'woods', seed: spec.seed, w: SIZE, h: SIZE, solid: c.solid, fill: c.fill, ground: c.ground, rooms, props: c.props, lights: c.lights, interactables: c.interactables, gates: c.gates, spawn: { x: s.x, z: s.z, facing: exact.atan2(next.x - s.x, next.z - s.z) }, arena: null };
}
/** Sperren, die einen Ort an beiden Enden schließen */
const ROOM_BARS: Partial<Record<string, Bar['id'][]>> = { hollow: ['gorge', 'hollow'], yard: ['yardIn', 'yardOut'], block: ['blockIn'] };
/** Zahl der Orte zwischen `from` und jedem anderen */
function steps(from: number): number[] { const d = PLACES.map(() => Infinity), open = [from]; d[from] = 0; for (const a of open) for (const [p, q] of LINKS) { const b = p === a ? q : q === a ? p : -1; if (b >= 0 && d[b] === Infinity) { d[b] = d[a]! + 1; open.push(b); } } return d; }
/** Freier Platz neben der Fahrbahn */
function beside(c: MapCanvas, r: MapRoom): Pt { for (const k of [0.62, 0.72, 0.5, 0.8, 0.35]) for (let i = 0; i < 16; i++) { const a = BACK + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.39, x = r.x + exact.sin(a) * r.r * k, z = r.z + exact.cos(a) * r.r * k; if (c.clear(x, z, 1.2)) return { x, z }; } return { x: r.x, z: r.z }; }

// ---------------------------------------------------------------- Gelände
const line = (pts: readonly (readonly [number, number])[]): Pt[] => pts.map(([u, v]) => at(u, v));
function land(c: MapCanvas) {
  landmass(c, SOLID.cliff, 36, 0.74, 11); landmass(c, SOLID.ruin, 24, 0.86, 13);
  const blob = (u: number, v: number, ru: number, rv: number, fill: number, rough: number) => { const p = at(u, v); c.tint(sdEllipse(p.x, p.z, rv, ru, Math.PI / 4), p, Math.max(ru, rv) + 4, fill, rough); };
  blob(56, -5, 17, 19, SOLID.cliff, 2.4); // Die Hohlgasse schneidet durch einen Felsrücken
  blob(167, -9, 14, 13, SOLID.ruin, 2); // Tempelbezirk um den Schrein
  for (let v = -150; v <= 150; v += 2.5) { const p = at(RIVER.u + exact.sin(v * 0.06) * 3, v); if (c.inside(p.x, p.z, 3)) c.tint(sdCircle(p.x, p.z, RIVER.half), p, RIVER.half + 3, SOLID.water, 1.6); } // der Totenbach quer durch das Bild
  for (const [id, p] of PLACES.entries()) { if (p.id === 'bridge') continue; const q = at(p.u, p.v); c.carve(sdEllipse(q.x, q.z, p.r * (p.wide ?? 1), p.r, Math.PI / 4), q, p.r * 1.4 + 4, G.grass, p.rough ?? 1.6, id + 1); }
  const shore = at(SHORE.u, SHORE.v); c.carve(sdCircle(shore.x, shore.z, SHORE.r), shore, SHORE.r + 3, G.grass, 0.8);
  for (const part of ROAD) c.carvePath(line(part.pts), part.half, part.ground ?? G.grass, part.rough ?? 1.1);
  for (const part of SIDE) c.carvePath(line(part), 2.1, G.grass, 1);
  // Laufwege und freie Kampfflächen
  for (const part of ROAD) c.keepPath(line(part.pts), Math.min(1.9, part.half - 0.4)); for (const part of SIDE) c.keepPath(line(part), 1.3);
  c.keep(sdCircle(shore.x, shore.z, SHORE.r * 0.6), shore, SHORE.r); for (const p of PLACES) c.keep(sdCircle(at(p.u, p.v).x, at(p.u, p.v).z, p.r * (p.open ?? 0.5)), at(p.u, p.v), p.r + 2);
  for (const [u, v, ru, rv, fill] of BITES) { const p = at(u, v), sd = sdEllipse(p.x, p.z, rv, ru, Math.PI / 4), reach = Math.max(ru, rv) + 4; c.block(sd, p, reach, fill, 1); c.tint(sd, p, reach, fill, 1); if (fill === SOLID.water) c.paint(sdEllipse(p.x, p.z, rv + 1.5, ru + 1.5, Math.PI / 4), p, reach + 2, G.shallow, 0.8); if (fill === SOLID.void) c.paint(sdEllipse(p.x, p.z, rv + 1, ru + 1, Math.PI / 4), p, reach + 2, G.dirt, 0.9); }
}
/** Was in die Orte einschneidet: [u, v, halbe Tiefe, halbe Breite, Füllung]. Straße und Kampfflächen bleiben frei. */
const BITES: readonly (readonly [number, number, number, number, number])[] = [
  [-1.6, -8.4, 3.4, 3, SOLID.water], // Tümpel vor dem Tor
  [36.4, -6.4, 6, 2.8, SOLID.water], // der Graben, in den das Gepäck gerutscht ist
  [55.4, -11.6, 3.6, 2.6, SOLID.void], [49.6, 3.4, 3, 2.6, SOLID.cliff], // Hohlgasse: links bricht der Weg ab, rechts drängt der Fels
  [75.4, -9.6, 5, 3.8, SOLID.water], [73.6, 10.6, 4.4, 3.6, SOLID.water], // die Senke steht unter Wasser, nur ein Damm führt hindurch
  [144.6, -8.6, 2.6, 2.8, SOLID.void], // eingestürzter Keller im Hof
  [165.4, 2.2, 3.2, 2.6, SOLID.water], // Spiegelteich am Schrein
  [186.6, 9.4, 3, 3, SOLID.water], [181.8, -8.6, 3, 3, SOLID.cliff], // Loch, wo der Riese stand
  [200.8, -6.8, 3.2, 3.8, SOLID.water], // Weiher an der Wegscheide, um den der Trampelpfad herumführt
  [229, -10.4, 4, 3.6, SOLID.void], [231, 12, 4, 3, SOLID.cliff], // vor der Sperre ist die Straße weggebrochen
];

// ---------------------------------------------------------------- Objekte
function things(c: MapCanvas, quest = false) {
  for (const [roomId, p] of PLACES.entries()) for (const t of p.things ?? []) {
    if (quest && t.data?.stack) continue; const q = at(t.u, t.v), data = { ...t.data }; if (quest) { if (t.kind === 'event' || t.kind === 'lever') continue; delete data.event; if (t.kind === 'shrine') data.blessing = c.rng.pick(BLESSINGS); }
    if (t.kind === 'breakable') { c.interactables.push({ kind: 'breakable', x: q.x, z: q.z, rot: 0, radius: 0.4, state: 0, prompt: '', hold: 0, roomId, data: { look: 'crate', ...data } }); c.keep(sdCircle(q.x, q.z, 0.8), q, 2, 2); }
    else c.thing(t.kind, q.x, q.z, { rot: t.rot ?? Math.PI / 4, radius: t.radius ?? 0.8, prompt: t.prompt ?? '', hold: t.hold ?? 0, roomId, data });
  }
}
/** Sperren über die Straße: Die Breite wird am fertigen Gelände gemessen, damit nichts daran vorbeiführt. */
function bars(c: MapCanvas) { for (const b of BARS) c.gates.push(bar(c, b)); }
function bar(c: MapCanvas, b: Bar): LevelMap['gates'][number] {
  const p = at(b.u, b.v), rot = Math.PI / 4 + (b.turn ?? 0); if (b.len) return { ...p, rot, len: b.len, closed: b.closed, look: b.look };
  const ux = exact.cos(rot), uz = -exact.sin(rot), scan = (s: number) => { let d = 0; while (d < 14 && c.open(p.x + ux * d * s, p.z + uz * d * s)) d += 0.25; return d; }, l1 = scan(1), l2 = scan(-1);
  return { x: p.x + (ux * (l1 - l2)) / 2, z: p.z + (uz * (l1 - l2)) / 2, rot, len: l1 + l2 + 1.4, closed: b.closed, look: b.look };
}
/** Schließt Geländetaschen, die vom Start aus niemand erreicht. */
function seal(c: MapCanvas, from: Pt) {
  const seen = new Uint8Array(c.solid.length), stack = [c.idx(from.x, from.z)]; seen[stack[0]!] = 1;
  while (stack.length) { const i = stack.pop()!; for (const n of [i - 1, i + 1, i - c.w, i + c.w]) if (!c.solid[n] && !seen[n]) { seen[n] = 1; stack.push(n); } }
  for (let i = 0; i < seen.length; i++) if (!c.solid[i] && !seen[i]) { c.solid[i] = 1; c.fill[i] = SOLID.forest; }
}
