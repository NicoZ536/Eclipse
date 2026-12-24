/** Land im Morgen: neun Räume, in denen das Gelände selbst den Kampf bestimmt – Engstelle, Insel, Irrgarten, Haus in der Mitte, Speicherkammern, Kreuzgang. */
import { exact as Math } from '../../../../core/exact';
import { TAU, dist, wrapAngle } from '../../../../core/math';
import { BACK, GROUND, SOLID, sdBox, sdCircle } from '../canvas';
import { Stage, type RoomCtx } from '../stage';
import { around, mouths } from './frostcrown_scenes';
import { cloths, hang, pane, panes, walled, yard } from './morningland_light';
import * as S from './morningland_scenes';
import * as T from './morningland_scenes2';
import { lining, place } from './shared';
import type { RoomModule } from './types';

const G = GROUND;
const rim = (x: RoomCtx, kinds: Parameters<typeof S.row>[1], n: number, scale = 1, margin = 0.7) => lining(x, n, margin, (s, i) => S.row(s, kinds, i, scale));
const own = (x: RoomCtx) => x.plan.links.filter((l) => l.a === x.room || l.b === x.room);
/** Lage des Wassers: so, dass die Wege möglichst wenig davon überbauen */
const across = (x: RoomCtx) => { const r = x.room, ways = mouths(x); let rot = 0, most = -1; for (let i = 0; i < 24; i++) { const s = x.mid((i / 24) * Math.PI); let n = 0; for (let lx = -r.r + 1; lx < r.r; lx++) for (const lz of [-1.5, 0, 1.5]) { const q = s.w(lx, lz); if (Math.abs(lx) > 3 && ways.every((o) => dist(o.x, o.z, q.x, q.z) > 2.4)) n++; } if (n > most) { most = n; rot = s.rot; } } return rot; };
/** Hält den Lichtstreifen eines Ladens von festen Einbauten frei */
const beams = (x: RoomCtx) => { for (const i of x.c.interactables) if (i.kind === 'sun_shutter' && i.roomId === x.room.id) { const m = around(i, i.rot, 4); x.c.keep(sdBox(m.x, m.z, 1.9, 4, i.rot), m, 6); } };

/** Abgeschnittene Zipfel am Ufer werden Wasser: Dort soll nichts stehen, was niemand erreicht. */
function drain(x: RoomCtx) {
  const { c, room: r } = x, seen = new Set<number>(), stack = [c.idx(r.x, r.z)]; while (stack.length) { const i = stack.pop()!; if (seen.has(i) || c.solid[i]) continue; if (Math.abs((i % c.w) - r.x) > r.r + 8 || Math.abs(Math.floor(i / c.w) - r.z) > r.r + 8) continue; seen.add(i); stack.push(i + 1, i - 1, i + c.w, i - c.w); }
  c.each(sdCircle(r.x, r.z, r.r + 3), r, r.r + 4, 0, (i) => { if (!c.solid[i] && c.owner[i] === r.id + 1 && !seen.has(i)) { c.solid[i] = 1; c.fill[i] = SOLID.water; } });
}

// ------------------------------------------------------------ Mühlwehr
/** Gestautes Wasser teilt den Raum. Hinüber geht es über den Steg in der Mitte oder durch eine Furt am Rand. */
function weir(x: RoomCtx) {
  const { c, room: r } = x, a = across(x), s = x.mid(a), side = x.rng.chance(0.5) ? 1 : -1, ford = s.w(side * r.r * 0.72, 0);
  c.keep(sdCircle(r.x, r.z, r.r * 0.4), r, r.r, 0); for (const l of own(x)) c.keepPath(l.pts, 1.9); c.keep(sdBox(r.x, r.z, 2.1, 4.4, a), r, 7);
  // Führt schon ein Weg abseits des Stegs hindurch, ist das die Furt
  const band = sdBox(r.x, r.z, r.r + 1, 2.7, a), crossed = mouths(x).some((q) => band(q.x, q.z) < 0 && dist(q.x, q.z, r.x, r.z) > 5 && dist(q.x, q.z, r.x, r.z) < r.r); if (!crossed) c.keep(sdCircle(ford.x, ford.z, 2), ford, 4); c.block(band, r, r.r + 4, SOLID.water, 0.3); walled.add(r); drain(x); c.paint(sdBox(r.x, r.z, 2.1, 3.4, a), r, 7, G.wood); if (!crossed) c.paint((px, pz) => Math.max(band(px, pz) - 0.6, dist(px, pz, ford.x, ford.z) - 3.4), ford, 6, G.shallow, 0.4); cloths(x, 3);
}
function weirDress(x: RoomCtx) {
  const a = across(x), s = x.mid(a); for (const k of [-1, 1]) { s.put('bridge_rail', k * 2.35, 0, Math.PI / 2, { inSolid: true }); for (const z of [-3.4, 3.4]) s.put('lantern', k * 2.7, z, 0, { inSolid: true, light: k > 0 ? undefined : false }); }
  for (const k of [-1, 1]) for (const z of [-3.3, 3.3]) for (const o of [4.4, 5.8, 7.4]) if (x.rng.chance(0.7)) s.put('reeds', k * o, z + x.rng.range(-0.3, 0.3), x.rng.range(0, TAU), { inSolid: true }); place(x, 3, S.millYard, S.tubs); rim(x, ['reeds', 'barrel', null, 'bush'], 13);
}

