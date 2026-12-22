/** Heimatbasis: Ausstattung der Orte je Ausbaustufe. */
import type { BuildingId, PropKind } from '../../../contracts/ids';
import { Rng, hash2 } from '../../../core/rng';
import { CAMP, HALL, NOOKS, PLAZA_R, Q, SAND, SEED, SHORE, SITES, at, mouth, type Site, type XZ } from './hub_sites';
import { GROUND as G, type MapCanvas, type PropOpts } from './canvas';
import { Stage } from './stage';

/** Eigener Zufallsstrom je Ort: der Ausbau eines Gebäudes verschiebt nichts bei den Nachbarn. */
class Scene extends Stage {
  override put(kind: PropKind, lx: number, lz: number, rot = 0, o: PropOpts = {}) { return super.put(kind, lx, lz, rot, { variant: this.rng.int(0, 3), ...o }); }
}
/** Ausstattung: [ab Stufe, bis Stufe, Art, x, z, Drehung, Größe]; Koordinaten in Metern um den Ort. */
type Row = readonly [number, number, PropKind, number, number, number?, number?];
const dress = (s: Stage, level: number, rows: readonly Row[]) => { for (const [a, b, kind, x, z, rot = 0, scale = 1] of rows) if (level >= a && level <= b) s.put(kind, x, z, rot, { scale, inSolid: kind === 'wall_ruin' }); };

