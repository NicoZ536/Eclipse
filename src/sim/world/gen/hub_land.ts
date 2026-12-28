/** Heimatbasis: Gelände, Laufwege, Bewuchs und Bodenbelag. */
import { exact } from '../../../core/exact';
import type { BuildingId } from '../../../contracts/ids';
import { clamp, hypot } from '../../../core/math';
import { GROUND as G, SOLID, sdBox, sdCircle, sdEllipse, type MapCanvas, type Pt, type Sdf } from './canvas';
import { CAMP, F, GUEST_SPOTS, HALL, PIER_STEPS, PLAZA_R, POND, Q, SAND, SHEPHERD_SPOT, SHORE, SITES, TARIK_SPOT, TRAILS, anvilSpot, at, entry, host } from './hub_sites';
import { edge, scatter } from './regions/shared';

interface Shape { sd: Sdf; o: Pt; reach: number; rough: number; /** Wiese: Bewuchs darf hinein */ wild?: boolean }
/** Formen der Orte; auch als Schutzflächen verwendet. `grow` weitet (negativ: schrumpft). */
const shapes = (grow = 0): Shape[] => {
  const s = (sd: Sdf, x: number, z: number, reach: number, rough: number, wild = false): Shape => ({ sd: (px: number, pz: number) => sd(px, pz) - grow, o: at(x, z), reach: reach + Math.max(0, grow), rough, wild });
  const circle = (x: number, z: number, r: number, rough: number) => s(sdCircle(F.x + x, F.z + z, r), x, z, r + 3, rough), oval = (x: number, z: number, rx: number, rz: number, rough: number, wild = false) => s(sdEllipse(F.x + x, F.z + z, rx, rz), x, z, Math.max(rx, rz) + 3, rough, wild);
  const box = (x: number, z: number, hw: number, hd: number, cut: number, rough: number) => s(sdBox(F.x + x, F.z + z, hw, hd, 0, cut), x, z, hw + hd, rough);
  return [
    circle(0, 0, PLAZA_R + 2.4, 0.8), circle(8.4, -8.2, 4.2, 0.5), circle(-10.2, 4.6, 3.2, 0.5), circle(-12.9, -13.5, 5.2, 0.7), circle(-13.3, -5.1, 2.4, 0.3), // Platz mit zwei Lagernischen, Portal, Standbild
    oval(8.8, -20, 10.8, 7.6, 1.5), circle(8, -25, 4.8, 0.8), // Schmiedehof
    box(HALL[0], HALL[1], 8.7, 7.2, 1.5, 0.3), // Halle
    oval(-14.5, 18, 9.5, 6.6, 1.4), circle(-19, 17.5, 5, 0.8), circle(POND[0], POND[1], 6, 1.2), // Heiligtum und Weiher
    box(22.5, -6, 11.6, 5.9, 2.4, 1), box(24.5, -11, 4.4, 3.8, 1, 0.4), // Gasse
    box(SAND[0], SAND[1], 10.6, 8.8, 4, 1.1), // Sandplatz
    circle(-5, -20.5, 5.6, 1.5), circle(32.2, 8.4, 6.2, 0.9), circle(37.2, 4.8, 3, 0.4), circle(0, 21.5, 5.2, 1.4), // stille Orte
    oval(CAMP[0], CAMP[1], 13, 7.6, 1.4, true), oval(SHORE[0], SHORE[1], 8.6, 5.4, 1.6, true), // Wiesen: vorn bleibt die Bühne offen
  ];
};
export function land(c: MapCanvas) {
  // Umland: Abgrund hinter dem Portal, Fels im Norden und Osten, Ruinenfeld im Westen, Hofmauer hinter der Gasse; vorn überall der See
  const tint = (sd: Sdf, x: number, z: number, reach: number, fill: number, rough: number) => c.tint(sd, at(x, z), reach, fill, rough);
  tint(sdEllipse(F.x + 12, F.z - 38, 30, 14, 0.05), 12, -38, 36, SOLID.cliff, 2.5); tint(sdCircle(F.x + 47, F.z + 1, 17), 47, 1, 21, SOLID.cliff, 2.5);
  tint(sdCircle(F.x - 25, F.z - 27, 17), -25, -27, 21, SOLID.void, 2); tint(sdBox(F.x - 25, F.z - 1.5, 14, 9.6, 0, 3), -25, -1.5, 26, SOLID.ruin, 1.5);
  tint(sdBox(F.x + 22, F.z - 9.5, 13.2, 6.6, 0, 3), 22, -9.5, 22, SOLID.wall, 0.8);
  tint(sdEllipse(F.x, F.z + 40, 54, 17.5), 0, 40, 60, SOLID.water, 2); tint(sdCircle(F.x + 43, F.z + 31, 17), 43, 31, 21, SOLID.water, 2); tint(sdCircle(F.x + 32, F.z + 19, 6.5), 32, 19, 9, SOLID.water, 1); tint(sdCircle(F.x - 33, F.z + 23, 10.5), -33, 23, 14, SOLID.water, 2);
  for (const s of shapes()) c.carve(s.sd, s.o, s.reach, G.grass, s.rough);
  for (const s of SITES) c.carvePath(s.way, s.id === 'portal' ? 5.6 : 3.9, G.grass, 1);
  for (const t of TRAILS) c.carvePath(t, 2.3, G.grass, 0.8);
  c.carve(sdBox(F.x, F.z + 27, 1.7, 4.2), at(0, 27), 7, G.wood);
  thin(c);
}
/** Öffnet kleine Waldreste vorn im Bild: Einzelne Bäume dort stünden nur vor den Helden. */
function thin(c: MapCanvas) {
  const seen = new Uint8Array(c.solid.length);
  for (let z = 4; z < c.h - 4; z++) for (let x = 4; x < c.w - 4; x++) {
    const s = z * c.w + x; if (seen[s] || !c.solid[s] || c.fill[s] !== SOLID.forest || x + z < F.x + F.z + 6) continue;
    const part = [s]; seen[s] = 1; for (let k = 0; k < part.length; k++) { const i = part[k]!; for (const n of [i - 1, i + 1, i - c.w, i + c.w]) if (n >= 0 && n < seen.length && !seen[n] && c.solid[n] && c.fill[n] === SOLID.forest) { seen[n] = 1; part.push(n); } }
    if (part.length < 30) for (const i of part) { c.solid[i] = 0; c.fill[i] = SOLID.none; c.ground[i] = G.grass; }
  }
}
/** Laufwege und Bewegungsflächen, auf denen nie ein Hindernis steht. */
export function lanes(c: MapCanvas) {
  for (const s of SITES) { c.keepPath(s.way, 2); const e = entry(s), h = host(s); c.keepPath([e, h], 1.1); c.keep(sdCircle(e.x, e.z, 2.1), e, 4); }
  for (const t of TRAILS) c.keepPath(t, 1.3);
  c.keep(sdCircle(F.x, F.z, 8), F, 10); c.keep(sdEllipse(F.x + SAND[0], F.z + SAND[1] + 0.6, 6.9, 5.4), at(...SAND), 10); c.keep(sdBox(F.x, F.z + 27, 1.6, 4), at(0, 27), 7);
}
export function pond(c: MapCanvas) { const p = at(...POND); c.block(sdEllipse(p.x, p.z, 4, 2.9, 0.15), p, 7, SOLID.water, 0.7); }