// ------------------------------------------------------------ Kornspeicher
/** Bis zu vier gemauerte Kornkammern stehen im Saal, wo kein Weg läuft. Um ihre Ecken sieht man nicht. */
const stores = new WeakMap<object, { x: number; z: number }[]>();
function granary(x: RoomCtx) {
  const { c, room: r } = x, y = yard(x, G.wood, { cut: 0.12 }), set: { x: number; z: number }[] = []; stores.set(r, set); c.keep(sdCircle(r.x, r.z, r.r * 0.4), r, r.r, 0); c.keep(sdCircle(r.x, r.z, 2.6), r, 4); for (const l of own(x)) c.keepPath(l.pts, 1.7);
  // Erst die Kammern, dann das Licht: Tücher und Läden suchen sich die Gassen
  for (const half of [1.9, 1.6]) for (const d of [0.56, 0.5, 0.64]) for (let i = 0; i < 32 && set.length < 4; i++) {
    const p = around(r, y.rot + Math.PI / 4 + (i * 5 * TAU) / 32, r.r * d), b = sdBox(p.x, p.z, half, half, y.rot); if (set.some((o) => dist(o.x, o.z, p.x, p.z) < 6)) continue; let ok = true; c.each(b, p, 4, 0, (k) => { if (c.lane[k] || c.solid[k]) ok = false; }); if (ok) { c.block(b, p, 4, SOLID.wall); set.push(p); }
  }
  panes(x, y, 2); cloths(x, 2);
}
const granaryDress = (x: RoomCtx) => { for (const p of stores.get(x.room) ?? []) { const a = Math.atan2(p.x - x.room.x, p.z - x.room.z), s = new Stage(x.c, x.rng, p.x, p.z, a + Math.PI, x.room.id); s.put('flour_sacks', -3, 0, -1.57, { scale: 0.8, variant: x.rng.int(0, 1) }); s.put('barrel', 2.9, -0.5); } rim(x, ['flour_sacks', 'crate', null, 'barrel'], 14, 0.85); };

// ------------------------------------------------------------ Taubenhaus
/** Das Haus steht mitten im Hof und hat Läden nach zwei Seiten: Das Licht fällt von innen nach außen, gekämpft wird rundherum. */
function dovecote(x: RoomCtx) {
  const { c, room: r } = x; x.mid().paint(7.4, G.stone, 1.4); const h = x.mid(BACK + Math.PI), k = 0.8; h.put('farmhouse', 0, 0, 0, { scale: k, tall: true, onLane: true });
  for (const [lx, lz, turn] of [[-1.4, 2.5 * k + 0.3, 0], [3 * k + 0.3, 0.2, Math.PI / 2]] as const) pane(c, h.w(lx, lz), r.id, h.rot + turn); cloths(x, 2);
}
const dovecoteDress = (x: RoomCtx) => { const h = x.mid(BACK + Math.PI); h.put('crate', 1.5, 2.6, 0.2, { scale: 0.7, onLane: true }); place(x, 3, T.bower, S.kitchenGarden); rim(x, ['fence', 'urn', 'flower_bed', 'fence'], 15); };

