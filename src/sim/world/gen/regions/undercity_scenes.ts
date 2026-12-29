/** Unterstadt: Glocken, leise Wege und die Szenen der Keller. Vorn (+z) liegt immer die Raummitte. */
import { exact } from '../../../../core/exact';
import type { PropKind } from '../../../../contracts/ids';
import type { PropPlacement } from '../../../../contracts/sim';
import { TAU, clamp, dist, wrapAngle } from '../../../../core/math';
import { bodiesOf, bodyDist } from '../../../colliders';
import { BACK, GROUND, SOLID, sdBox, sdCircle, type MapCanvas, type Pt } from '../canvas';
import type { GenLink, GenRoom } from '../plan';
import { LANDMARKS } from '../room';
import type { RoomCtx, Stage } from '../stage';
import { landmark, lining, place, wall } from './shared';

const G = GROUND, FRONT = BACK + Math.PI;
export const around = (r: Pt, a: number, d: number): Pt => ({ x: r.x + exact.sin(a) * d, z: r.z + exact.cos(a) * d });
const apart = (a: number, b: number) => Math.abs(wrapAngle(a - b));
const mouths = (x: RoomCtx) => x.plan.links.filter((l) => l.a === x.room || l.b === x.room).flatMap((l) => l.pts.filter((q) => dist(q.x, q.z, x.room.x, x.room.z) < x.room.r + 9));

// ------------------------------------------------------------ Glocken
const hang = (c: MapCanvas, p: Pt, roomId: number, data = {}) => { c.thing('chime', p.x, p.z, { prompt: 'Glocke läuten', hold: 0.3, radius: 0.9, state: 0, roomId, data }); c.keep(sdCircle(p.x, p.z, 2), p, 3); };
const isChime = (i: { kind: string }) => i.kind === 'chime';
/** Hängt `n` Glocken neben Laufwege und Kampffläche. Zwei hängen weit auseinander, damit man die Gegner von einer zur anderen locken kann. */
export function chimes(x: RoomCtx, n: number) {
  const { c, room: r } = x, /* Platz des Ereignisses, freie Expedition */ aim = x.plan.free && r.slot === 'side' ? x.at(x.spots[0]!, r.r - 3.6) : null, ways = mouths(x), marks = c.props.filter((m) => LANDMARKS.has(m)), set: number[] = [], least = r.core ? r.core + 2.6 : r.slot === 'start' ? 5 : r.r * 0.4 + 1;
  for (let k = 0; k < n; k++) {
    let best = null as (Pt & { a: number }) | null, top = -Infinity;
    for (let i = 0; i < 40; i++) for (const f of [0.58, 0.68, 0.76]) {
      const a = (i / 40) * TAU, d = Math.max(least, r.r * f), p = around(r, a, d), way = Math.min(...ways.map((q) => dist(q.x, q.z, p.x, p.z))); if (way < 2.6 || !c.clear(p.x, p.z, 1.4, { lane: true }) || marks.some((m) => blocks(m, p)) || (aim && dist(aim.x, aim.z, p.x, p.z) < 3.4)) continue;
      const s = exact.cos(a - FRONT) * (k ? 0.2 : 1) + Math.min(way, 6) * 0.12 + (k ? Math.min(...set.map((o) => apart(o, a))) * 1.6 : 0); if (s > top) { top = s; best = { ...p, a }; }
    }
    if (best) { set.push(best.a); hang(c, best, r.id); }
  }
}
/** Vier Glocken im Kreuz des Bossraums, keine davon in einem Zugang */
export function arenaChimes(x: RoomCtx) {
  let rot = 0, most = -1; for (let i = 0; i < 24; i++) { const t = (i / 24) * (TAU / 4), gap = Math.min(...[0, 1, 2, 3].flatMap((k) => x.exits.map((e) => apart(e, t + (k * TAU) / 4)))); if (gap > most + 0.01) { most = gap; rot = t; } }
  for (let k = 0; k < 4; k++) hang(x.c, around(x.room, rot + (k * TAU) / 4, x.room.r * 0.62), x.room.id, { arena: true });
}
/** Steht `p` in der Glocke oder zwischen ihr und der Kamera? */
function blocks(p: PropPlacement, i: Pt): boolean {
  if (dist(i.x, i.z, p.x, p.z) > 9) return false; const low = p.kind === 'rubble' || p.kind === 'urn' || p.kind === 'rock' || p.kind === 'dug_earth', dx = p.x - i.x, dz = p.z - i.z, along = (dx + dz) * 0.7071, side = Math.abs(dx - dz) * 0.7071;
  return (!low && along > -0.3 && along < 4.2 && side < p.collide + 1) || bodiesOf(p).some((b) => bodyDist(b, i.x, i.z) < 1.25);
}
/** Zum Schluss: Nichts steht in einer Glocke oder zwischen ihr und der Kamera. */
export function clearChimes(c: MapCanvas) {
  const list = c.interactables.filter(isChime), kept = c.interactables.filter((i) => i.kind === 'event' || i.kind === 'merchant');
  c.removeProps((p) => {
    if (p.collide <= 0 || kept.some((i) => dist(i.x, i.z, p.x, p.z) < 0.3)) return false; return list.some((i) => blocks(p, i));
  });
}

