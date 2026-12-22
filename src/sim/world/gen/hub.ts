/**
 * Heimatbasis „Die Letzte Glut“: von Hand entworfener Hof um das große Feuer.
 * Gelände, Wege, Gebäude und Objekte sind immer gleich; nur die Ausstattung (Requisiten, Licht, Bodenbelag) folgt den Ausbaustufen.
 * Kamera blickt nach (-x, -z): Portal liegt „oben“ in der Achse Startpunkt–Feuer, hohe Bauten im Norden und Westen, flache Ufer im Süden.
 */
import type { BuildingId, PropKind } from '../../../contracts/ids';
import type { LevelMap, MapRoom, MapSpec } from '../../../contracts/sim';
import { TAU, clamp } from '../../../core/math';
import { Rng, hash2 } from '../../../core/rng';
import { GROUND as G, MapCanvas, SOLID, sdBox, sdCircle, sdEllipse, type PropOpts, type Pt, type Sdf } from './canvas';
import { edge, scatter } from './regions/shared';
import { Stage } from './stage';

const W = 96, H = 96, SEED = 0x61c7, F: Pt = { x: 48, z: 50 }, Q = Math.PI / 4;
type XZ = readonly [number, number];
const at = (dx: number, dz: number): Pt => ({ x: F.x + dx, z: F.z + dz });

/** Glatte Kurve durch Stützpunkte (Versatz zum Feuer), etwa ein Punkt je Meter. */
function curve(...k: XZ[]): Pt[] {
  const out: Pt[] = [], p = (i: number) => k[clamp(i, 0, k.length - 1)]!;
  for (let i = 0; i + 1 < k.length; i++) {
    const a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2), n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1])));
    const f = (j: 0 | 1, t: number) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3);
    for (let s = 0; s < n; s++) out.push(at(f(0, s / n), f(1, s / n)));
  }
  const e = p(k.length - 1); out.push(at(e[0], e[1])); return out;
}

interface Site {
  id: BuildingId; kind: PropKind; name: string; npc: string; npcName: string; place: string;
  /** Gebäude, Versatz zum Feuer */ pos: XZ; rot: number;
  /** Abstand des Eingangs vor der Gebäudemitte */ front: number; /** Platz des Bewohners, Versatz zum Gebäude in Weltachsen */ host: XZ;
  /** Ortsmitte und Radius für Karte und Minimap */ hub: XZ; r: number; way: Pt[]; glow: string;
}
const SITES: Site[] = [
  { id: 'portal', kind: 'b_portal', name: 'Expeditionsportal', npc: 'veyra', npcName: 'Veyra', place: 'Weg der Aufbrechenden', pos: [-13.8, -13.8], rot: Q, front: 3.6, host: [-0.7, 3.9], hub: [-12.5, -12.5], r: 6, way: curve([-3, -3], [-11, -11]), glow: '#9d68ff' },
  { id: 'smithy', kind: 'b_smithy', name: 'Schmiede', npc: 'brannoc', npcName: 'Brannoc', place: 'Der Schmiedehof', pos: [8, -25], rot: 0.12, front: 4.8, host: [3.9, 3.9], hub: [9, -20], r: 9, way: curve([1, -5], [3.5, -11.5], [7.4, -16.5], [8.5, -20.2]), glow: '#ff7a30' },
  { id: 'archive', kind: 'b_archive', name: 'Archiv', npc: 'ysolde', npcName: 'Ysolde', place: 'Halle der losen Seiten', pos: [-27.5, -1.5], rot: Math.PI / 2, front: 5, host: [3.7, 3.4], hub: [-22.5, -1.5], r: 8.5, way: curve([-5, 1.4], [-11.5, 0.9], [-17, -0.9], [-22.4, -1.5]), glow: '#a9c4ff' },
  { id: 'sanctuary', kind: 'b_sanctuary', name: 'Heiligtum', npc: 'maera', npcName: 'Maera', place: 'Der Stille Weiher', pos: [-19, 17.5], rot: 1.35, front: 5, host: [2.8, 4.6], hub: [-14, 15], r: 8.5, way: curve([-3, 5], [-4.2, 12], [-7.5, 17.2], [-14.1, 18.6]), glow: '#7fd6ff' },
  { id: 'market', kind: 'b_market', name: 'Händlerplatz', npc: 'corvin', npcName: 'Corvin', place: 'Krämergasse', pos: [24, -8.4], rot: 0, front: 4.3, host: [3.7, 3.2], hub: [22, -4], r: 9, way: curve([5, -1], [12, -3], [19, -3.4], [24, -3.6], [29.5, -2.4]), glow: '#ffc46a' },
  { id: 'training', kind: 'b_training', name: 'Trainingsplatz', npc: 'talla', npcName: 'Talla', place: 'Der Sandplatz', pos: [18, 15.5], rot: 0, front: 3, host: [-4.3, 2.4], hub: [18, 20.5], r: 9.5, way: curve([5, 6], [8, 10.5], [12, 15], [18, 18.6]), glow: '#ffb060' },
];
/** Nebenwege: verbinden die Orte untereinander, damit niemand immer über den Platz zurück muss. */
const TRAILS: Pt[][] = [
  curve([2, -19.5], [-5, -18.6], [-9.4, -15.4], [-11.6, -11.6]), // Schmiedehof – Gräber – Portalweg
  curve([-20.8, 1], [-21.4, 6.5], [-19.6, 11.5], [-14.2, 14.6], [-13.6, 18.6]), // Archiv – Heiligtum
  curve([-9, 18], [-4, 20.4], [1, 21], [9, 21]), // Heiligtum – Steg – Sandplatz
  curve([29, -2.4], [29.8, 3], [28.4, 9], [24, 14.5]), // Krämergasse – Linde – Sandplatz
];
/** Stille Orte am Rand. `near`: angrenzende Gebäudeorte */
const NOOKS: { name: string; pos: XZ; r: number; near: BuildingId[]; lore: XZ }[] = [
  { name: 'Acker der Fortgegangenen', pos: [-5, -20.5], r: 5, near: ['smithy', 'portal'], lore: [0.2, 0.7] },
  { name: 'Die Klippenlinde', pos: [31.5, 7.5], r: 5, near: ['market', 'training'], lore: [1.9, 3.6] },
  { name: 'Alter Steg', pos: [0, 24], r: 5, near: ['sanctuary', 'training'], lore: [0, 5.4] },
];
/** Hof der Halle und Sandfläche (Versatz zum Feuer) */
const HALL: XZ = [-23, -1.5], SAND: XZ = [18, 20.5], POND: XZ = [-13.8, 9.4];