// ------------------------------------------------------------ Irrgarten
/** Zwei Ringe aus hüfthohen Zäunen mit Querzäunen dazwischen: Laufen muss man außen herum, Pfeile und Zauber fliegen darüber hinweg. */
function maze(x: RoomCtx) {
  const { c, room: r } = x; yard(x, G.grass, { cut: 0.5, fill: SOLID.forest }); x.mid().paint(3.2, G.path, 0.4); let rot = 0, most = -1; for (let i = 0; i < 40; i++) { const t = (i / 40) * (TAU / 4), gap = Math.min(...x.exits.flatMap((e) => [0, 1, 2, 3].map((k) => Math.abs(wrapAngle(e - t - (k * TAU) / 4))))); if (gap > most + 0.001) { most = gap; rot = t; } }
  for (let k = 0; k < 4; k++) { const a = rot + (k * TAU) / 4; hang(c, around(r, a, 7), r.id, a + Math.PI); }
  const ways = mouths(x), fence = (s: Stage) => { if ([-1.8, -0.9, 0, 0.9, 1.8].some((lx) => { const p = s.w(lx, 0); return !c.open(p.x, p.z) || c.interactables.some((o) => dist(o.x, o.z, p.x, p.z) < 1.7) || ways.some((q) => dist(q.x, q.z, p.x, p.z) < 1.75); })) return; if (s.put('fence', 0, 0, 0, { onLane: true })) for (const lx of [-0.9, 0.9]) s.put('flower_bed', lx, -0.4, 0, { scale: 0.4, inSolid: true }); };
  for (let i = 0; i < 8; i++) if (i % 4 !== 3) fence(x.at(rot + (i / 8) * TAU, 4.7)); for (let i = 0; i < 16; i++) if (i % 4 !== 2) fence(x.at(rot + (i / 16) * TAU, 9.4)); for (let k = 0; k < 4; k++) { const p = around(r, rot + ((k + 0.5) * TAU) / 4, 7); fence(new Stage(c, x.rng, p.x, p.z, rot + ((k + 0.5) * TAU) / 4 + Math.PI / 2, r.id)); }
}
const mazeDress = (x: RoomCtx) => { x.mid(BACK + Math.PI).put('sundial', 0, -1.4, 0, { onLane: true }); rim(x, ['bush', 'urn', 'bush', 'flower_bed'], 17, 1, 0.5); };

// ------------------------------------------------------------ Insel im Seerosenteich
/** Wassergraben rund um eine kleine Insel. Jeder Zugang ist eine Brücke, dort drängt sich alles. */
function island(x: RoomCtx) {
  const { c, room: r } = x, at = r.r * 0.72; for (const l of own(x)) c.keepPath(l.pts, 2.1); c.block((px, pz) => Math.abs(dist(px, pz, r.x, r.z) - at) - 1.5, r, r.r + 2, SOLID.water, 0.3);
  walled.add(r); drain(x); for (const q of mouths(x)) if (Math.abs(dist(q.x, q.z, r.x, r.z) - at) < 2.4) c.paint(sdCircle(q.x, q.z, 1.9), q, 4, G.wood); x.mid().paint(4, G.tile, 0.4);
  // Drei Tücher am Ufer der Insel, zwischen den Brücken
  let rot = 0, most = -1; for (let i = 0; i < 40; i++) { const t = (i / 40) * (TAU / 3), gap = Math.min(...x.exits.flatMap((e) => [0, 1, 2].map((k) => Math.abs(wrapAngle(e - t - (k * TAU) / 3))))); if (gap > most + 0.001) { most = gap; rot = t; } } for (let k = 0; k < 3; k++) { const a = rot + (k * TAU) / 3; hang(c, around(r, a, 5), r.id, a + Math.PI); }
}
function islandDress(x: RoomCtx) {
  const { c, room: r } = x; for (const l of own(x)) { const i = l.pts.findIndex((q) => Math.abs(dist(q.x, q.z, r.x, r.z) - r.r * 0.72) < 1.1), q = l.pts[i], a = l.pts[i - 1], b = l.pts[i + 1]; if (!q || !a || !b) continue; const s = new Stage(c, x.rng, q.x, q.z, Math.atan2(b.x - a.x, b.z - a.z), r.id); for (const k of [-1, 1]) s.put('bridge_rail', k * 2.3, 0, Math.PI / 2, { inSolid: true }); }
  x.rim(22, r.r * 0.72, (s, i) => { if (i % 3) s.put('reeds', 0, 0.9, 0, { inSolid: true }); }, 0.34); x.rim(11, r.r * 0.44, (s, i) => s.put(i % 2 ? 'flower_bed' : 'urn', 0, 0, 0, { scale: 0.7 }), 0.4); rim(x, ['garden_bench', 'flower_bed', 'lantern', 'bush'], 13, 0.9, 0.9);
}