// ------------------------------------------------------------ Boden: laut und leise
/** Gemauerter Keller: rechteckig, Boden aus Ziegel oder Platten */
export function cellar(x: RoomCtx, ground: number, square = 0.86) {
  const { c, room: r } = x, a = Math.round((x.exits[0] ?? 0) / (Math.PI / 4)) * (Math.PI / 4), k = r.r * square;
  c.carve(sdBox(r.x, r.z, k * 1.04, k * 0.94, a, 1.6), r, r.r * 1.4, ground, 0.3, r.id + 1); c.paint(sdBox(r.x, r.z, k * 1.1, k, a, 1.6), r, r.r * 1.5, ground, 0.4);
}
/** Leiser Weg am Rand entlang von Ausgang zu Ausgang: Moos und Erde schlucken die Schritte. In der Mitte hallt der Stein. */
export function quietWay(x: RoomCtx, ground: number = G.moss, f = 0.66) {
  const { c, room: r } = x, e = [...x.exits].sort((a, b) => a - b); if (!e.length) return;
  for (let i = 0; i < Math.max(1, e.length - 1); i++) {
    const a = e[i]!, b = e[i + 1] ?? a + Math.PI, short = wrapAngle(b - a), n = Math.max(3, Math.ceil(Math.abs(short) * 3)), line: Pt[] = [around(r, a, r.r + 1)];
    for (let k = 0; k <= n; k++) line.push(around(r, a + (short * k) / n, r.r * f)); line.push(around(r, b, r.r + 1)); c.paintPath(line, 1.7, ground, 0.6);
  }
}
/** Pfütze: lauter geht es nicht */
export const puddle = (x: RoomCtx, a: number, r: number, f = 0.35) => { const p = around(x.room, a, x.room.r * f); x.c.paint(sdCircle(p.x, p.z, r), p, r + 2, G.shallow, 1.1); };
export const slab = (s: Stage, hw: number, hd: number, ground: number, lz = 0) => { const p = s.w(0, lz); s.c.paint(sdBox(p.x, p.z, hw, hd, s.rot, 0.6), p, hw + hd + 1, ground, 0.2); };
/** Reihe am Rand, der Stücke fehlen */
export const row = (s: Stage, kinds: readonly (PropKind | null)[], i: number, scale = 1) => { const k = kinds[i % kinds.length]; if (k && s.rng.chance(0.88)) s.put(k, s.rng.range(-0.3, 0.3), s.rng.range(-0.2, 0.2), s.rng.range(-0.1, 0.1), { inSolid: true, scale: scale * s.rng.range(0.92, 1.08) }); };