/** Eigener Zufallsstrom je Ort: der Ausbau eines Gebäudes verschiebt nichts bei den Nachbarn. */
class Scene extends Stage {
  override put(kind: PropKind, lx: number, lz: number, rot = 0, o: PropOpts = {}) { return super.put(kind, lx, lz, rot, { variant: this.rng.int(0, 3), ...o }); }
}
/** Ausstattung: [ab Stufe, bis Stufe, Art, x, z, Drehung, Größe]; Koordinaten in Metern um den Ort. */
type Row = readonly [number, number, PropKind, number, number, number?, number?];
const dress = (s: Stage, level: number, rows: readonly Row[]) => { for (const [a, b, kind, x, z, rot = 0, scale = 1] of rows) if (level >= a && level <= b) s.put(kind, x, z, rot, { scale, inSolid: kind === 'wall_ruin' }); };

const PLAZA: Row[] = [
  // Nordosten: Brunnen; Westen: Standbild; Osten und Süden: Tische der Heimkehrer. Rund um den Startpunkt bleibt es leer.
  [0, 3, 'well', 6.4, -5.2], [1, 3, 'crate', 4.6, -6.2, 0.3], [2, 3, 'barrel', 5.8, -6.8], [0, 1, 'roots', 8.2, -3.8], [0, 1, 'fern', 4.8, -6.9],
  [0, 1, 'statue_broken', -7.2, 4.7, 2.15], [2, 3, 'statue', -7.2, 4.7, 2.15], [0, 1, 'bush', -8.4, 5], [2, 3, 'candles', -6.3, 4], [3, 3, 'candles', -6.9, 3.6], [1, 3, 'urn', -6.1, 5], [3, 3, 'lantern', -6.3, 5.7],
  [1, 3, 'urn', 9, 1.7], [0, 0, 'bones', 2.8, 8.9], [0, 0, 'pillar_broken', 0.8, 8.9], [1, 3, 'table', 0.9, 8.8, 0.2], [1, 3, 'barrel', 2.2, 8.95], [2, 3, 'lantern', -1.1, 9.4],
];
const SMITHY: Row[] = [
  // Kohle links der Esse, Waffen rechts, Fuhrwerk am Tor
  [0, 3, 'obsidian', -5, 2.4, 0.4, 0.55], [1, 3, 'obsidian', -6, 3.1, 1.2, 0.5], [2, 3, 'obsidian', -5.2, 3.6, 2.6, 0.42], [0, 3, 'barrel', -4.1, 0.9], [0, 3, 'chain_pillar', -7.4, 1.2, 0.5], [0, 3, 'cart', -7, 8.6, 1.1],
  [0, 3, 'weapon_rack', 6.8, 2.2, -0.7], [1, 3, 'weapon_rack', 8.4, 4, -1.1], [2, 3, 'weapon_rack', 9.2, 6.1, -1.4], [1, 3, 'crate', -7.6, 2.9, 0.2], [2, 3, 'crate', -4.6, -0.5, 0.7], [3, 3, 'crate', 6.4, 1, 0.4], [1, 3, 'table', 6.2, 8.4, -0.8], [1, 3, 'log', 8.3, 7.9, 0.2], [2, 3, 'barrel', 4.9, 1.2], [3, 3, 'barrel', 5.6, 0.4],
  [0, 0, 'rubble', -3.6, 6.4], [0, 1, 'rubble', 5.2, 6.7], [0, 0, 'rubble', 7.6, 5], [0, 0, 'pillar_broken', -3.8, 4.4], [0, 0, 'log', 6, 8.8, 0.9], [0, 3, 'wall_ruin', 10.6, 5, 1.4], [0, 1, 'banner_torn', 4.6, 1.8, 0.1], [0, 0, 'charred_tree', 6.4, 1], [0, 1, 'vines', 3.4, 2.4], [0, 0, 'fern', 4.6, 9], [0, 0, 'fern', -5.4, 6.8],
  [1, 1, 'torch', -3.4, 4.6], [2, 3, 'brazier', -3.5, 4.8], [1, 1, 'torch', 4.4, 8], [2, 2, 'lantern', 4.4, 6.6], [3, 3, 'brazier', 4.4, 6.8], [2, 3, 'lantern', -5.2, 8.7], [3, 3, 'lantern', 6.9, 6.6], [2, 3, 'banner', -4, 3.3, 0.2], [3, 3, 'banner', 5.1, 2.6, -0.1], [3, 3, 'banner', -4.3, 6.2, 0.3],
];
const ARCHIVE: Row[] = [
  // Regale an den Hallenwänden unter freiem Himmel
  [0, 3, 'bookshelf', 0.4, -6, 0], [1, 3, 'bookshelf', 2.1, -6, 0], [0, 3, 'bookshelf', 3.8, -6, 0], [2, 3, 'bookshelf', 5.5, -6, 0], [1, 3, 'bookshelf', -7.6, -4.7, 1.57], [2, 3, 'bookshelf', -5.4, -6, 0], [3, 3, 'bookshelf', -3.7, -6, 0], [2, 3, 'bookshelf', -4, 6, 3.14], [3, 3, 'bookshelf', -5.7, 6, 3.14], [0, 3, 'bookshelf', 6.2, 6, 3.14], [1, 3, 'bookshelf', -7.6, 4.7, 1.57],
  [0, 0, 'pillar_broken', 2.4, -3.3], [1, 3, 'pillar', 2.4, -3.3], [0, 1, 'pillar_broken', 5.8, -3.3], [2, 3, 'pillar', 5.8, -3.3], [0, 3, 'pillar', 5.8, 3.3], [0, 2, 'pillar_broken', -1.6, -3.6], [3, 3, 'pillar', -1.6, -3.6],
  [0, 0, 'rubble', 4, -4.4], [0, 0, 'rubble', 7, 4.6], [0, 1, 'rubble', -2.4, 5.8], [0, 0, 'rubble', -0.8, -5], [0, 1, 'statue_broken', 7.4, -5.4, -0.6], [2, 3, 'statue', 7.4, -5.4, -0.6], [0, 1, 'roots', 3.4, 4.5], [0, 0, 'fern', 6.9, -2.9], [0, 1, 'fern', -5.9, 5.4], [0, 0, 'fern', 1.2, -4.7], [0, 0, 'vines', -5, -5.4],
  [1, 3, 'table', 0.4, -4.1, 0.1], [2, 3, 'table', 4.1, -4.3, -0.1], [0, 3, 'candles', 1.3, -4.6], [1, 3, 'candles', -0.6, -4.7], [2, 3, 'candles', 3.2, -4.9], [3, 3, 'candles', 5, -4.9], [1, 1, 'lantern', 3.9, -2.9], [2, 3, 'lantern', 4.1, -2.9], [2, 3, 'lantern', 3.8, 3.1], [3, 3, 'brazier', 7.6, -3.2], [3, 3, 'brazier', 7.8, 4.8], [2, 3, 'crate', -2.4, 5.6, 0.2], [3, 3, 'urn', 6.3, -4.8], [3, 3, 'banner', -1, -2.8, 1.57], [3, 3, 'banner', -2.8, 4.5, 1.57], [3, 3, 'rune_stone', -0.8, 5.9, 3],
];
const SANCTUARY: Row[] = [
  [0, 1, 'pillar_broken', 8, -3.2], [2, 3, 'pillar', 8, -3.2], [0, 0, 'pillar_broken', -0.6, 4.9], [1, 3, 'pillar', -0.6, 4.9], [0, 2, 'pillar_broken', 5.6, 4.7], [3, 3, 'pillar', 5.6, 4.7], [0, 1, 'statue_broken', 8.4, 4, 3.1], [2, 3, 'statue', 8.4, 4, 3.1],
  [0, 0, 'rubble', 10, 4], [0, 1, 'fern', 3.2, -4.4], [0, 0, 'fern', 7.6, 3], [0, 0, 'bush', 9.9, 5.2], [0, 1, 'vines', 1.4, 4.4], [0, 1, 'roots', 7.6, 5.6], [0, 0, 'mushroom_glow', -0.6, 5.9],
  [0, 3, 'candles', 4.1, -1.9], [1, 3, 'candles', 6, 3.3], [1, 3, 'candles', 7.8, 3.9], [2, 3, 'candles', 9.4, 3.9], [3, 3, 'candles', 8.6, 3.4], [1, 3, 'urn', 4.6, 5.3], [2, 3, 'urn', 6.7, 5], [2, 3, 'crystal_blue', 9.4, -4.4, 0, 0.7], [3, 3, 'crystal_blue', 10, 4.4, 0, 0.7], [1, 3, 'mushroom_glow', 0.4, -7.4], [3, 3, 'mushroom_glow', 11.6, 4], [2, 3, 'lantern', 6.9, -3.1], [3, 3, 'lantern', 4.4, 6.2], [3, 3, 'banner', 9, -2.9, 1.35], [3, 3, 'banner', 1.2, 4.2, 1.35], [3, 3, 'brazier', 7, 3.7],
];
const MARKET: Row[] = [
  // Nordseite der Gasse: Stand und Auslagen; Südseite: Fuhrwerke, alte Hausmauern
  [0, 3, 'table', -4.8, 1.5], [1, 3, 'table', -7.2, 1.4], [2, 3, 'table', -9.4, 1.3], [0, 3, 'cart', 7, 1.6, 1.3], [1, 3, 'crate', -6, 0, 0.3], [2, 3, 'crate', -3.8, 0, 0.7], [2, 3, 'barrel', -8.3, 0], [3, 3, 'barrel', -7.3, -0.2], [3, 3, 'crate', -9.6, -0.2, 0.2], [2, 3, 'barrel', 4.7, 0], [3, 3, 'crate', 5.8, 0.3, 0.5], [3, 3, 'urn', -8.3, 0.9],
  [0, 3, 'wall_ruin', -6.2, 10.6, 0.05], [0, 3, 'wall_ruin', -4.3, 10.7, -0.05], [0, 3, 'wall_ruin', 1.2, 10.9, 0.1], [1, 3, 'table', 0, 8.9, 3.1], [2, 3, 'table', -2.3, 9, 3.2], [1, 3, 'cart', -8.7, 8.6, -1.2], [2, 3, 'crate', 1.6, 9.2, 0.4], [3, 3, 'crate', 2.8, 9.2, 0.9], [2, 3, 'barrel', -6.6, 8.4], [3, 3, 'barrel', -3.9, 9.2],
  [0, 0, 'rubble', -7.2, 1.2], [0, 0, 'rubble', 0.2, 9], [0, 1, 'rubble', -2.4, 9.3], [0, 0, 'cart', -8.7, 8.6, -0.2], [0, 1, 'banner_torn', -3.4, 1.9, 0.2], [0, 0, 'crate', -9.6, 1.6, 1], [0, 0, 'bones', -5.9, 2.3], [0, 1, 'vines', -5.1, 9.2], [0, 0, 'fern', 4.6, 9.2], [0, 0, 'fern', 4.6, 1.2], [0, 0, 'bush', -10.2, 9.2],
  [1, 3, 'lantern', -3.6, 1.7], [1, 3, 'lantern', 1.5, 8.4], [2, 3, 'lantern', -8.3, 2], [2, 3, 'lantern', -3.7, 8.4], [3, 3, 'lantern', 5.4, 1.4], [3, 3, 'lantern', -7.3, 8.9], [2, 3, 'banner', -6, 1.8, 0.1], [3, 3, 'banner', -10.7, 1.6, 0.1], [3, 3, 'banner', -1.2, 9.4, 3.1],
];
const TRAINING: Row[] = [
  [0, 3, 'weapon_rack', 8.4, -1.8, -1.57], [1, 3, 'weapon_rack', 8.4, 0.2, -1.57], [2, 3, 'weapon_rack', 8.4, 2.2, -1.57], [1, 3, 'barrel', 8.6, -3.4], [2, 3, 'crate', 8.5, 4, 0.2], [3, 3, 'crate', 8.2, 5.1, 0.6], [2, 3, 'table', -7.9, -2.2, 1.4], [1, 3, 'log', -6, 6.5, 1.57], [1, 3, 'log', 5.8, 6.5, 1.57],
  [0, 1, 'rubble', 8.4, 6], [0, 1, 'banner_torn', -8.8, -4], [0, 0, 'banner_torn', 8.8, 4], [0, 0, 'bones', -7.4, 6], [0, 0, 'log', 6.4, 6.8, 1.2], [0, 1, 'bush', -9.2, 6.2], [0, 0, 'fern', 8.8, 1.4], [0, 0, 'fern', -5.2, 7.2],
  [1, 1, 'torch', -8.7, 4.6], [2, 3, 'brazier', -8.7, 4.6], [1, 1, 'torch', 8.9, -4.6], [2, 3, 'brazier', 8.4, -5], [3, 3, 'brazier', 8, 6.4], [2, 3, 'banner', -8.9, -3.9, 0.8], [2, 3, 'banner', 3.6, -7, 0], [3, 3, 'banner', 0.4, -7.1, 0], [3, 3, 'banner', 8.9, 3.1, -1.57], [2, 3, 'lantern', 0, 7], [3, 3, 'lantern', -2.6, -7],
];

