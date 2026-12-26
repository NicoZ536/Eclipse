/**
 * Heimatbasis „Die Letzte Glut“: ein Lager um das große Feuer, von Hand entworfen.
 * Gelände, Wege, Gebäude und Objekte sind immer gleich; nur die Ausstattung (Requisiten, Licht, Bodenbelag) folgt den Ausbaustufen.
 * Bildaufbau: Portal hinten in der Achse Startpunkt–Feuer, hohe Häuser hinten und seitlich; vorn liegen Zeltwiese, Sandplatz und See flach und offen.
 * Woran man stößt, ist auf allen Stufen gleich: hub_body. Was mit den Kapiteln einzieht: hub_life.
 * Lageplan: hub_sites, Gelände und Boden: hub_land, Ausstattung: hub_dress.
 */
import { exact } from '../../../core/exact';
import type { BuildingId } from '../../../contracts/ids';
import type { LevelMap, MapRoom, MapSpec } from '../../../contracts/sim';
import { TAU, clamp, hypot } from '../../../core/math';
import { Rng } from '../../../core/rng';
import { GROUND as G, MapCanvas, SOLID, sdCircle, type Pt } from './canvas';
import { bodiesOfHub, embody, type Shared } from './hub_body';
import { furnish, furnishDay } from './hub_dress';
import { enliven, lotBodies, seats, stands } from './hub_life';
import { floors, land, lanes, nature, pond, tidy } from './hub_land';
import { makeRoom } from './room';
import { settle, sink } from './validate';
import { F, H, NOOKS, PATHS, PATHS_FRONT, Q, SEED, SITES, W, anvilSpot, at, entry, gaze, host, type XZ } from './hub_sites';

export function generateHub(spec: MapSpec): LevelMap {
  const day = !!spec.dawn, life = day ? 5 : clamp(Math.floor(spec.life ?? 0), 0, 4), m = build((b) => clamp(Math.floor(spec.buildings[b] ?? 0), 0, 3), spec.seed, day);
  if (!BODIES) { const top = build(() => 3, 0, true); BODIES = bodiesOfHub(build(() => 0, 0, false).props, build(() => 3, 0, false).props, top.props, (bodies) => { makeRoom({ ...top, stages: PLAZA }, { ...top, props: bodies, lights: [] }, { handmade: 2, blocks: seats(), keep: (p) => p.kind === 'brazier' || p.kind === 'pillar' /* Feuer und Säulen des Portalwegs stehen so, dass kein Schaft ein Feuer verdeckt */ || stands().some((q) => exact.hypot(q.x - p.x, q.z - p.z) < 0.6) }); }); }
  m.props = [...embody(m.props, BODIES), ...lotBodies()];
  enliven(m, life); if (day) m.dawn = true;
  // Die Körper stehen für alle gleich; nur Bilder dieser Stufe rücken, bis nichts mehr ineinandersteckt
  const guests = (m.folk ?? []).filter((f) => !f.path && !f.model.endsWith('_sit')).map((f) => ({ kind: 'npc' as const, x: f.x, z: f.z, rot: f.rot, radius: 0.4, state: 0, prompt: '', hold: 0, roomId: -1, data: {} })), yard = { props: m.props, interactables: [...m.interactables, ...guests], lights: m.lights, gates: [] };
  const under = m.props.filter((p) => p.hidden), covers = (p: { kind: string; x: number; z: number }) => !SLIM.test(p.kind) && under.some((h) => exact.hypot(p.x - h.x, p.z - h.z) < h.collide + 0.3);
  makeRoom({ ...m, stages: PLAZA }, yard, { handmade: 2.5, pinned: covers, keep: (p) => p.collide > 0 && !p.soft }); m.props = yard.props; m.lights = yard.lights; return m;
}
/** Die Mitte des Platzes und die Runde der Kinder bleiben frei */ const PLAZA = [{ ...F, r: 11.8 }];
/** Steht neben etwas, verdeckt aber keinen Körper */ const SLIM = /^(lantern|torch|banner|banner_torn|candles|urn|fern|bush|reeds|vines|bones|lamp_line|bunting|laundry)$/;
/** Körper aller Stufen, einmal je Sitzung gerechnet: Sie hängen von nichts ab */ let BODIES: Shared | null = null;
function build(level: (b: BuildingId) => number, seed: number, day: boolean): LevelMap {
  const c = new MapCanvas(W, H, new Rng(SEED), SOLID.forest, G.grass);
  /** Der Platz lebt vom Ausbau aller Gebäude. */
  const plaza = Math.floor(SITES.reduce((n, s) => n + level(s.id), 0) / SITES.length), map = rooms();
  c.stages = map; // Bühnenregel: vorn in jedem Ort nur Niedriges
  land(c); lanes(c); pond(c); place(c, level); nature(c); floors(c, level, plaza); furnish(c, level, plaza); if (day) furnishDay(c); tidy(c); raisePaths(c); settle(c); sink(c);
  const start = { x: F.x + 4.35, z: F.z + 4.35 }; sealPockets(c, start); c.tone('#ffb45e', '#9a86ff');
  return { regionId: 'hub', seed, w: W, h: H, solid: c.solid, fill: c.fill, ground: c.ground, rooms: map, props: c.props, lights: c.lights, interactables: c.interactables, gates: [], spawn: { ...start, facing: -Math.PI + Q }, arena: null };
}