// ------------------------------------------------------------ Wohnen im Dunkeln
/** Schlafplätze in Reihen, ordentlich gemacht */
export const bunks = (s: Stage) => { slab(s, 3.6, 2.6, G.wood, -1.2); for (const x of [-2.6, 0, 2.6]) s.put('bunk', x, -2.3, 0, { variant: ((x + 3) | 0) % 3 }); s.put('candles', 1.4, -0.4, 0, { light: false }); s.put('crate', -1.3, -0.6, 0.2, { scale: 0.7 }); s.put('sacks', 3.4, -0.3, 0.4, { scale: 0.8 }); };
/** Langer Tisch, an dem einmal am Tag eine Kerze brannte */
export const longTable = (s: Stage) => { slab(s, 4, 2.4, G.tile, -1); for (const x of [-2, 0, 2]) s.put('table', x, -1.4, 0, { variant: 0 }); for (const x of [-2, 0.2, 2.2]) { s.put('stump', x, -2.9, 0, { scale: 0.7 }); s.put('stump', x + 0.3, 0.1, 0, { scale: 0.7 }); } s.put('candles', 3.6, -1.2, 0, { scale: 0.8 }); };
/** Gretas Backstube: kalter Ofen, leere Mehlsäcke */
export const bakery = (s: Stage) => { slab(s, 3.8, 2.8, G.tile, -1.2); s.put('hearth', 0, -2.9); s.put('flour_sacks', -2.6, -2.2, 0.2); s.put('sacks', -3.4, -0.8, 0.4); s.put('table', 2.6, -1.4, -0.2); s.put('crate', 3.7, -2.7, 0.1); s.put('urn', 1.5, -0.2); };
/** Kerzenstummel auf einem Mauerabsatz, für jeden Toten einer */
export const candles = (s: Stage) => { s.paint(2.6, G.stone, 0.6, 0, -1.2); s.put('candle_wall', -1.5, -2.4, 0.05); s.put('candle_wall', 1.4, -2.5, -0.05, { variant: 1 }); s.put('candles', 0, -0.9); s.put('urn', 2.9, -1.1); };
/** Kreidestriche an der Wand: Tage */
export const tally = (s: Stage) => { s.put('chalk_wall', -1.6, -2.5, 0.08); s.put('chalk_wall', 1.5, -2.6, -0.06, { variant: 1 }); s.put('stump', 0, -0.9, 0, { scale: 0.8 }); s.put('crate', 2.9, -1.2, 0.3, { scale: 0.8 }); s.put('candles', -0.9, -1.3, 0, { light: false }); };
/** Verriegelte Wohnungstür, davor Hausrat */
export const doorstep = (s: Stage) => { slab(s, 2.6, 1.8, G.stone, -1.2); s.put('cellar_door', 0, -2.6, 0, { variant: 1 }); s.put('barrel', -1.9, -1.3); s.put('sacks', 2, -1.4, 0.5, { scale: 0.9 }); s.put('lantern', 1.6, -0.2, 0, { light: false }); };
export const laundry = (s: Stage) => { s.put('laundry', 0, -2, 0.1); s.put('barrel', -2.8, -1); s.put('crate', 2.8, -1.1, 0.2); s.put('urn', 1.8, -0.3); };