const levelsOf = (spec: MapSpec) => (b: BuildingId) => clamp(Math.floor(spec.buildings[b] ?? 0), 0, 3);

export function generateHub(spec: MapSpec): LevelMap {
  const level = levelsOf(spec), c = new MapCanvas(W, H, new Rng(SEED), SOLID.forest, G.grass);
  /** Der Platz lebt vom Ausbau aller Gebäude. */
  const plaza = Math.floor(SITES.reduce((n, s) => n + level(s.id), 0) / SITES.length);
  land(c); lanes(c);
  c.block(sdEllipse(at(...POND).x, at(...POND).z, 4.6, 3.1, 0.15), at(...POND), 7, SOLID.water, 0.7);
  place(c, spec, level);
  nature(c);
  floors(c, level, plaza);

  const scene = (salt: number, p: XZ, rot = 0) => { const q = at(...p); return new Scene(c, new Rng(hash2(SEED, salt)), q.x, q.z, rot); };
  dressPlaza(scene(1, [0, 0]), plaza);
  dressPortal(scene(2, SITES[0]!.pos, Q), level('portal'));
  dress(scene(3, SITES[1]!.pos), level('smithy'), SMITHY);
  dress(scene(4, HALL), level('archive'), ARCHIVE);
  dress(scene(5, SITES[3]!.pos), level('sanctuary'), SANCTUARY);
  dress(scene(6, SITES[4]!.pos), level('market'), MARKET);
  dressTraining(scene(7, SAND), level('training'));
  dressNooks(scene, plaza);
  SITES.forEach((s, i) => { if (s.id !== 'portal') wayside(c, s, level(s.id), new Rng(hash2(SEED, 40 + i))); });

  const start = { x: F.x + 4.35, z: F.z + 4.35 }; sealPockets(c, start);
  return { regionId: 'hub', seed: spec.seed, w: W, h: H, solid: c.solid, fill: c.fill, ground: c.ground, rooms: rooms(), props: c.props, lights: c.lights, interactables: c.interactables, gates: [], spawn: { ...start, facing: -Math.PI + Q }, arena: null };
}