/** Bewuchs an den Rändern und auf den Wiesen; die Flächen der Orte bleiben für ihre Ausstattung frei. */
export function nature(c: MapCanvas) {
  const lane = c.lane.slice(); c.keepPath(SITES[0]!.way, 3.2); c.lane.forEach((v, i) => { if (v) c.lane[i] = 2; }); for (const s of shapes(-1.4)) if (!s.wild) c.keep(s.sd, s.o, s.reach, 2);
  c.speckle(G.grass, G.moss, 8, 0.58, 21); c.speckle(G.grass, G.dirt, 6, 0.8, 22);
  edge(c, 2.6, 0.5, ['tree_pine', 'tree_dead', 'tree_pine', 'bush', 'tree_twisted'], { fill: [SOLID.forest], scale: [0.85, 1.25] });
  edge(c, 2.6, 0.45, ['rock', 'rock', 'rock_large'], { fill: [SOLID.cliff, SOLID.void], scale: [0.7, 1] }); edge(c, 1.9, 0.6, ['reeds'], { fill: [SOLID.water] }); edge(c, 2.2, 0.4, ['vines', 'fern'], { fill: [SOLID.ruin, SOLID.wall] });
  // Auf den Wiesen nur niedriger Farn: Büsche verschlucken die Helden bis zur Hüfte und gehören an den Rand
  scatter(c, 1.5, 0.5, 6, 23, ['fern'], (g) => g === G.grass || g === G.moss, [0.55, 0.95]);
  const rim = (x: number, z: number) => [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].some(([dx, dz]) => !c.open(x + dx!, z + dz!));
  scatter(c, 1.5, 0.8, 5, 24, ['bush', 'bush', 'fern'], (_g, x, z) => rim(x, z), [0.7, 1.15]);
  c.lane.set(lane);
}