// ------------------------------------------------------------ Graben und Stützen
/** Vortrieb: Erdhaufen, Stützen, Schubkarre */
export const digging = (s: Stage) => { s.paint(3.6, G.dirt, 1, 0, -1.2); s.put('dug_earth', -2.2, -2.4, 0.3, { scale: 1.2 }); s.put('dug_earth', 2.4, -2.2, 1.2); s.put('prop_beam', 0, -2.9, 0); s.put('cart', 1, -0.6, 0.7, { scale: 0.8 }); s.put('weapon_rack', -3, -0.5, 0.6); s.put('rock', 3.6, -0.5); };
export const props = (s: Stage) => { s.paint(3, G.dirt, 1.2, 0, -1); s.put('prop_beam', -1.9, -2.2, 0.1); s.put('prop_beam', 1.8, -2.3, -0.1, { variant: 1 }); s.put('rubble', 0, -2.9, 0, { scale: 1.2 }); s.put('log', 0.4, -0.7, 0.2, { scale: 0.8, variant: 0 }); };
/** Eingestürzte Decke */
export const caveIn = (s: Stage) => { s.paint(3.4, G.dirt, 1.4, 0, -1.4); s.put('rock_large', 0.3, -2.8, 0.4); s.put('rubble', -2, -1.8, 0.4, { scale: 1.2 }); s.put('rubble', 2.4, -1.7, 1.1); s.put('prop_beam', -3.4, -2.6, 0.5, { variant: 2 }); s.put('rock', 1.2, -0.6); s.put('roots', 3.6, -2.6); };
/** Vorratskammer mit leeren Fässern */
export const larder = (s: Stage) => { slab(s, 3.4, 2.4, G.stone, -1.2); for (const [x, z] of [[-2.8, -2.5], [-1.7, -2.8], [-0.5, -2.6]] as const) s.put('barrel', x, z); s.put('crate', 1.2, -2.7, 0.1); s.put('crate', 2.4, -2.3, 0.5); s.put('bookshelf', 3.9, -1.4, -0.8, { scale: 0.85 }); s.put('sacks', -3.3, -0.9, 0.3); };
export const cistern = (s: Stage) => { s.paint(3, G.stone, 0.6, 0, -1.2); s.paint(1.9, G.shallow, 0.5, 0, -1); s.put('well', 0, -1.8); s.put('barrel', -2.4, -1.4); s.put('urn', 2.2, -1); s.put('urn', 2.8, -1.7); };
export const shrine = (s: Stage) => { s.paint(2.6, G.tile, 0.5, 0, -1); s.put('statue', 0, -2.2); s.put('candles', -1.3, -0.8); s.put('candles', 1.3, -0.9); s.put('urn', -2.4, -1.6); };
/** Gräber der ersten Wochen, mit Namen */
export const graves = (s: Stage) => { s.paint(3.4, G.dirt, 1, 0, -1.2); for (const [x, z] of [[-2.6, -2.4], [-0.9, -2.6], [0.9, -2.5], [2.6, -2.3], [-1.7, -0.8], [1.6, -0.8]] as const) s.put('gravestone', x, z, s.rng.range(-0.12, 0.12), { scale: 0.85 }); s.put('candles', 0, -0.9, 0, { scale: 0.8 }); };

// ------------------------------------------------------------ Besondere Räume
/** Abstieg von Valtheris: Treppe im Rücken, die ersten Leisen Schritte auf Moos */
export function descent(x: RoomCtx) {
  const a = x.spot() ?? BACK, p = x.at(a, wall(x, a) - 1.4); landmark(p, 'stairs', 0, 1.4, { ground: G.stone }); p.put('torch', -2.4, 0.4); p.put('torch', 2.4, 0.4); p.put('rubble', 3.6, 0, 0.3, { scale: 0.8 });
  place(x, 3.2, tally, larder); lining(x, 13, 0.5, (s, i) => row(s, ['rubble', 'pillar_broken', null, 'barrel', 'rock'], i));
}
/** Wenzels Treppe: ein Podest mit Anschlagbrett, davor Bänke für die Zuhörer */
export const podium = (s: Stage) => { slab(s, 3.4, 2, G.wood, -1.8); landmark(s, 'stairs', -2.8, 1.4, { ground: G.stone }); s.put('banner', -2.5, -2.3, 0.1); s.put('banner', 2.5, -2.3, -0.1); s.put('torch', -3.5, -1); s.put('torch', 3.5, -1); };
export const audience = (s: Stage) => { for (const z of [-2.4, -1]) for (const x of [-1.6, 1.6]) s.put('log', x, z, 0, { scale: 0.75, variant: 0 }); s.put('sacks', 3.4, -1.8, 0.4, { scale: 0.8 }); };
/** Hinten die große Kellertür, davor Osrics Pult */
export function doorHall(x: RoomCtx) {
  const { room: r } = x, s = x.at(BACK, r.r - 0.4); s.put('cellar_door', 0, -0.6, 0, { inSolid: true, scale: 1.7, onLane: true }); for (const k of [-1, 1]) { s.put('pillar', k * 4.4, 0.6, 0, { scale: 1.2, inSolid: true }); s.put('torch', k * 3.1, 1); s.put('candle_wall', k * 6.6, 0.4, -k * 0.2, { inSolid: true, variant: k > 0 ? 1 : 0 }); }
  lining(x, 22, 0.2, (t, i) => { if (exact.hypot(t.x - s.x, t.z - s.z) < 6) return; row(t, ['pillar', 'chalk_wall', 'banner_torn', null, 'pillar_broken', 'candle_wall'], i); }, 0.34);
}
/** Kammer der Kinder: niedrige Betten, Spielzeug, ein gemaltes Fenster aus Kreide */
export function nursery(x: RoomCtx) { const a = x.spot() ?? BACK, s = x.at(a, wall(x, a) - 1.2); s.put('chalk_wall', 0, 0, 0, { variant: 2, inSolid: true }); s.put('child_bed', -2, 0.9, 0.1); s.put('child_bed', 2, 0.9, -0.1); s.put('candles', 0, 1.2); x.mid().litter(['urn'], 2, 2.4, 0, 0, { scale: 0.6 }); }