/** Platzrand in Polarkoordinaten: [ab, bis, Art, Grad, Abstand, Drehung gegen die Blickrichtung zum Feuer, Größe]; 45° = vorn, -135° = Portal. */
const PLAZA: Row[] = [
  // Bänke aus Stämmen am Feuer, hinten und seitlich; nach vorn bleibt der Kreis offen
  [0, 3, 'log', -17, 4.9, 0.1], [1, 3, 'log', -64, 4.7, -0.08], [0, 3, 'log', 106, 4.8, -0.1], [2, 3, 'log', 141, 4.9, 0.12], [0, 3, 'stump', 163, 4.6], [3, 3, 'crate', -83, 4.5, 0.3, 0.8],
  // Rechts: Zelte der Heimkehrer mit Vorräten
  [0, 3, 'tent', 128, 10.7, 0.15], [0, 3, 'tent', 144, 11.9, -0.2], [0, 3, 'crate', 138.5, 9.9, 0.4], [1, 3, 'barrel', 134.5, 12.6], [2, 3, 'crate', 141, 8.9, 0.9, 0.85], [2, 3, 'lantern', 122, 9], [1, 3, 'lantern', 150, 9.9], [0, 0, 'bones', 133, 9.4],
  // Hinten rechts: Brunnen vor der alten Hofmauer
  [0, 3, 'well', 191, 10.3], [1, 3, 'barrel', 197.5, 11.4], [2, 3, 'crate', 183, 11.4, 0.5], [2, 3, 'lantern', 198.5, 9.4], [0, 1, 'fern', 198, 9.9], [1, 3, 'urn', 185, 9],
  // Hinten links: Standbild
  [0, 1, 'statue_broken', 249.5, 11.9], [2, 3, 'statue', 249.5, 11.9], [2, 3, 'candles', 248.5, 10.9], [1, 3, 'candles', 252.5, 10.7], [0, 1, 'roots', 253.5, 12.6],
  // Links: Vorratswagen und ein drittes Zelt
  [0, 3, 'tent', -70, 11.3, -0.15], [0, 3, 'cart', -46, 11, 1.2], [1, 3, 'crate', -57, 10.8, 0.2], [2, 3, 'crate', -59.5, 12.1, 0.7], [1, 3, 'barrel', -61.5, 9.9], [1, 3, 'lantern', -53, 9.5], [0, 0, 'rubble', -57, 10.8, 0, 0.8],
  // Vorn links und rechts: niedrig – Tisch, Brennholz, Säcke
  [1, 3, 'table', -5, 10.7, 0.15], [0, 3, 'log', 5, 10.8, 0.2], [2, 3, 'barrel', 11, 10], [1, 3, 'urn', 0.5, 9.5], [0, 1, 'fern', -13, 10.6], [0, 0, 'pillar_broken', -5, 11], [3, 3, 'lantern', 14, 10],
  [0, 3, 'log', 65, 11.4, 0.1], [1, 3, 'log', 74.5, 11.2, -0.12], [0, 3, 'crate', 83, 10.8, 0.3], [1, 3, 'crate', 87.5, 11.9, 0.8], [2, 3, 'barrel', 88.5, 10.4], [0, 1, 'bush', 57, 12], [2, 3, 'lantern', 92.5, 10.2], [0, 0, 'rubble', 90, 10.6, 0, 0.7],
];
/** Zeltwiese vorn rechts: Wer von einer Expedition kommt, schläft hier. */
const TENTS: Row[] = [
  [0, 3, 'tent', -3.2, -2.6, 0.5], [1, 3, 'tent', 1.6, -3.4, -0.2], [2, 3, 'tent', 5.6, -1.2, -0.9], [0, 0, 'rubble', 1.6, -3, 0, 0.7], [0, 3, 'crate', -0.8, -3.6, 0.4], [1, 3, 'barrel', -0.6, -2.4], [2, 3, 'crate', 3.9, -3.3, 0.2], [0, 3, 'log', 0.4, 1.7, 0.2], [1, 3, 'log', -2.8, 1.5, -0.4], [0, 3, 'stump', 2.6, 1.4],
  [0, 3, 'fence', 3.4, 4.4, 0.1], [0, 3, 'fence', 5.3, 4.1, 0.2], [1, 3, 'fence', 7.1, 3.6, 0.35], [1, 3, 'weapon_rack', -5.6, -1.2, 1.2], [1, 3, 'lantern', -1.2, -0.9], [2, 3, 'brazier', 1.7, -0.3, 0, 0.9], [0, 0, 'bones', 0.6, 0.2], [0, 1, 'banner_torn', 3.8, -2.2], [2, 3, 'table', 4.9, 1.6, 0.5], [3, 3, 'urn', -4.6, 0.4],
];
/** Uferwiese vor dem Platz: Boot, Reusen und ein Stamm mit Blick auf den See. */
const LAKE: Row[] = [
  [0, 3, 'cart', -2.6, 1.2, 0.7], [0, 3, 'stump', 1.6, 1.8], [0, 3, 'log', 3.6, 2.2, 0.35], [1, 3, 'crate', -0.6, 2.2, 0.3], [2, 3, 'barrel', -1.7, 3.3], [0, 3, 'rock', 4.6, -1.2, 0, 0.8], [0, 1, 'rubble', 0.6, -0.4, 0, 0.7], [1, 3, 'lantern', 2.3, 2.9], [0, 3, 'bush', -1.2, -0.8], [0, 3, 'bush', 2.6, -0.6], [0, 3, 'roots', 4.4, 0.4],
];
const SMITHY: Row[] = [
  // Kohle links der Esse, Waffen rechts, Fuhrwerk am Tor
  [0, 3, 'obsidian', -5, 2.4, 0.4, 0.55], [1, 3, 'obsidian', -6, 3.1, 1.2, 0.5], [2, 3, 'obsidian', -5.2, 3.6, 2.6, 0.42], [0, 3, 'barrel', -4.1, 0.9], [0, 3, 'chain_pillar', -7.4, 1.2, 0.5], [0, 3, 'cart', -7, 8.6, 1.1],
  [0, 3, 'weapon_rack', 6.8, 2.2, -0.7], [1, 3, 'weapon_rack', 8.4, 4, -1.1], [2, 3, 'weapon_rack', 9.2, 6.1, -1.4], [1, 3, 'crate', -7.6, 2.9, 0.2], [2, 3, 'crate', -4.6, -0.5, 0.7], [3, 3, 'crate', 6.4, 1, 0.4], [1, 3, 'table', 6.2, 8.4, -0.8], [1, 3, 'log', 8.3, 7.9, 0.2], [2, 3, 'barrel', 4.9, 1.2], [3, 3, 'barrel', 5.6, 0.4],
  [0, 0, 'rubble', -3.6, 6.4], [0, 1, 'rubble', 5.2, 6.7], [0, 0, 'rubble', 7.6, 5], [0, 0, 'pillar_broken', -3.8, 4.4], [0, 0, 'log', 6, 8.8, 0.9], [0, 3, 'wall_ruin', 10.6, 5, 1.4], [0, 1, 'banner_torn', 4.6, 1.8, 0.1], [0, 0, 'charred_tree', 6.4, 1], [0, 1, 'vines', 3.4, 2.4], [0, 0, 'fern', 4.6, 9], [0, 0, 'fern', -5.4, 6.8],
  [1, 1, 'torch', -3.4, 4.6], [2, 3, 'brazier', -3.5, 4.8], [1, 1, 'torch', 4.4, 8], [2, 2, 'lantern', 4.4, 6.6], [3, 3, 'brazier', 4.4, 6.8], [2, 3, 'lantern', -5.2, 8.7], [2, 3, 'banner', -4, 3.3, 0.2], [3, 3, 'banner', 5.1, 2.6, -0.1], [3, 3, 'banner', -4.3, 6.2, 0.3],
];
const ARCHIVE: Row[] = [
  // Regale an den Hallenwänden unter freiem Himmel
  [0, 3, 'bookshelf', 0.4, -6, 0], [1, 3, 'bookshelf', 2.1, -6, 0], [0, 3, 'bookshelf', 3.8, -6, 0], [2, 3, 'bookshelf', 5.5, -6, 0], [1, 3, 'bookshelf', -7.6, -4.7, 1.57], [2, 3, 'bookshelf', -5.4, -6, 0], [3, 3, 'bookshelf', -3.7, -6, 0], [2, 3, 'bookshelf', -4, 6, 3.14], [3, 3, 'bookshelf', -5.7, 6, 3.14], [0, 3, 'bookshelf', 6.2, 6, 3.14], [1, 3, 'bookshelf', -7.6, 4.7, 1.57],
  [0, 0, 'pillar_broken', 2.4, -3.3], [1, 3, 'pillar', 2.4, -3.3], [0, 1, 'pillar_broken', 5.8, -3.3], [2, 3, 'pillar', 5.8, -3.3], [0, 3, 'pillar', 5.8, 3.3], [0, 2, 'pillar_broken', -1.6, -3.6], [3, 3, 'pillar', -1.6, -3.6],
  [0, 0, 'rubble', 4, -4.4], [0, 0, 'rubble', 7, 4.6], [0, 1, 'rubble', -2.4, 5.8], [0, 0, 'rubble', -0.8, -5], [0, 1, 'statue_broken', 7.4, -5.4, -0.6], [2, 3, 'statue', 7.4, -5.4, -0.6], [0, 1, 'roots', 3.4, 4.5], [0, 0, 'fern', 6.9, -2.9], [0, 1, 'fern', -5.9, 5.4], [0, 0, 'fern', 1.2, -4.7], [0, 0, 'vines', -5, -5.4],
  [1, 3, 'table', 0.4, -4.1, 0.1], [2, 3, 'table', 4.1, -4.3, -0.1], [0, 3, 'candles', 1.3, -4.6], [1, 3, 'candles', -0.6, -4.7], [2, 3, 'candles', 3.2, -4.9], [3, 3, 'candles', 5, -4.9], [1, 1, 'lantern', 3.9, -2.9], [2, 3, 'lantern', 4.1, -2.9], [2, 3, 'lantern', 3.8, 3.1], [3, 3, 'brazier', 7.8, 4.8], [2, 3, 'crate', -2.4, 5.6, 0.2], [3, 3, 'urn', 6.3, -4.8], [3, 3, 'banner', -1, -2.8, 1.57], [3, 3, 'banner', -2.8, 4.5, 1.57], [3, 3, 'rune_stone', -0.8, 5.9, 3],
];
const SANCTUARY: Row[] = [
  [0, 1, 'pillar_broken', 8, -3.2], [2, 3, 'pillar', 8, -3.2], [0, 0, 'pillar_broken', -0.6, 4.9], [1, 3, 'pillar', -0.6, 4.9], [0, 2, 'pillar_broken', 5.6, 4.7], [3, 3, 'pillar', 5.6, 4.7], [0, 1, 'statue_broken', 8.4, 4, 3.1], [2, 3, 'statue', 8.4, 4, 3.1],
  [0, 0, 'rubble', 10, 4], [0, 1, 'fern', 3.2, -4.4], [0, 0, 'fern', 7.6, 3], [0, 0, 'bush', 9.9, 5.2], [0, 1, 'vines', 1.4, 4.4], [0, 1, 'roots', 7.6, 5.6], [0, 0, 'mushroom_glow', -0.6, 5.9],
  [0, 3, 'candles', 4.1, -1.9], [1, 3, 'candles', 6, 3.3], [1, 3, 'candles', 7.8, 3.9], [3, 3, 'candles', 8.6, 3.4], [1, 3, 'urn', 4.6, 5.3], [2, 3, 'urn', 6.7, 5], [2, 3, 'crystal_blue', 9.4, -4.4, 0, 0.7], [3, 3, 'crystal_blue', 10, 4.4, 0, 0.7], [1, 3, 'mushroom_glow', 0.4, -7.4], [3, 3, 'mushroom_glow', 11.6, 4], [2, 3, 'lantern', 6.9, -3.1], [3, 3, 'banner', 9, -2.9, 1.35], [3, 3, 'banner', 1.2, 4.2, 1.35], [3, 3, 'brazier', 7, 3.7],
];
const MARKET: Row[] = [
  // Nordseite der Gasse: Stand und Auslagen; Südseite: Fuhrwerke, niedriger Zaun zur Zeltwiese
  [0, 3, 'table', -4.8, 1.5], [1, 3, 'table', -7.2, 1.4], [2, 3, 'table', -9.4, 1.3], [0, 3, 'cart', 7, 1.6, 1.3], [1, 3, 'crate', -6, 0, 0.3], [2, 3, 'crate', -3.8, 0, 0.7], [2, 3, 'barrel', -8.3, 0], [3, 3, 'barrel', -7.3, -0.2], [3, 3, 'crate', -9.6, -0.2, 0.2], [2, 3, 'barrel', 4.7, 0], [3, 3, 'crate', 5.8, 0.3, 0.5], [3, 3, 'urn', -8.3, 0.9],
  [0, 3, 'fence', -6.4, 10.2, 0.05], [0, 3, 'fence', -4.5, 10.3, -0.05], [0, 3, 'fence', 1, 10.5, 0.1], [2, 3, 'fence', 2.9, 10.4, -0.06], [1, 3, 'table', 0, 8.9, 3.1], [2, 3, 'table', -2.3, 9, 3.2], [1, 3, 'cart', -8.7, 9.7, -1.2], [2, 3, 'crate', 1.6, 9.2, 0.4], [3, 3, 'crate', 2.8, 9.2, 0.9], [2, 3, 'barrel', -6.6, 8.4], [3, 3, 'barrel', -3.9, 9.2],
  [0, 0, 'rubble', -7.2, 1.2], [0, 0, 'rubble', 0.2, 9], [0, 1, 'rubble', -2.4, 9.3], [0, 0, 'cart', -8.7, 9.7, -0.2], [0, 1, 'banner_torn', -3.4, 1.9, 0.2], [0, 0, 'crate', -9.6, 1.6, 1], [0, 0, 'bones', -5.9, 2.3], [0, 1, 'vines', -5.1, 9.2], [0, 0, 'fern', 4.6, 9.2], [0, 0, 'fern', 4.6, 1.2], [0, 0, 'bush', -10.2, 9.2],
  [1, 3, 'lantern', -3.6, 1.7], [1, 3, 'lantern', 1.5, 8.4], [2, 3, 'lantern', -8.3, 2], [2, 3, 'lantern', -3.7, 8.4], [3, 3, 'lantern', -7.3, 8.9], [2, 3, 'banner', -6, 1.8, 0.1], [3, 3, 'banner', -11.3, 1.4, 0.1], [3, 3, 'banner', 9.4, 1.4, -0.2],
];
const TRAINING: Row[] = [
  [0, 3, 'weapon_rack', 8.4, -1.8, -1.57], [1, 3, 'weapon_rack', 8.4, 0.2, -1.57], [2, 3, 'weapon_rack', 8.4, 2.2, -1.57], [1, 3, 'barrel', 8.6, -3.4], [2, 3, 'crate', 8.5, 4, 0.2], [3, 3, 'crate', 8.2, 5.1, 0.6], [2, 3, 'table', -7.1, 3.6, 1.4], [1, 3, 'log', -6, 6.5, 1.57], [1, 3, 'log', 5.8, 6.5, 1.57],
  [0, 1, 'rubble', 8.4, 6], [0, 1, 'banner_torn', -8.8, -4], [0, 0, 'banner_torn', 8.8, 4], [0, 0, 'bones', -7.4, 6], [0, 0, 'log', 6.4, 6.8, 1.2], [0, 1, 'bush', -9.2, 6.2], [0, 0, 'fern', 8.8, 1.4], [0, 0, 'fern', -5.2, 7.2],
  [1, 1, 'torch', -6.8, 5.2], [2, 3, 'brazier', -6.8, 5.2], [1, 1, 'torch', 8.9, -4.6], [2, 3, 'brazier', 8.4, -5], [3, 3, 'brazier', 7.2, 6], [2, 3, 'banner', -7.2, -6, 0.8], [2, 3, 'banner', 3.6, -7, 0], [3, 3, 'banner', 0.4, -7.1, 0], [3, 3, 'banner', 8.9, 3.1, -1.57], [2, 3, 'lantern', 0.8, 6.9],
];
// ---------------------------------------------------------------- Ausstattung
/** Stattet alle Orte aus. Jeder Ort hat seinen eigenen Zufallsstrom. */
export function furnish(c: MapCanvas, level: (b: BuildingId) => number, plaza: number) {
  const scene = (salt: number, p: XZ, rot = 0) => { const q = at(...p); return new Scene(c, new Rng(hash2(SEED, salt)), q.x, q.z, rot); };
  dressPlaza(scene(1, [0, 0]), plaza);
  dressPortal(scene(2, SITES[0]!.pos, Q), level('portal'));
  dress(scene(3, SITES[1]!.pos), level('smithy'), SMITHY);
  dress(scene(4, HALL), level('archive'), ARCHIVE);
  dress(scene(5, SITES[3]!.pos), level('sanctuary'), SANCTUARY);
  dress(scene(6, SITES[4]!.pos), level('market'), MARKET);
  dressTraining(scene(7, SAND), level('training'));
  dressNooks(scene, plaza); dress(scene(14, CAMP), plaza, TENTS); dress(scene(15, SHORE), plaza, LAKE);
  SITES.forEach((s, i) => { if (s.id !== 'portal') wayside(c, s, level(s.id), new Rng(hash2(SEED, 40 + i))); });
}
function dressPlaza(s: Stage, l: number) {
  for (const [a, b, kind, deg, r, rot = 0, scale = 1] of PLAZA) if (l >= a && l <= b) { const w = (deg * Math.PI) / 180; s.put(kind, Math.sin(w) * r, Math.cos(w) * r, w + Math.PI + rot, { scale, onLane: r < 6 }); }
  // Reste der alten Hofmauer stehen nur noch hinten, mit Lücken
  for (let i = 0; i < 3; i++) {
    const w = ((183 + i * 8.5) * Math.PI) / 180, R = PLAZA_R + 3.1, whole = l > 1 || (i + (l ? 0 : 1)) % 3 !== 1; s.put(whole ? 'wall_ruin' : 'rubble', Math.sin(w) * R, Math.cos(w) * R, w, { scale: whole ? 1 : 0.8, inSolid: true });
  }
  // Laternen und Banner an den Mündungen der hinteren und seitlichen Wege
  for (const w of SITES) { if (w.id === 'portal' || w.id === 'training') continue; const a = mouth(w); for (const d of [-0.25, 0.25]) { const x = Math.sin(a + d) * 10.1, z = Math.cos(a + d) * 10.1; if (l > 2 || (l === 2 && d > 0)) s.put('banner', x, z, a + Math.PI); else if (!l && d > 0) s.put('banner_torn', x, z, a + 2.8); } }
}