// ---------------------------------------------------------------- Gelände
/** Formen der Orte; auch für Bodenbelag und Schutzflächen verwendet. `grow` weitet (negativ: schrumpft). */
const shapes = (grow = 0): { sd: Sdf; o: Pt; reach: number; rough: number }[] => {
  const s = (sd: Sdf, x: number, z: number, reach: number, rough: number) => ({ sd: (px: number, pz: number) => sd(px, pz) - grow, o: at(x, z), reach: reach + Math.max(0, grow), rough });
  const circle = (x: number, z: number, r: number, rough: number) => s(sdCircle(F.x + x, F.z + z, r), x, z, r + 3, rough), oval = (x: number, z: number, rx: number, rz: number, rough: number) => s(sdEllipse(F.x + x, F.z + z, rx, rz), x, z, Math.max(rx, rz) + 3, rough);
  const box = (x: number, z: number, hw: number, hd: number, cut: number, rough: number) => s(sdBox(F.x + x, F.z + z, hw, hd, 0, cut), x, z, hw + hd, rough);
  return [
    oval(0, 0, 12.6, 11.8, 1.6), circle(-12.9, -13.5, 5.2, 0.7), // Platz, Portal
    oval(8.8, -20, 10.8, 7.6, 1.5), circle(8, -25, 4.8, 0.8), // Schmiedehof
    box(HALL[0], HALL[1], 8.7, 7.2, 1.5, 0.3), // Halle
    oval(-14.5, 18, 9.5, 6.6, 1.4), circle(-19, 17.5, 5, 0.8), circle(POND[0], POND[1], 6.4, 1.2), // Heiligtum und Weiher
    box(22, -3.4, 11.6, 5.9, 1, 0.6), box(24, -8.4, 4.4, 3.8, 1, 0.4), // Gasse
    box(SAND[0], SAND[1], 10.6, 8.8, 3, 0.9), // Sandplatz
    circle(-5, -20.5, 5.6, 1.5), circle(31.2, 7.5, 5.8, 1.3), circle(0, 21.5, 5.2, 1.4), // stille Orte
  ];
};
function land(c: MapCanvas) {
  // Umland: Abgrund hinter dem Portal, Fels im Norden und Osten, Ruinenfeld im Westen, Hofmauern an der Gasse, See im Süden
  const tint = (sd: Sdf, x: number, z: number, reach: number, fill: number, rough: number) => c.tint(sd, at(x, z), reach, fill, rough);
  tint(sdEllipse(F.x + 12, F.z - 38, 30, 14, 0.05), 12, -38, 36, SOLID.cliff, 2.5); tint(sdCircle(F.x + 46, F.z + 4, 17), 46, 4, 21, SOLID.cliff, 2.5);
  tint(sdCircle(F.x - 25, F.z - 27, 17), -25, -27, 21, SOLID.void, 2); tint(sdBox(F.x - 25, F.z - 1.5, 14, 9.6, 0, 3), -25, -1.5, 26, SOLID.ruin, 1.5);
  tint(sdBox(F.x + 21, F.z - 4, 13.2, 9.6, 0, 3), 21, -4, 25, SOLID.wall, 0.8);
  tint(sdEllipse(F.x - 4, F.z + 40, 46, 14.5), -4, 40, 52, SOLID.water, 2); tint(sdCircle(F.x - 33, F.z + 23, 10.5), -33, 23, 14, SOLID.water, 2);
  for (const s of shapes()) c.carve(s.sd, s.o, s.reach, G.grass, s.rough);
  for (const s of SITES) c.carvePath(s.way, s.id === 'portal' ? 5.6 : 3.9, G.grass, 1);
  for (const t of TRAILS) c.carvePath(t, 2.3, G.grass, 0.8);
  c.carve(sdBox(F.x, F.z + 27, 1.7, 4.2), at(0, 27), 7, G.wood);
}
/** Laufwege und Bewegungsflächen, auf denen nie ein Hindernis steht. */
function lanes(c: MapCanvas) {
  for (const s of SITES) { c.keepPath(s.way, 2); const e = entry(s), h = host(s); c.keepPath([e, h], 1.1); c.keep(sdCircle(e.x, e.z, 2.1), e, 4); }
  for (const t of TRAILS) c.keepPath(t, 1.3);
  c.keep(sdCircle(F.x, F.z, 6.2), F, 8); c.keep(sdEllipse(F.x + SAND[0], F.z + SAND[1] + 0.6, 6.9, 5.4), at(...SAND), 10); c.keep(sdBox(F.x, F.z + 27, 1.6, 4), at(0, 27), 7);
}
const entry = (s: Site): Pt => at(s.pos[0] + Math.sin(s.rot) * s.front, s.pos[1] + Math.cos(s.rot) * s.front);
const host = (s: Site): Pt => at(s.pos[0] + s.host[0], s.pos[1] + s.host[1]);