// ------------------------------------------------------------ Gänge
/** Stützen links und rechts, dazwischen Geröll, Kerzenstummel und Kreidezeichen */
export function shored(s: Stage, l: GenLink, i: number, side: number, half: number) {
  const { c } = s, q = s.w(side * (half + 1.6), 0), j = c.idx(q.x, q.z), walled = !!c.solid[j] && c.fill[j] === SOLID.wall;
  if (l.kind === 'secret') { if (side > 0 === (i % 2 === 0)) s.put('candles', side * (half + 0.1), 0, 0, { collide: 0, light: i % 4 ? false : '#ffc04a' }); return; }
  if (walled) { const k = (['candle_wall', 'barrel', 'chalk_wall', 'crate', 'torch'] as const)[(i + (side > 0 ? 2 : 0)) % 5]!; s.put(k, side * (half + 0.1), 0, -side * 1.57, { inSolid: true }); return; }
  if (i % 4 === 0) s.put('prop_beam', side * (half + 0.3), 0, -side * 1.57, { inSolid: true, variant: (i >> 2) % 3 }); else if (i % 4 === 2) s.put(side > 0 ? 'dug_earth' : 'lantern', side * (half + 0.1), 0, -side * 1.57); else if (i % 8 === 1 && side < 0) s.put('roots', -half - 0.4, 0, 1.57, { inSolid: true });
}
/** Glocke an einem langen Gang ohne Glocke in Hörweite */
export function wayChime(c: MapCanvas, l: GenLink) {
  const run = l.pts.filter((q) => !c.owner[c.idx(q.x, q.z)]), far = (r: GenRoom) => c.interactables.every((i) => !isChime(i) || dist(i.x, i.z, r.x, r.z) > 26); if (l.kind === 'secret' || run.length < 7 || (!far(l.a) && !far(l.b))) return;
  const mid = run.length >> 1;
  for (let k = 0; k < 5; k++) for (const side of [-1, 1]) {
    const i = clamp(mid + k - 2, 2, run.length - 3), q = run[i]!, a = run[i - 1]!, b = run[i + 1]!, h = exact.atan2(b.x - a.x, b.z - a.z), p = around(q, h + (side * Math.PI) / 2, 3.5); if (c.interactables.some((o) => dist(o.x, o.z, p.x, p.z) < 5) || Math.min(...l.pts.map((o) => dist(o.x, o.z, p.x, p.z))) < 3) continue;
    let ok = c.inside(p.x, p.z, 6); c.each(sdCircle(p.x, p.z, 4), p, 5, 0, (j) => { if (c.owner[j]) ok = false; }); if (!ok) continue;
    c.each(sdCircle(p.x, p.z, 2.3), p, 4, 0, (j) => { if (c.solid[j]) { c.solid[j] = 0; c.fill[j] = SOLID.none; } c.ground[j] = G.stone; }); hang(c, p, -1); return;
  }
}