// ------------------------------------------------------------ Kreuzgang
/** Offener Innenhof, ringsum ein Gang hinter Pfeilern. Das Licht der Läden fällt durch die Bögen. */
function cloister(x: RoomCtx) { const y = yard(x, G.tile, { cut: 0.1 }); x.c.paint(sdBox(x.room.x, x.room.z, 6.2, 6.2, y.rot), x.room, 10, G.moss, 0.2); panes(x, y, 2); beams(x); cloths(x, 2); }
function cloisterDress(x: RoomCtx) {
  T.gardenGate(x); const s = x.mid(x.exits[0]!), h = 6.6; for (let k = 0; k < 4; k++) { const q = s.sub(0, 0, (k * TAU) / 4); for (const lx of [-h, -4.4, -2.2, 0, 2.2, 4.4]) q.put('pillar', lx, -h, 0, { scale: 0.85 }); for (const lx of [-3.3, 3.3]) q.put('flower_bed', lx, -h + 0.9, 0, { scale: 0.7 }); }
  rim(x, ['garden_bench', 'candles', 'statue', null], 16, 0.9, 0.8);
}

// ------------------------------------------------------------ Seitenräume
/** Laube aus Rosenbögen: Der Weg zum Schrein führt unter ihnen hindurch, links und rechts ranken Reben am Zaun. */
function pergola(x: RoomCtx) {
  const a = x.spots[0]!; for (const d of [2.6, 0, -2.6]) { const s = x.at(a, d); s.put('sun_gate', 0, 0, 0, { onLane: true }); for (const k of [-1, 1]) { s.put('fence', k * 2, 1.3, Math.PI / 2, { scale: 0.7 }); s.put('vines', k * 2, 1.3, 0, { scale: 0.8 }); s.put('barrel', k * 2.7, 1.4, 0, { scale: 0.75 }); } } rim(x, ['vines', 'crate', null, 'fence'], 11);
}
/** Linns Ritterburg: Kisten sind die Mauer, Heuhaufen die Türme, und in der Schatzkammer liegt wirklich ein Schatz */
function toyFort(x: RoomCtx) {
  const s = x.at(x.spots[0]!, x.room.r - 3.2), low = { inSolid: true } as const; s.ring('crate', 8, 2.6, { from: 1.25, to: TAU - 1.25, scale: 0.85, ...low }); for (const k of [-1, 1]) { s.put('haystack', k * 2.9, 1.7, 0, { scale: 0.55 }); s.put('banner', k * 2.2, 2.4, 0, { scale: 0.75, tall: true }); } place(x, 2.8, (q) => { q.put('fence', -1.6, -0.6, 0.1, { scale: 0.7 }); q.put('fence', 1.6, -0.6, -0.1, { scale: 0.7 }); q.put('straw_mat', 0, -1.6); q.put('table', 0, 0.6, 0, { scale: 0.6 }); }); rim(x, ['bush', 'flower_bed', null], 11, 0.9);
}

export const MORE_FIGHTS: RoomModule[] = [
  { name: 'Steg am Mühlwehr', zone: [0, 0.8], shape: weir, dress: weirDress },
  { name: 'Der alte Kornspeicher', zone: [0.1, 0.9], shape: granary, dress: granaryDress },
  { name: 'Hof am Taubenhaus', core: 3.2, zone: [0.15, 1], shape: dovecote, dress: dovecoteDress },
  { name: 'Irrgarten des Sommerhauses', zone: [0.4, 1], shape: maze, dress: mazeDress },
  { name: 'Insel im Seerosenteich', zone: [0.3, 1], shape: island, dress: islandDress },
];
export const MORE_KEYS: RoomModule[] = [{ name: 'Kreuzgang hinter der Kapelle', shape: cloister, dress: cloisterDress }];
export const MORE_SIDES: Record<'shrine' | 'treasure' | 'puzzle', RoomModule[]> = {
  shrine: [{ name: 'Weinlaube', shape: (x) => { x.mid().paint(4.6, G.path, 1); }, dress: pergola }],
  treasure: [{ name: 'Linns Ritterburg aus Kisten', shape: (x) => { x.mid().paint(4.2, G.moss, 1.4); }, dress: toyFort }],
  // Die Steine liegen im flachen Wasser, wer sie betritt, bekommt nasse Füße
  puzzle: [{ name: 'Furt mit den Trittsteinen', shape: (x) => { x.mid().paint(5.4, G.shallow, 1.2); }, dress: (x) => { x.rim(16, 5.9, (s, i) => s.put(i % 3 ? 'reeds' : 'rock', 0, 0, 0, { scale: 0.8, collide: 0 }), 0.45); place(x, 2.6, S.jetty); rim(x, ['bush', 'rock', null, 'stump'], 12); } }],
};