/** Bewuchs an den Rändern; die Flächen der Orte bleiben für ihre Ausstattung frei. */
function nature(c: MapCanvas) {
  const lane = c.lane.slice(); for (const s of shapes(-1.6)) c.keep(s.sd, s.o, s.reach, 2);
  c.speckle(G.grass, G.moss, 8, 0.6, 21); c.speckle(G.grass, G.dirt, 5, 0.82, 22);
  edge(c, 2.6, 0.5, ['tree_pine', 'tree_dead', 'tree_pine', 'bush', 'tree_twisted'], { fill: [SOLID.forest], scale: [0.85, 1.25] });
  edge(c, 2.6, 0.45, ['rock', 'rock', 'rock_large'], { fill: [SOLID.cliff, SOLID.void], scale: [0.7, 1] }); edge(c, 1.9, 0.6, ['reeds'], { fill: [SOLID.water] }); edge(c, 2.2, 0.4, ['vines', 'fern'], { fill: [SOLID.ruin, SOLID.wall] });
  scatter(c, 1.9, 0.5, 7, 23, ['fern', 'fern', 'bush'], (g) => g === G.grass || g === G.moss);
  c.lane.set(lane);
}
/** Bodenbelag: je Stufe geschlossener und weniger überwachsen. */
function floors(c: MapCanvas, level: (b: BuildingId) => number, plaza: number) {
  const worn = (sd: Sdf, o: Pt, reach: number, l: number, to: number = G.moss) => { if (l < 3) c.paint(sd, o, reach, to, 0, [0.42, 0.33, 0.22][l]!); };
  const disc = (x: number, z: number, r: number, g: number, rough = 1) => c.paint(sdCircle(F.x + x, F.z + z, r), at(x, z), r + 3, g, rough);
  disc(0, 0, 9.6, G.stone, 1.2); worn(sdCircle(F.x, F.z, 11), F, 12, plaza);
  for (const s of SITES) {
    const l = level(s.id); c.paintPath(s.way, [1.5, 1.9, 2.1, 2.3][l]!, G.path, l < 2 ? 0.8 : 0.4); if (l > 1 && s.id !== 'training') c.paintPath(s.way, l === 2 ? 1 : 1.5, G.stone, 0.3);
    c.paint(sdCircle(at(...s.pos).x, at(...s.pos).z, 4.4), at(...s.pos), 7, s.id === 'training' ? G.dirt : G.stone, 0.8);
  }
  for (const t of TRAILS) c.paintPath(t, 0.9, G.dirt, 0.7);
  disc(0, 0, 4.4, G.tile, 0.3); disc(0, 0, 2.7, plaza > 1 ? G.ember : G.ash, 0.5);
  // Prozessionsweg: helle Platten zwischen Pflaster
  const p = SITES[0]!, pl = level('portal'); c.paintPath(p.way, 2.6, G.stone, 0.5); c.paintPath([at(-3.4, -3.4), at(-13, -13)], 1.3, G.tile, 0); disc(-12.6, -12.6, 4.2, G.tile, 0.4); worn(sdCircle(F.x - 9, F.z - 9, 9), at(-9, -9), 11, pl, G.corrupted);
  // Schmiedehof: festgetretene Erde, Asche um die Kohle, Glut vor der Esse
  const sl = level('smithy'); c.paint(sdEllipse(F.x + 9, F.z - 19.4, 8.6, 5.6), at(9, -19.4), 12, G.dirt, 1.4); disc(2.4, -22, 2.4, G.ash, 0.8); if (sl > 0) disc(4.4, -23.6, 1.3 + sl * 0.25, G.ember, 0.4);
  if (sl > 1) c.paintPath(SITES[1]!.way.slice(9), 1.7, G.stone, 0.4);
  c.paint(sdBox(F.x + HALL[0], F.z + HALL[1], 8, 6.6), at(...HALL), 16, G.tile, 0.4); worn(sdBox(F.x + HALL[0], F.z + HALL[1], 9, 7), at(...HALL), 17, level('archive'));
  c.paint(sdEllipse(at(...POND).x, at(...POND).z, 5.8, 4.2, 0.15), at(...POND), 8, G.shallow, 0.6); disc(-14, 18.4, 3.2, G.stone, 0.8); worn(sdCircle(F.x - 14, F.z + 18, 4), at(-14, 18), 6, level('sanctuary'));
  c.paint(sdBox(F.x + 22, F.z - 3.6, 11, 4.4), at(22, -3.6), 16, G.stone, 0.8); worn(sdBox(F.x + 22, F.z - 3.6, 11, 5), at(22, -3.6), 17, level('market'), G.dirt); c.paint(sdBox(F.x + 24, F.z - 8, 3.6, 3), at(24, -8), 7, G.wood, 0.2);
  c.paint(sdBox(F.x + SAND[0], F.z + SAND[1], 9.4, 7.7, 0, 3.6), at(...SAND), 18, G.dirt, 0.9); c.paint(sdBox(F.x + SAND[0], F.z + SAND[1] + 0.4, 8, 6.2, 0, 3.6), at(18, 21), 15, G.path, level('training') > 1 ? 0.5 : 1.1);
}