/** Bodenbelag: gebaute Flächen in klaren Formen; je Stufe weniger überwachsen, immer vom Rand her. */
export function floors(c: MapCanvas, level: (b: BuildingId) => number, plaza: number) {
  /** Bewuchs kriecht in großen Flecken vom Rand nach innen; mit Stufe 3 ist alles gepflegt. */
  const worn = (sd: Sdf, o: Pt, reach: number, l: number, to: number = G.moss, bite = 3.2) => { const k = [1, 0.7, 0.36, 0][clamp(l, 0, 3)]!; if (k) c.each(sd, o, reach, 0, (i, x, z, d) => { if (!c.solid[i] && c.noise(x, z, 3.6, 31) * bite * k + d * 0.55 > bite * 0.36) c.ground[i] = to; }); };
  const disc = (x: number, z: number, r: number, g: number, rough = 1) => c.paint(sdCircle(F.x + x, F.z + z, r), at(x, z), r + 3, g, rough);
  for (const t of TRAILS) { c.paintPath(t, 1.1, G.dirt, 0.8); steps(c, t); }
  steps(c, PIER_STEPS); // vom Platz zum Steg
  for (const s of SITES) {
    const l = level(s.id), p = at(...s.pos); c.paintPath(s.way, [1.5, 1.8, 2, 2.2][l]!, G.path, l < 2 ? 0.7 : 0.4);
    if (l > 1 && s.id !== 'training') c.paintPath(s.way, l === 2 ? 1.4 : 2, G.stone, 0.3);
    if (s.id !== 'training') c.paint(sdCircle(p.x, p.z, 4.4), p, 7, G.stone, 0.8);
  }
  // Prozessionsweg: große Platten bis vor das Portal; dort sickert noch etwas durch, solange es brüchig ist
  const pl = level('portal'), axis = [at(-6.6, -6.6), at(-13, -13)]; c.paintPath(axis, 2.5, G.stone, 0.4); worn(sdBox(F.x - 9.8, F.z - 9.8, 3.4, 5, Q), at(-9.8, -9.8), 9, pl); disc(-12.6, -12.6, 4.2, G.tile, 0.4); if (pl < 3) disc(-13.4, -13.4, 3.4 - pl * 0.7, G.corrupted, 0.7);
  // Mit dem Ausbau wächst das Pflaster in Zungen über den alten Bordring hinaus: zu Küche, Bänken, Brunnen und Zelt. Dazwischen bleibt Wiese stehen.
  if (plaza > 1) for (const [x, z, rx, rz] of [[-0.6, 11.6, 4.4, 2.6], [10.6, 3.6, 2.6, 3.8], [-0.6, -10.6, 3, 1.8], [7.4, -6.6, 2.4, 2.4]] as const) c.paint(sdEllipse(F.x + x, F.z + z, rx, rz), at(x, z), 7, plaza > 2 && rx < 4 ? G.stone : G.path, 0.9);
  roundPlaza(c, plaza, worn);
  // Schmiedehof: festgetretene Erde, Asche um die Kohle, ein Fleck Glut vor der Esse
  const sl = level('smithy'); c.paint(sdEllipse(F.x + 9, F.z - 19.4, 8.6, 5.6), at(9, -19.4), 12, G.dirt, 1.4); disc(2.8, -22.2, 2.6, G.ash, 0.8); if (sl > 0) disc(4.4, -23.6, 0.9 + sl * 0.2, G.ember, 0.3);
  if (sl > 1) c.paintPath(SITES[1]!.way.slice(9), 1.7, G.stone, 0.4);
  const hall = sdBox(F.x + HALL[0], F.z + HALL[1], 8, 6.6); c.paint(hall, at(...HALL), 16, G.tile, 0.4); worn(hall, at(...HALL), 17, level('archive'));
  const w = at(...POND); c.paint(sdEllipse(w.x, w.z, 5.3, 4.1, 0.15), w, 8, G.shallow, 0.6); disc(-14, 18.4, 3.4, G.stone, 0.6); worn(sdCircle(F.x - 14, F.z + 18.4, 3.6), at(-14, 18.4), 6, level('sanctuary'), G.moss, 2);
  const lane = sdBox(F.x + 22.5, F.z - 6.2, 11, 4.3, 0, 2); c.paint(lane, at(22.5, -6.2), 16, G.stone, 0.8); worn(lane, at(22.5, -6.2), 17, level('market'), G.dirt); c.paint(sdBox(F.x + 24.5, F.z - 10.6, 3.6, 3), at(24.5, -10.6), 7, G.wood, 0.2);
  // Sandplatz: ein ruhiges Oval; Zeltwiese: zertretenes Gras zwischen den Zelten
  c.paint(sdBox(F.x + SAND[0], F.z + SAND[1], 9.6, 7.9, 0, 4.5), at(...SAND), 18, G.dirt, 0.9); c.paint(sdEllipse(F.x + SAND[0], F.z + SAND[1] + 0.5, 8.4, 6.2), at(...SAND), 12, G.path, 0.5);
  // Gliederung der großen Höfe: Bohlen vor den Regalen und am Waffenrechen, Asche um Amboss und Kohle, ausgetretene Bahn um die Puppen
  c.paint(sdBox(F.x + HALL[0] + 1, F.z + HALL[1] - 4.6, 6.4, 1.5), at(HALL[0] + 1, HALL[1] - 4.6), 9, G.wood, 0.2);
  c.paint(sdBox(F.x + 16.6, F.z - 21, 1.8, 2.6, 0.2), at(16.6, -21), 6, G.wood, 0.3); const an = anvilSpot(SITES[1]!); c.paint(sdCircle(an.x, an.z, 1.9), an, 4, G.ash, 0.7);
  c.paint(sdEllipse(F.x + SAND[0], F.z + SAND[1] + 2.4, 5.6, 1.5), at(SAND[0], SAND[1] + 2.4), 9, G.dirt, 1);
  c.paint(sdEllipse(F.x + CAMP[0] - 0.6, F.z + CAMP[1] - 0.6, 5.4, 2.6), at(...CAMP), 8, G.dirt, 1.3);
}
/** Trittsteine auf festgetretener Erde: kurze Plattenstücke mit Lücken, abwechselnd links und rechts der Mitte */
function steps(c: MapCanvas, way: readonly Pt[]) {
  const soft = new Set<number>([G.dirt, G.grass, G.moss]);
  for (let i = 0; i + 1 < way.length; i += 3) {
    const p = way[i]!, q = way[i + 1]!, a = exact.atan2(q.x - p.x, q.z - p.z), k = i % 2 ? 0.45 : -0.45, x = (p.x + q.x) / 2 + exact.cos(a) * k, z = (p.z + q.z) / 2 - exact.sin(a) * k;
    c.each(sdEllipse(x, z, 1.15, 0.95, a), { x, z }, 3, 0, (n) => { if (!c.solid[n] && soft.has(c.ground[n]!)) c.ground[n] = G.stone; });
  }
}
/** Der runde Platz: Bordring, Pflaster und in der Mitte die Schwarze Sonne – Asche als Scheibe, festgetretene Erde als ungleicher Strahlenkranz. */
function roundPlaza(c: MapCanvas, l: number, worn: (sd: Sdf, o: Pt, reach: number, l: number, to?: number, bite?: number) => void) {
  const all = sdCircle(F.x, F.z, PLAZA_R); c.each(all, F, PLAZA_R + 1, 0, (i, _x, _z, d) => { if (!c.solid[i]) c.ground[i] = d > -1.5 ? G.tile : G.stone; }); worn(all, F, PLAZA_R + 1, l, G.moss, 2.2);
  const n = 9, len = [8, 6.4, 7.4, 6, 8, 6.8, 7.7, 6.2, 7.2];
  c.each(sdCircle(F.x, F.z, 8), F, 10, 0, (i, x, z) => {
    const r = hypot(x - F.x, z - F.z), u = ((exact.atan2(x - F.x, z - F.z) / (Math.PI * 2) + 1) % 1) * n, k = Math.floor(u), side = Math.abs(u - k - 0.5) * 2 * ((r * Math.PI) / n);
    if (r < 4 || (r < len[k]! && side < 1.4 * (1 - (r - 4) / (len[k]! - 4)) + 0.35)) c.ground[i] = G.dirt; if (r < 2.7) c.ground[i] = G.ash;
  });
}
const PLANT = /^(fern|bush|vines)$/, FIRE = /^(candles|torch|brazier|lantern|campfire)$/;
/** Wer erst im Lauf der Geschichte einzieht, steht auch nicht im Farn */ const later = [...GUEST_SPOTS, SHEPHERD_SPOT, TARIK_SPOT].map(([x, z]) => at(x, z));
/** Lichtet Bewuchs, der in Requisiten, Feuern oder Objekten steckt. */
export function tidy(c: MapCanvas) {
  const things = c.props.filter((p) => !PLANT.test(p.kind) && (p.collide > 0 || FIRE.test(p.kind)));
  c.removeProps((p) => PLANT.test(p.kind) && (things.some((q) => hypot(q.x - p.x, q.z - p.z) < Math.max(q.collide, 0.3) + (p.kind === 'bush' ? 1.15 : 0.85) * p.scale) || c.interactables.some((q) => hypot(q.x - p.x, q.z - p.z) < 1.4) || later.some((q) => hypot(q.x - p.x, q.z - p.z) < 1.4)));
}