/** Lokal: Portal im Ursprung, Feuer bei z = 19.5. */
function dressPortal(s: Stage, l: number) {
  for (let i = 0; i < 3; i++) for (const k of [-1, 1]) {
    const z = 5.2 + i * 2.2, whole = l > 1 || (l === 1 ? i < 2 || k > 0 : i === 0 && k > 0) || (i === 2 && k < 0);
    s.put(whole ? 'pillar' : 'pillar_broken', k * 3.5, z, 0, { tall: true }); if (!whole) s.put('rubble', k * 4.9, z + 0.4, i, { scale: 0.6 });
    if (l > 0 && i < l) s.put(l === 1 ? 'torch' : 'brazier', k * 3.5, z + 1.1); else if (i < 3) s.put('candles', k * 3, z + 1.2);
    if (l === 3 && i > 0) s.put('banner', k * 4.6, z, -k * 1.57);
  }
  dress(s, l, [[0, 3, 'rune_stone', 3.5, -0.7, -0.7], [0, 3, 'rune_stone', -3.4, -1, 0.7], [0, 1, 'banner_torn', -4, 0.3, 0.5], [2, 3, 'banner', -4, 0.3, 0.5], [0, 1, 'vines', 2.3, 1.5], [0, 0, 'skull_pile', 3.6, 0.6], [1, 3, 'crystal_violet', 2.4, -2.5, 0, 0.7], [2, 3, 'crystal_violet', -2.2, -2.6, 0, 0.8], [3, 3, 'eclipse_shard', 0, -3.4, 0, 0.7]]);
}
function dressTraining(s: Stage, l: number) {
  // Umzäunung; Lücken lassen die Wege frei, fehlende Latten verraten den Zustand
  const fence = (n: number, x0: number, z0: number, x1: number, z1: number, rot: number, salt: number) => { for (let i = 0; i <= n; i++) if (l > 1 || (i * 5 + salt) % (l ? 4 : 2) !== 0) s.put('fence', x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, rot + (l ? 0 : s.rng.range(-0.25, 0.25))); };
  fence(8, -6.6, 7.7, 6.6, 7.7, 0, 0); fence(6, -8.5, -1.8, -8.5, 5, 1.57, 1); fence(6, 9.5, -4.8, 9.5, 5, 1.57, 2); fence(6, -5, -7.7, 5, -7.7, 0, 3);
  dress(s, l, TRAINING);
}
function dressNooks(scene: (salt: number, p: XZ, rot?: number) => Stage, l: number) {
  const g = scene(11, NOOKS[0]!.pos), t = scene(12, NOOKS[1]!.pos), j = scene(13, NOOKS[2]!.pos);
  // Gräber derer, die nicht zurückkehrten: die Bewohner stellen Kerzen auf, sobald wieder jemand da ist
  for (const [x, z] of [[-2.9, -0.9], [-1.4, -1.4], [1.9, -1.4], [3.4, -1], [-2.6, -2.6], [-0.9, -3.1], [0.8, -3.1], [3, -2.7]] as const) g.put('gravestone', x, z, g.rng.range(-0.15, 0.15));
  dress(g, l, [[0, 3, 'tree_dead', 4.5, -2.3], [0, 3, 'candles', 1.3, -0.4], [1, 3, 'candles', -1.6, -0.7], [2, 3, 'candles', 2.6, -0.2], [1, 3, 'lantern', -2.2, 0], [3, 3, 'candles', -3, -0.4], [2, 3, 'urn', 1.9, -2.6], [0, 0, 'fern', -0.4, -2.6], [0, 1, 'fern', 3.6, -2.4]]);
  // Alte Linde auf der Klippe
  t.paint(3.6, G.moss, 1, 1.8, 0); t.put('tree_giant', 2.3, -0.4, 0, { tall: true }); t.put('roots', 0.4, 1.4, 0.6); t.put('roots', 3, 1.9, -0.4);
  dress(t, l, [[0, 3, 'log', -0.5, 3.6, 1.2], [1, 3, 'lantern', 4.1, 1.9], [0, 3, 'mushroom_glow', 3.9, 1.5], [2, 3, 'mushroom_glow', 0.9, -2.9], [3, 3, 'lantern', 2, -4], [3, 3, 'candles', 0.9, 2], [0, 0, 'bones', 0.4, 2.4]]);
  // Steg: hier legten einst Boote an
  dress(j, l, [[0, 3, 'barrel', -2.6, -0.8], [0, 3, 'crate', -3.1, 0.4, 0.4], [1, 3, 'lantern', 2.3, -0.5], [2, 3, 'barrel', 3.9, -1.2], [0, 0, 'stump', 3.3, -1.1], [0, 0, 'bones', 2.6, -1.4]]);
  for (const k of [-1, 1]) for (const z of [0.6, 2.8, 5, 6.7]) if (l > 0 || z !== 2.8) j.put('bridge_rail', k * 1.5, z, 1.57, { onLane: true });
  if (l > 1) j.put('lantern', 1.3, 6.6, 0, { onLane: true, collide: 0 });
}
/** Licht und Leben entlang der Wege, versetzt auf beiden Seiten; am Heiligtum ein Kerzenweg. */
function wayside(c: MapCanvas, s: Site, l: number, rng: Rng) {
  const holy = s.id === 'sanctuary', step = holy ? 2 : 4;
  for (let i = 9, n = 0; i < s.way.length - 3; i += step, n++) {
    const p = s.way[i]!, q = s.way[i + 1]!, a = Math.atan2(q.x - p.x, q.z - p.z), t = new Scene(c, rng, p.x, p.z, a);
    for (const k of [-1, 1]) {
      const near = n % 2 === (k > 0 ? 0 : 1);
      if (holy) { if (l > 1 || (l === 1 ? near : n % 3 === 0 && near)) t.put('candles', k * 2.3, 0, 0, near ? {} : { light: false }); if (l === 3 && near) t.put('lantern', k * 3, 0.9, -k * 1.57); }
      else if (l === 3 || (l === 2 && near) || (l === 1 && near && n % 2 === 0)) t.put('lantern', k * 3, 0, -k * 1.57);
      else if (l < 2) t.put(rng.chance(0.4) ? 'rubble' : 'fern', k * 3.1, 0, 0, { scale: 0.7 });
    }
  }
}