// ---------------------------------------------------------------- Feste Objekte
function place(c: MapCanvas, spec: MapSpec, level: (b: BuildingId) => number) {
  c.prop('campfire', F.x, F.z, { rot: 0, scale: 1.8, variant: 0, onLane: true });
  c.thing('campfire', F.x, F.z, { prompt: 'In die Glut blicken', hold: 0.6, radius: 1.6, roomId: 0, data: { prop: true, hub: true } });
  SITES.forEach((s, i) => {
    const b = at(...s.pos), e = entry(s), h = host(s), l = level(s.id), roomId = i + 1;
    if (!c.prop(s.kind, b.x, b.z, { rot: s.rot, variant: l, onLane: true })) throw new Error(`Heimatbasis: kein Platz für ${s.id}`);
    c.light(b.x + Math.sin(s.rot) * 1.6, b.z + Math.cos(s.rot) * 1.6, s.glow, (s.id === 'portal' ? 16 : 5) + l * 6, (s.id === 'portal' ? 12 : 7) + l * 2, 2.4, 0.08);
    c.thing('building', e.x, e.z, { rot: s.rot, radius: 1.6, prompt: `${s.name} betreten`, roomId, data: { building: s.id, level: l } });
    // Blick zum Vorplatz, wo der Weg ankommt
    const q = at(s.pos[0] + Math.sin(s.rot) * (s.front + 3), s.pos[1] + Math.cos(s.rot) * (s.front + 3));
    c.thing('npc', h.x, h.z, { rot: Math.atan2(q.x - h.x, q.z - h.z), radius: 0.7, prompt: `Mit ${s.npcName} sprechen`, roomId, data: { npc: s.npc } });
  });
  NOOKS.forEach((n, i) => c.thing('lore', F.x + n.pos[0] + n.lore[0], F.z + n.pos[1] + n.lore[1], { prompt: 'Aufzeichnung lesen', radius: 0.5, roomId: SITES.length + 1 + i, data: { region: 'hub' } }));
  // Zerbrechliches, wo es hingehört: Kohlefässer, Warenkisten, Opferkrüge
  const pots: [number, number, string, number][] = [[12.4, -14.8, 'barrel', 2], [13.3, -14.6, 'barrel', 2], [2.2, -14.6, 'crate', 2], [12.6, -5.8, 'crate', 5], [28.8, 0.9, 'barrel', 5], [31.4, -4.4, 'crate', 5], [-8.2, 13.9, 'urn', 4], [-8.7, 13.1, 'urn', 4], [-9.2, -20.8, 'urn', 7], [-8.2, -19.8, 'urn', 7], [-4.9, 22.2, 'barrel', 9], [0.9, 30.5, 'crate', 9], [10.6, 26.4, 'barrel', 6]];
  for (const [x, z, look, roomId] of pots) { const p = at(x, z); c.interactables.push({ kind: 'breakable', x: p.x, z: p.z, rot: (x * 7 + z * 3) % TAU, radius: 0.4, state: 0, prompt: '', hold: 0, roomId, data: { look } }); c.keep(sdCircle(p.x, p.z, 0.8), p, 2, 2); }
}
function rooms(): MapRoom[] {
  const out: MapRoom[] = [{ id: 0, type: 'hub', x: F.x, z: F.z, r: 10, name: 'Die Letzte Glut', links: [], depth: 0, tags: ['plaza'] }], link = (a: number, b: number) => { out[a]!.links.push(b); out[b]!.links.push(a); };
  const add = (name: string, p: XZ, r: number, tag: string) => { out.push({ id: out.length, type: 'hub', x: F.x + p[0], z: F.z + p[1], r, name, links: [], depth: 0, tags: [tag] }); return out.length - 1; };
  for (const s of SITES) link(add(s.place, s.hub, s.r, s.id), 0);
  for (const n of NOOKS) { const id = add(n.name, n.pos, n.r, 'nook'); for (const b of n.near) link(id, SITES.findIndex((s) => s.id === b) + 1); }
  link(SITES.findIndex((s) => s.id === 'archive') + 1, SITES.findIndex((s) => s.id === 'sanctuary') + 1); return out;
}