// ---------------------------------------------------------------- Feste Objekte
function place(c: MapCanvas, level: (b: BuildingId) => number) {
  c.prop('campfire', F.x, F.z, { rot: Math.PI, scale: 2.1, variant: 0, onLane: true }); // Sitzstamm des Modells hinter dem Feuer
  c.thing('campfire', F.x, F.z, { prompt: 'Ans Feuer setzen', hold: 0.6, radius: 1.6, roomId: 0, data: { prop: true, hub: true } });
  SITES.forEach((s, i) => {
    const b = at(...s.pos), e = entry(s), h = host(s), l = level(s.id), roomId = i + 1;
    if (!c.prop(s.kind, b.x, b.z, { rot: s.rot, variant: l, onLane: true })) throw new Error(`Heimatbasis: kein Platz für ${s.id}`);
    c.light(b.x + exact.sin(s.rot) * 1.6, b.z + exact.cos(s.rot) * 1.6, s.glow, (s.id === 'portal' ? 16 : 5) + l * 6, (s.id === 'portal' ? 12 : 7) + l * 2, 2.4, 0.08);
    c.thing('building', e.x, e.z, { rot: s.rot, radius: 1.6, prompt: `${s.name} betreten`, roomId, data: { building: s.id, level: l } });
    // Der Schmied arbeitet auf jeder Stufe am eigenen Amboss; der in der Werkstatt steht zu weit weg und liegt anfangs um
    if (s.id === 'smithy') { const p = anvilSpot(s); if (!c.prop('anvil', p.x, p.z, { rot: p.rot, variant: l, onLane: true })) throw new Error('Heimatbasis: kein Platz für den Amboss'); }
    c.thing('npc', h.x, h.z, { rot: gaze(s), radius: 0.7, prompt: `Mit ${s.npcName} sprechen`, roomId, data: { npc: s.npc } });
  });
  NOOKS.forEach((n, i) => c.thing('lore', F.x + n.pos[0] + n.lore[0], F.z + n.pos[1] + n.lore[1], { prompt: 'Aufzeichnung lesen', radius: 0.5, roomId: SITES.length + 1 + i, data: { region: 'hub' } }));
  // Zerbrechliches, wo es hingehört: Kohlefässer, Warenkisten, Opferkrüge
  const pots: [number, number, string, number][] = [[12.4, -14.8, 'barrel', 2], [13.3, -14.6, 'barrel', 2], [2.2, -14.6, 'crate', 2], [13.4, -8.4, 'crate', 5], [27.6, -1.8, 'barrel', 5], [31.9, -7.4, 'crate', 5], [-8.2, 13.9, 'urn', 4], [-8.7, 13.1, 'urn', 4], [-9.2, -20.8, 'urn', 7], [-8.2, -19.8, 'urn', 7], [-4.9, 22.2, 'barrel', 9], [0.9, 30.5, 'crate', 9], [13.6, 26.7, 'barrel', 6]];
  for (const [x, z, look, roomId] of pots) { const p = at(x, z); c.interactables.push({ kind: 'breakable', x: p.x, z: p.z, rot: (x * 7 + z * 3) % TAU, radius: 0.4, state: 0, prompt: '', hold: 0, roomId, data: { look } }); c.keep(sdCircle(p.x, p.z, 0.8), p, 2, 2); }
}
/** Altar der vier Wege. Er kommt zuletzt und nimmt sich nur den Bewuchs an seinem Platz: So bleibt der übrige Hof bis zum letzten Halm, wie er war. */
function raisePaths(c: MapCanvas) {
  const o = at(...PATHS); c.removeProps((p) => /^(fern|bush|vines|reeds)$/.test(p.kind) && hypot(p.x - o.x, p.z - o.z) < 2.7);
  if (!c.prop('path_altar', o.x, o.z, { rot: Q, onLane: true })) throw new Error('Heimatbasis: kein Platz für den Altar der vier Wege');
  // Man steht davor, wie an den Häusern
  c.thing('path_altar', o.x + exact.sin(Q) * PATHS_FRONT, o.z + exact.cos(Q) * PATHS_FRONT, { rot: Q, radius: 1.5, prompt: 'Altar der vier Wege ansehen', roomId: SITES.findIndex((s) => s.id === 'sanctuary') + 1, data: {} });
}
function rooms(): MapRoom[] {
  const out: MapRoom[] = [{ id: 0, type: 'hub', x: F.x, z: F.z, r: 10, name: 'Die Letzte Glut', links: [], depth: 0, tags: ['plaza'] }], link = (a: number, b: number) => { out[a]!.links.push(b); out[b]!.links.push(a); };
  const add = (name: string, p: XZ, r: number, tag: string) => { out.push({ id: out.length, type: 'hub', x: F.x + p[0], z: F.z + p[1], r, name, links: [], depth: 0, tags: [tag] }); return out.length - 1; };
  for (const s of SITES) link(add(s.place, s.hub, s.r, s.id), 0);
  for (const n of NOOKS) { const id = add(n.name, n.pos, n.r, 'nook'); for (const b of n.near) link(id, SITES.findIndex((s) => s.id === b) + 1); }
  link(SITES.findIndex((s) => s.id === 'archive') + 1, SITES.findIndex((s) => s.id === 'sanctuary') + 1); return out;
}

/** Schließt vom Startplatz aus unerreichbare Geländetaschen. */
function sealPockets(c: MapCanvas, from: Pt) {
  const seen = new Uint8Array(c.solid.length), stack = [c.idx(from.x, from.z)]; seen[stack[0]!] = 1;
  while (stack.length) { const i = stack.pop()!; for (const n of [i - 1, i + 1, i - W, i + W]) if (!c.solid[n] && !seen[n]) { seen[n] = 1; stack.push(n); } }
  for (let i = 0; i < seen.length; i++) if (!c.solid[i] && !seen[i]) { c.solid[i] = 1; c.fill[i] = SOLID.forest; }
}