// ---------------------------------------------------------------- Ausstattung
function dressPlaza(s: Stage, l: number) {
  // Bänke am Feuer; die Achse Startpunkt – Feuer – Portal bleibt offen
  for (const a of [1.95, 2.95, -0.55, -1.5]) s.put('log', Math.sin(a) * 3.5, Math.cos(a) * 3.5, a + Math.PI / 2, { onLane: true, scale: 0.9 });
  // Reste der alten Hofmauer zwischen den Wegen
  for (const [from, to] of [[2.16, 2.5], [1.2, 1.4], [-0.08, 0.32], [-1.14, -0.78], [-3.02, -2.98]] as const) {
    const n = Math.floor(((to - from) * 10.6) / 1.9) + 1;
    for (let i = 0; i < n; i++) { const a = from + ((to - from) * i) / Math.max(1, n - 1), whole = l > 1 || (i + (l ? 0 : 1)) % 3 !== 1; s.put(whole ? 'wall_ruin' : 'rubble', Math.sin(a) * 10.6, Math.cos(a) * 10.6, a, { scale: whole ? 1 : 0.8, inSolid: true }); }
  }
  // Banner und Laternen an den Mündungen der Wege (nicht am Sandplatzweg: dort treten die Wanderer ein)
  for (const w of SITES) { const a = mouth(w), k = 0.31; if (w.id === 'portal' || w.id === 'training') continue; for (const d of [-k, k]) { const x = Math.sin(a + d) * 9.2, z = Math.cos(a + d) * 9.2; if (l > 2 || (l === 2 && d > 0)) s.put('banner', x, z, a + Math.PI); else if (l === 1 && d > 0) s.put('lantern', x, z); else if (!l && d > 0) s.put('banner_torn', x, z, a + 2.8); } }
  dress(s, l, PLAZA);
}
/** Richtung, in der ein Weg den Platz verlässt */
const mouth = (s: Site) => { const p = s.way.find((q) => Math.hypot(q.x - F.x, q.z - F.z) > 9.2) ?? s.way[s.way.length - 1]!; return Math.atan2(p.x - F.x, p.z - F.z); };

/** Lokal: Portal im Ursprung, Feuer bei z = 19.5. */
function dressPortal(s: Stage, l: number) {
  for (let i = 0; i < 4; i++) for (const k of [-1, 1]) {
    const z = 5.4 + i * 2.3, whole = l > 1 || (l === 1 ? i < 2 || k > 0 : i === 0 && k > 0) || (i === 3 && k < 0);
    s.put(whole ? 'pillar' : 'pillar_broken', k * 3.5, z, 0); if (!whole) s.put('rubble', k * 4.9, z + 0.4, i, { scale: 0.6 });
    if (l > 0 && i < l) s.put(l === 1 ? 'torch' : 'brazier', k * 3.5, z + 1.2); else if (i < 3) s.put('candles', k * 3, z + 1.2);
    if (l === 3 && i > 0) s.put('banner', k * 4.6, z, -k * 1.57);
  }
  dress(s, l, [[0, 3, 'rune_stone', 3.5, -0.7, -0.7], [0, 3, 'rune_stone', -3.4, -1, 0.7], [0, 1, 'banner_torn', -4, 0.3, 0.5], [2, 3, 'banner', -4, 0.3, 0.5], [0, 1, 'vines', 2.3, 1.5], [0, 0, 'skull_pile', 3.6, 0.6], [1, 3, 'crystal_violet', 2.4, -2.5, 0, 0.7], [2, 3, 'crystal_violet', -2.2, -2.6, 0, 0.8], [3, 3, 'eclipse_shard', 0, -3.4, 0, 0.7]]);
}
function dressTraining(s: Stage, l: number) {
  // Umzäunung; Lücken lassen die Wege frei, fehlende Latten verraten den Zustand
  const fence = (n: number, x0: number, z0: number, x1: number, z1: number, rot: number, salt: number) => { for (let i = 0; i <= n; i++) if (l > 1 || (i * 5 + salt) % (l ? 4 : 2) !== 0) s.put('fence', x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, rot + (l ? 0 : s.rng.range(-0.25, 0.25))); };
  fence(8, -6.6, 7.7, 6.6, 7.7, 0, 0); fence(6, -9.2, -3.4, -9.2, 5.2, 1.57, 1); fence(6, 9.5, -4.8, 9.5, 5, 1.57, 2); fence(6, -5, -7.7, 5, -7.7, 0, 3);
  dress(s, l, TRAINING);
}
function dressNooks(scene: (salt: number, p: XZ, rot?: number) => Stage, l: number) {
  const g = scene(11, NOOKS[0]!.pos), t = scene(12, NOOKS[1]!.pos), j = scene(13, NOOKS[2]!.pos);
  // Gräber derer, die nicht zurückkehrten: die Bewohner stellen Kerzen auf, sobald wieder jemand da ist
  for (const [x, z] of [[-2.9, -0.9], [-1.4, -1.4], [1.9, -1.4], [3.4, -1], [-2.6, -2.6], [-0.9, -3.1], [0.8, -3.1], [3, -2.7]] as const) g.put('gravestone', x, z, g.rng.range(-0.15, 0.15));
  dress(g, l, [[0, 3, 'tree_dead', -4.2, -1.8], [0, 3, 'candles', 1.3, -0.4], [1, 3, 'candles', -1.6, -0.7], [2, 3, 'candles', 2.6, -0.2], [1, 3, 'lantern', -2.2, 0], [3, 3, 'candles', -3, -0.4], [2, 3, 'urn', 1.9, -2.6], [0, 0, 'fern', -0.4, -2.6], [0, 1, 'fern', 3.6, -2.4]]);
  // Alte Linde auf der Klippe
  t.paint(3.6, G.moss, 1, 1.8, 0); t.put('tree_giant', 2.1, -0.4); t.put('roots', 0.4, 1.4, 0.6); t.put('roots', 3, 1.9, -0.4);
  dress(t, l, [[0, 3, 'log', -0.5, 3.6, 1.2], [1, 3, 'lantern', 4.1, 1.9], [0, 3, 'mushroom_glow', 3.9, 1.5], [2, 3, 'mushroom_glow', 0.9, -2.9], [3, 3, 'lantern', -0.2, -3.3], [3, 3, 'candles', 0.9, 2], [0, 0, 'bones', 0.4, 2.4], [2, 3, 'banner', 0, -2.2, -1.57]]);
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
/** Schließt vom Startplatz aus unerreichbare Geländetaschen. */
function sealPockets(c: MapCanvas, from: Pt) {
  const seen = new Uint8Array(c.solid.length), stack = [c.idx(from.x, from.z)]; seen[stack[0]!] = 1;
  while (stack.length) { const i = stack.pop()!; for (const n of [i - 1, i + 1, i - W, i + W]) if (!c.solid[n] && !seen[n]) { seen[n] = 1; stack.push(n); } }
  for (let i = 0; i < seen.length; i++) if (!c.solid[i] && !seen[i]) { c.solid[i] = 1; c.fill[i] = SOLID.forest; }
}
