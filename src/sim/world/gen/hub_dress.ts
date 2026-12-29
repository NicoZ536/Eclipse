/** Heimatbasis: Ausstattung der Orte je Ausbaustufe. */
import { exact } from '../../../core/exact';
import type { BuildingId, PropKind } from '../../../contracts/ids';
import { Rng, hash2 } from '../../../core/rng';
import { CAMP, HALL, LINDEN, NOOKS, PLAZA_R, Q, SAND, SEED, SHORE, SITES, at, mouth, type Site, type XZ } from './hub_sites';
import { GROUND as G, type MapCanvas, type PropOpts } from './canvas';
import { Stage } from './stage';

/** Eigener Zufallsstrom je Ort: der Ausbau eines Gebäudes verschiebt nichts bei den Nachbarn. */
class Scene extends Stage {
  /** Das Aussehen hängt am Platz: Beim Ausbau bleibt jedes Zelt dasselbe Zelt. */
  override put(kind: PropKind, lx: number, lz: number, rot = 0, o: PropOpts = {}) { return super.put(kind, lx, lz, rot, { ...o, variant: o.variant ?? LOOK[kind] ?? (kind === 'lantern' ? (this.pick(lx, lz) & 1) * 2 : this.pick(lx, lz)) }); }
  private pick(lx: number, lz: number) { return hash2(Math.round(lx * 10) + 512, Math.round(lz * 10) + 512) % 3; }
}
/** Feste Modellvarianten: ganzer Bretterzaun (1 = Friedhofsgitter, 2 = zerbrochen), fahrbereiter Karren (1 = Wrack), kurzer Stamm (1 = 3,5 m) */
const LOOK: Partial<Record<PropKind, number>> = { fence: 0, cart: 0, log: 0, well: 0 };
/** Ausstattung: [ab Stufe, bis Stufe, Art, x, z, Drehung, Größe, Variante]; Koordinaten in Metern um den Ort. */
type Row = readonly [number, number, PropKind, number, number, number?, number?, number?];
const dress = (s: Stage, level: number, rows: readonly Row[]) => { for (const [a, b, kind, x, z, rot = 0, scale = 1, variant] of rows) if (level >= a && level <= b) s.put(kind, x, z, rot, { scale, variant, inSolid: kind === 'wall_ruin' }); };

/** Platzrand in Polarkoordinaten: [ab, bis, Art, Grad, Abstand, Drehung gegen die Blickrichtung zum Feuer, Größe]; 45° = vorn, -135° = Portal. */
const PLAZA: Row[] = [
  // Bänke aus Stämmen am Feuer, hinten und seitlich; nach vorn bleibt der Kreis offen. Den hinteren Sitzstamm bringt das Feuer selbst mit.
  [0, 3, 'log', -24, 4.9, 0.1], [1, 3, 'log', -68, 4.8, -0.08], [0, 3, 'log', 117, 4.9, -0.1], [2, 3, 'log', 148, 5.1, 0.12], [0, 3, 'stump', -107, 4.7], [0, 3, 'crate', -91, 4.6, 0.3, 0.8],
  // Rechts: Zelt der Wache mit Vorräten
  [0, 3, 'tent', 130.5, 13.2, 0.1, 0.85], [0, 3, 'crate', 138.5, 9.9, 0.4], [1, 3, 'lantern', 150.5, 10], [0, 0, 'bones', 133, 9.4],
  // Hinten rechts: Brunnen vor der alten Hofmauer
  [0, 3, 'well', 187.8, 10.75], [1, 3, 'barrel', 198.5, 11.1], [2, 3, 'crate', 178, 11.3, 0.5], [0, 1, 'fern', 198, 9.9],
  // Hinten links: Standbild
  [0, 1, 'statue_broken', 250.5, 14.3], [2, 3, 'statue', 250.5, 14.3], [2, 3, 'candles', 248.5, 13], [1, 3, 'candles', 253.5, 13.1], [0, 1, 'roots', 255, 14.4],
  // Links: Vorratswagen und ein drittes Zelt
  [0, 3, 'tent', -72, 11.6, -0.15, 1, 0], [0, 3, 'cart', -45, 11.2, 1.2], [1, 3, 'crate', -57, 10.8, 0.2], [1, 3, 'lantern', -52.5, 9.6], [0, 0, 'rubble', -57, 10.8, 0, 0.8],
  // Vorn links und rechts: niedrig – Tisch, Säcke und Sitze mit Blick zum Feuer: erst Stämme (hub_body), später Bänke
  [1, 3, 'table', -6, 10.8, 0.15], [2, 3, 'garden_bench', 12, 11.2, 0.1], [1, 3, 'urn', 1.5, 10.2], [0, 0, 'pillar_broken', -5, 11],
  [2, 3, 'garden_bench', 57, 11.4, 0.08], [2, 3, 'garden_bench', 80.5, 11.5, -0.12], [0, 3, 'crate', 92, 11, 0.3], [1, 3, 'crate', 94, 12.2, 0.8], [2, 3, 'lantern', 87, 10.3], [0, 0, 'rubble', 74, 11.2, 0, 0.7],
];
/**
 * Rund um das Feuer, in Metern vom Feuer aus. Vier Orte statt verstreuter Einzelstücke: Küche vorn links, Sitzrunde vorn rechts, Brunnen hinten, Standbild links.
 * Die Plätze der Geretteten, von Tarik und der Glocke (world/hub.ts) bleiben frei: Sie kommen erst im Lauf der Geschichte dazu.
 * Der Platz der beiden Kater mit dem Schild bleibt, wie er ist: Dort steht und liegt nichts davon.
 */
const HOME: Row[] = [
  // Küche: neben dem Kessel (kettle) Brennholz und Vorräte; mit dem Ausbau die lange Tafel, an der alle essen, zuletzt gerahmt von Beeten
  [0, 3, 'firewood', -0.5, 14.9, 0.5, 0.75, 2], [2, 3, 'long_table', -2.4, 13.1, 0.35, 0.9, 1], [1, 1, 'candles', -1.4, 12.2], [2, 3, 'flower_bed', -4.2, 14.9, 0.5, 0.75, 0], [3, 3, 'flower_bed', 4.1, 12.7, 0.2, 0.7, 1],
  [3, 3, 'lantern', -0.7, 11.9],
  // Der Backofen hinter der Tafel, abseits der Kater
  [1, 3, 'bread_oven', 4.3, 18, 1.3, 0.85, 0],
  // Sitzrunde: Beete hinter den Bänken
  [2, 3, 'flower_bed', 12.9, 1, 1.48, 0.8, 2], [3, 3, 'flower_bed', 10.8, 7.3, 0.95, 0.8, 0], [1, 1, 'fern', 12.4, 3.6],
  // Standbild: Steinbank und Blumen der Hinterbliebenen
  [2, 3, 'garden_bench', -11.8, -6.4, 0.9, 0.95, 1], [2, 3, 'flower_bed', -13.4, -3.1, 1.3, 0.75, 1], [3, 3, 'flower_bed', -12.2, -4.4, 1.3, 0.7, 2],
  // Ein Heuhaufen für die Zugtiere, Bienenkörbe an der Wiese
  [1, 3, 'haystack', -5, 18.6, 0.4, 0.7, 2], [3, 3, 'beehive', 27.4, 9.6, 0.6, 1, 0],
  // Steinlaternen am Rand des Platzes, zuletzt: dazwischen bleiben alle Wege offen
  [3, 3, 'lantern', 4.6, -9.9, 0, 1, 1], [3, 3, 'lantern', -2.2, -9.4, 0, 1, 1],
];
/** Zeltwiese vorn rechts: Wer von einer Expedition kommt, schläft hier. */
const TENTS: Row[] = [
  [0, 3, 'tent', -3.4, -2.6, 0.5, 1, 0], [1, 3, 'tent', 1.6, -3.4, -0.2, 1, 2], [2, 3, 'tent', 5.8, -1.2, -0.9, 1, 1], [0, 0, 'rubble', 1.6, -3, 0, 0.7], [0, 3, 'crate', -0.8, -3.6, 0.4], [1, 3, 'barrel', -0.6, -2.4], [2, 3, 'crate', 3.9, -3.5, 0.2],
  [0, 3, 'log', 0.4, 2.3, 0.1], [1, 3, 'log', -3.1, 1.9, -0.7], [0, 3, 'stump', 2.9, 1.3], [0, 1, 'torch', -0.3, 0.2], [2, 3, 'brazier', -0.2, 0.1, 0, 0.9],
  [0, 0, 'fence', 3.2, 4.6, 0.1, 1, 2], [1, 3, 'fence', 3.2, 4.6, 0.1], [0, 3, 'fence', 6.4, 4, 0.3], [1, 3, 'lantern', 3.5, 0], [0, 0, 'bones', 1.4, 0.4], [0, 1, 'banner_torn', 4.6, -3], [2, 3, 'table', 5.6, 1.9, 0.5], [3, 3, 'urn', -5.7, 1.7], [2, 3, 'flower_bed', 8.4, 1.4, 0.9, 0.8, 2],
];
/** Uferwiese vor dem Platz: Fuhrwerk, Fässer und ein Stamm mit Blick auf den See; ohne Gebüsch, hier stehen die Helden. */
const LAKE: Row[] = [
  [0, 3, 'cart', -2.4, 3.4, 1.1], [2, 3, 'garden_bench', 3.8, 2.4, 0.35], [0, 3, 'stump', 1.4, 2.6], [1, 3, 'crate', -0.4, 0, 0.3], [2, 3, 'barrel', -4.4, 2.2], [0, 1, 'rubble', 0.6, -0.4, 0, 0.7], [1, 3, 'lantern', 5.8, 1.2], [0, 3, 'roots', 5.4, -0.4],
];
const SMITHY: Row[] = [
  // Kohle links der Esse, Waffen rechts, Fuhrwerk am Tor
  [0, 3, 'obsidian', -5, 2.4, 0.4, 0.55], [1, 3, 'obsidian', -6, 3.1, 1.2, 0.5], [2, 3, 'obsidian', -5.2, 3.6, 2.6, 0.42], [0, 3, 'barrel', -4.1, 0.9], [0, 3, 'chain_pillar', -7.4, 1.2, 0.5], [0, 3, 'cart', -7, 8.4, 1.1],
  [0, 3, 'weapon_rack', 6.8, 2.2, -0.1], [1, 3, 'weapon_rack', 9, 3.4, -0.25], [2, 3, 'weapon_rack', 10, 6, -0.4], [1, 3, 'crate', -7.6, 2.9, 0.2], [2, 3, 'crate', -4.6, -0.5, 0.7], [3, 3, 'crate', 6.4, 1, 0.4], [1, 3, 'table', 6.4, 8.6, -0.8], [2, 3, 'barrel', 4.9, 1.2], [3, 3, 'barrel', 5.6, 0.4],
  [0, 0, 'rubble', -3.6, 6.4], [0, 1, 'rubble', 5.2, 6.7], [0, 0, 'rubble', 7.6, 5], [0, 0, 'pillar_broken', -3.8, 4.4], [0, 0, 'log', 6, 8.8, 0.9], [0, 3, 'wall_ruin', 11.8, 5.4, 1.4], [0, 1, 'banner_torn', 4.6, 1.8, 0.1], [0, 0, 'charred_tree', 7.6, 0.2], [0, 1, 'vines', 3.4, 2.4], [0, 0, 'fern', 4.6, 9], [0, 0, 'fern', -5.4, 6.8],
  [1, 1, 'torch', -3.4, 4.6], [2, 3, 'brazier', -3.5, 4.8], [1, 1, 'torch', 4.4, 8], [2, 3, 'brazier', 4.4, 6.8], [2, 3, 'banner', -4, 3.3, 0.2], [3, 3, 'banner', 5.1, 2.6, -0.1], [3, 3, 'banner', -4.3, 6.2, 0.3],
];
const ARCHIVE: Row[] = [
  // Regale an den Hallenwänden unter freiem Himmel
  [0, 3, 'bookshelf', 0.4, -6, 0], [1, 3, 'bookshelf', 2.5, -6, 0], [0, 3, 'bookshelf', 4.6, -6, 0], [2, 3, 'bookshelf', -1.7, -6, 0], [1, 3, 'bookshelf', -7.6, -4.7, 1.57], [2, 3, 'bookshelf', -3.8, -6, 0], [3, 3, 'bookshelf', -5.9, -6, 0], [1, 3, 'bookshelf', -7.6, 4.7, 1.57],
  // Vorn nur Kisten mit geborgenen Bänden: Rückwände von Regalen verdeckten den Hof
  [0, 3, 'crate', 6.2, 5.9, 0.2], [1, 3, 'crate', 5, 6, 0.9, 0.85], [2, 3, 'table', -5.4, 5.9, 0.05],
  [0, 0, 'pillar_broken', 2.4, -3.3], [1, 3, 'pillar', 2.4, -3.3], [0, 1, 'pillar_broken', 5.8, -3.3], [2, 3, 'pillar', 5.8, -3.3], [0, 3, 'pillar', 5.8, 3.3], [0, 2, 'pillar_broken', -1.6, -3.6], [3, 3, 'pillar', -1.6, -3.6],
  [0, 0, 'rubble', 4, -4.4], [0, 0, 'rubble', 7, 4.6], [0, 1, 'rubble', 0.6, 5.8], [0, 0, 'rubble', -0.8, -5], [0, 1, 'statue_broken', 7.4, -5.4, -0.6], [2, 3, 'statue', 7.4, -5.4, -0.6], [0, 1, 'roots', 3.4, 4.5], [0, 0, 'fern', 6.9, -2.9], [0, 1, 'fern', -5.9, 5.4], [0, 0, 'fern', 1.2, -4.7], [0, 0, 'vines', -5, -5.4],
  // Gelesen wird wieder: Pult zwischen den Säulen, dahinter Stapel geborgener Bände
  [2, 3, 'grand_lectern', 0.5, -1.7, 0.15], [1, 3, 'book_pile', 2.45, -4.68, 0.3, 0.6, 1], [2, 3, 'book_pile', 6.5, -4.2, -0.4, 0.6, 1],
  [1, 3, 'table', 0.4, -4.1, 0.1], [2, 3, 'table', 4.1, -4.3, -0.1], [0, 3, 'candles', 1.3, -4.6], [1, 3, 'candles', -0.6, -4.7], [2, 3, 'candles', 3.2, -4.9], [3, 3, 'candles', 5, -4.9], [1, 1, 'lantern', 3.9, -2.9], [2, 3, 'lantern', 4.1, -2.9], [2, 3, 'lantern', 3.8, 3.1], [3, 3, 'brazier', 7.8, 4.8], [2, 3, 'crate', 2.9, 6, 0.2], [3, 3, 'urn', 6.3, -4.8], [3, 3, 'banner', -1, -2.8, 1.57], [3, 3, 'banner', -4.6, 4.4, 0.8], [3, 3, 'rune_stone', 1.2, 5.9, 3],
];
const SANCTUARY: Row[] = [
  [0, 1, 'pillar_broken', 8, -3.2], [2, 3, 'pillar', 8, -3.2], [0, 0, 'pillar_broken', -0.6, 4.9], [1, 3, 'pillar', -0.6, 4.9], [0, 2, 'pillar_broken', 5.6, 4.7], [3, 3, 'pillar', 5.6, 4.7], [0, 1, 'statue_broken', 8.4, 4, 3.1], [2, 3, 'statue', 8.4, 4, 3.1],
  [0, 0, 'rubble', 10, 4], [0, 1, 'fern', 3.2, -4.4], [0, 0, 'fern', 7.6, 3], [0, 0, 'bush', 9.9, 5.2], [0, 1, 'vines', 1.4, 4.4], [0, 1, 'roots', 7.6, 5.6], [0, 0, 'mushroom_glow', -0.6, 5.9],
  [0, 3, 'candles', 4.1, -1.9], [1, 3, 'candles', 6, 3.3], [1, 3, 'candles', 7.8, 3.9], [3, 3, 'candles', 8.6, 3.4], [1, 3, 'urn', 4.6, 5.3], [2, 3, 'urn', 6.7, 5], [2, 3, 'crystal_blue', 9.4, -4.4, 0, 0.7], [2, 3, 'flower_bed', 6.6, 6.4, 0.2, 0.75, 1], [3, 3, 'flower_bed', 10.4, 3.4, 1.2, 0.7, 1], [1, 3, 'mushroom_glow', 0.4, -7.4], [3, 3, 'mushroom_glow', 11.6, 4], [2, 3, 'lantern', 5.2, -3], [3, 3, 'banner', 9, -2.9, 1.35], [3, 3, 'banner', 1.2, 4.2, 1.35], [3, 3, 'brazier', 7, 3.7],
];
const MARKET: Row[] = [
  // Nordseite der Gasse: Stand und Auslagen; Südseite: Fuhrwerke, niedriger Zaun zur Zeltwiese
  [0, 3, 'table', -4.8, 1.5], [1, 3, 'table', -7.2, 1.4], [2, 3, 'table', -9.4, 1.3], [0, 3, 'cart', 7, 1.6, 1.3], [1, 3, 'flour_sacks', -11.2, 1, 0.4, 0.8, 1], [3, 3, 'barrel', -7.2, -1.4], [3, 3, 'crate', -9.6, -0.2, 0.2], [2, 3, 'barrel', 4.7, 0], [3, 3, 'crate', 5.8, 0.3, 0.5], [3, 3, 'urn', -8.3, 0.9],
  [0, 0, 'fence', -5, 10.3, 0.05, 1, 2], [1, 3, 'fence', -5, 10.3, 0.05], [0, 0, 'fence', 1.4, 10.5, 0.1, 1, 2], [1, 3, 'fence', 1.4, 10.5, 0.1], [1, 3, 'table', 0, 8.9, 3.1], [2, 3, 'table', -2.4, 9, 3.2], [1, 3, 'cart', -9, 9.4, -1.2], [2, 3, 'crate', 1.7, 9.1, 0.4], [2, 3, 'barrel', -6.6, 8.6], [3, 3, 'barrel', -4.2, 9.2],
  [2, 3, 'flower_bed', -1.8, 11.1, 0.05, 0.85, 2], [3, 3, 'flower_bed', 4.4, 10.7, 0.1, 0.8, 0],
  [0, 0, 'rubble', -7.2, 1.2], [0, 0, 'rubble', 0.2, 9], [0, 1, 'rubble', -2.4, 9.3], [0, 0, 'cart', -9, 9.4, -1.2, 1, 1], [0, 1, 'banner_torn', -6, 1.9, 0.2], [0, 0, 'crate', -9.6, 1.6, 1], [0, 0, 'bones', -5.9, 2.3], [0, 0, 'fern', 4.6, 9.2], [0, 0, 'fern', 4.6, 1.2], [0, 0, 'bush', -10.2, 9.2],
  [1, 3, 'lantern', -3.6, 1.7], [1, 3, 'lantern', 1.2, 8.1], [2, 3, 'lantern', -8.3, 2], [3, 3, 'lantern', -7.6, 8.3], [2, 3, 'banner', -6, 1.8, 0.1], [3, 3, 'banner', -11.3, 1.4, 0.1], [3, 3, 'banner', 9.4, 1.4, -0.2],
];
const TRAINING: Row[] = [
  [0, 3, 'weapon_rack', -7.5, 3, 1.4], [1, 3, 'weapon_rack', 8.4, 0.2, -1.2], [2, 3, 'log', 8.3, 2.4, 1.5], [1, 3, 'barrel', 8.6, -3.4], [2, 3, 'crate', 8.5, 4, 0.2], [3, 3, 'crate', 8.2, 5.1, 0.6], [2, 3, 'table', 8.2, -1.7, 1.57], [1, 3, 'log', -6, 6.5, 1.57], [1, 3, 'log', 5.8, 6.5, 1.57],
  [0, 1, 'rubble', 8.4, 6], [0, 1, 'banner_torn', -8.8, -4], [0, 0, 'banner_torn', 8.8, 4], [0, 0, 'bones', -7.4, 6], [0, 0, 'log', 6.4, 6.8, 1.2], [0, 1, 'bush', -9.2, 6.2], [0, 0, 'fern', 8.8, 1.4], [0, 0, 'fern', -5.2, 7.2],
  [1, 1, 'torch', -6.8, 5.2], [2, 3, 'brazier', -6.8, 5.2], [1, 1, 'torch', 8.9, -4.6], [2, 3, 'brazier', 8.4, -5], [3, 3, 'lantern', 7.2, 6], [2, 3, 'banner', -7.2, -6, 0.8], [2, 3, 'banner', 3.6, -7, 0], [3, 3, 'banner', 0.4, -7.1, 0], [3, 3, 'banner', 8.9, 3.1, -1.57], [2, 3, 'lantern', 0.8, 6.9],
];
// ---------------------------------------------------------------- Ausstattung
/** Stattet alle Orte aus. Jeder Ort hat seinen eigenen Zufallsstrom. */
export function furnish(c: MapCanvas, level: (b: BuildingId) => number, plaza: number) {
  const scene = (salt: number, p: XZ, rot = 0) => { const q = at(...p); return new Scene(c, new Rng(hash2(SEED, salt)), q.x, q.z, rot); };
  dressPlaza(scene(1, [0, 0]), plaza); kettle(c, scene(17, [0, 0]), plaza); dress(scene(16, [0, 0]), plaza, HOME);
  dressPortal(scene(2, SITES[0]!.pos, Q), level('portal'));
  dress(scene(3, SITES[1]!.pos), level('smithy'), SMITHY);
  dress(scene(4, HALL), level('archive'), ARCHIVE);
  dress(scene(5, SITES[3]!.pos), level('sanctuary'), SANCTUARY);
  dress(scene(6, SITES[4]!.pos), level('market'), MARKET);
  dressTraining(scene(7, SAND), level('training'));
  dressNooks(scene, plaza); dress(scene(14, CAMP), plaza, TENTS); dress(scene(15, SHORE), plaza, LAKE);
  SITES.forEach((s, i) => { if (s.id !== 'portal') wayside(c, s, level(s.id), new Rng(hash2(SEED, 40 + i))); });
}
/** Kochfeuer der Küche. Sein Schein bleibt klein, damit er den Platz der Kater nicht erreicht. */
function kettle(c: MapCanvas, s: Stage, l: number) { if (!l) return; const p = s.put('campfire', 1.2, 13.1, Q, { scale: 0.72, variant: 1, light: false }); if (p) c.light(p.x, p.z, '#ff9446', 15, 6.5, 1, 0.3); }
function dressPlaza(s: Stage, l: number) {
  for (const [a, b, kind, deg, r, rot = 0, scale = 1] of PLAZA) if (l >= a && l <= b) { const w = (deg * Math.PI) / 180; s.put(kind, exact.sin(w) * r, exact.cos(w) * r, w + Math.PI + rot, { scale, onLane: r < 6 }); }
  // Reste der alten Hofmauer stehen nur noch hinten, mit Lücken
  for (const [deg, i] of [[180.5, 0], [195.5, 2]] as const) {
    const w = (deg * Math.PI) / 180, R = PLAZA_R + 3.1, whole = l > 0 || i > 0; s.put(whole ? 'wall_ruin' : 'rubble', exact.sin(w) * R, exact.cos(w) * R, w, { scale: whole ? 1 : 0.8, variant: i, inSolid: true });
  }
  // Laternen und Banner an den Mündungen der hinteren und seitlichen Wege
  for (const w of SITES) { if (w.id === 'portal' || w.id === 'training') continue; const a = mouth(w); for (const d of [-0.25, 0.25]) { if (w.id === 'archive' && d < 0) continue; /* dort steht die Säule des Portalwegs */ const x = exact.sin(a + d) * 10.1, z = exact.cos(a + d) * 10.1; if (l > 2 || (l === 2 && d > 0)) s.put('banner', x, z, a + Math.PI); else if (!l && d > 0) s.put('banner_torn', x, z, a + 2.8); } }
}

/** Lokal: Portal im Ursprung, Feuer bei z = 19.5. Die Säulen stehen weit auseinander, sonst verdeckt jede die nächste und Reesa. */
function dressPortal(s: Stage, l: number) {
  for (let i = 0; i < 3; i++) for (const k of [-1, 1]) {
    const z = 5.4 + i * 2.65, whole = l > 1 || (l === 1 ? i < 2 || k > 0 : i === 0 && k > 0) || (i === 2 && k < 0);
    s.put(whole ? 'pillar' : 'pillar_broken', k * 4.4, z, 0, { tall: true }); if (!whole) s.put('rubble', k * 5.7, z + 0.6, i, { scale: 0.6 });
    // Feuer an der Innenseite: beleuchtet den Weg und verschwindet nie hinter einem Schaft
    if (i < Math.min(l, 2)) s.put(l === 1 ? 'torch' : 'brazier', k * 3.1, z + 0.5, 0, { scale: l === 1 ? 1 : 0.9 }); else s.put('candles', k * 3.4, z + 0.7);
    if (l === 3 && i > 0) s.put('banner', k * 5.7, z - 1.2, -k * 0.5);
  }
  dress(s, l, [[0, 3, 'rune_stone', 4, -0.6, -0.7], [0, 3, 'rune_stone', -3.4, -1, 0.7], [0, 1, 'banner_torn', -4, 0.3, 0.5], [2, 3, 'banner', -4, 0.3, 0.5], [0, 1, 'vines', 2.3, 1.5], [0, 0, 'skull_pile', 3.6, 0.6], [1, 3, 'crystal_violet', 2.4, -2.5, 0, 0.7], [2, 3, 'crystal_violet', -2.2, -2.6, 0, 0.8], [3, 3, 'eclipse_shard', 0, -4.1, 0, 0.7]]);
}
function dressTraining(s: Stage, l: number) {
  // Umzäunung aus 3,3-m-Feldern; Lücken lassen die Wege frei, zerbrochene Felder verraten den Zustand
  const fence = (list: readonly XZ[], rot: number, salt: number) => list.forEach(([x, z], i) => { const bad = l === 0 ? (i + salt) % 2 === 0 : l === 1 && (i + salt) % 4 === 0; s.put('fence', x, z, rot, { variant: bad || (!l && (i + salt) % 3 === 2) ? 2 : 0 }); });
  fence([[-5, 7.7], [-1.7, 7.8], [1.6, 7.8], [4.9, 7.7]], 0, 0); fence([[-8.6, 3.9]], 1.57, 1); fence([[9.5, -3.4], [9.5, -0.1], [9.5, 3.2]], 1.57, 1); fence([[-5.2, -7.3]], 0.1, 1);
  dress(s, l, TRAINING);
}
function dressNooks(scene: (salt: number, p: XZ, rot?: number) => Stage, l: number) {
  const g = scene(11, NOOKS[0]!.pos), t = scene(12, NOOKS[1]!.pos), j = scene(13, NOOKS[2]!.pos);
  // Gräber derer, die nicht zurückkehrten: die Bewohner stellen Kerzen auf, sobald wieder jemand da ist
  for (const [x, z] of [[-2.9, -0.9], [-1.4, -1.4], [1.9, -1.4], [3.4, -1], [-2.6, -2.6], [3, -2.7]] as const) g.put('gravestone', x, z, g.rng.range(-0.15, 0.15));
  g.put('memorial_stone', 0, -3.7, 0.04, { variant: 0 }); // der Stein der Fortgegangenen, hinten in der Mitte: Zwischen den Gräbern bleibt der Weg frei
  dress(g, l, [[0, 3, 'tree_dead', 5.5, -3.7], [0, 3, 'candles', 1.3, -0.4], [1, 3, 'candles', -1.6, -0.7], [2, 3, 'candles', 2.6, -0.2], [1, 3, 'lantern', -2.2, 0], [3, 3, 'candles', -3, -0.4], [2, 3, 'urn', 1.9, -2.6], [2, 3, 'flower_bed', 0.2, -1.6, 0.05, 0.6, 1], [3, 3, 'flower_bed', -2, -2, -0.1, 0.5, 1], [0, 0, 'fern', -0.4, -2.6], [0, 1, 'fern', 3.6, -2.4]]);
  g.put('fence', -1.6, -4.3, 0.12, { variant: 1 }); g.put('fence', 1.7, -4.5, -0.05, { variant: 1 });
  // Alte Linde ganz außen auf der Klippe: Ihre Krone hängt über dem Abgrund, nicht über dem Weg
  t.paint(3.6, G.moss, 1, 1.8, 0); t.put('tree_giant', LINDEN[0], LINDEN[1], 0, { tall: true, scale: 0.62, variant: 0, inSolid: true }); t.put('roots', 4.4, -2.8, 0.6); t.put('roots', 5.8, -1.7, -0.4);
  dress(t, l, [[2, 3, 'garden_bench', 3.6, 0.2, -0.5, 1, 0], [1, 3, 'swing', 1.6, -2.4, 0.5, 0.95], [1, 3, 'lantern', 4.2, 3.9], [0, 3, 'mushroom_glow', 4.9, -1.6], [2, 3, 'mushroom_glow', 5.1, 1.4], [3, 3, 'lantern', 1.4, -4.6], [3, 3, 'candles', 1.1, 4.2], [0, 0, 'bones', 2.2, 1.4]]);
  // Steg: hier legten einst Boote an
  dress(j, l, [[0, 3, 'barrel', -2.6, -0.8], [0, 3, 'crate', -3.1, 0.4, 0.4], [1, 3, 'lantern', 2.3, -0.5], [2, 3, 'barrel', 3.9, -1.2], [0, 0, 'stump', 3.3, -1.1], [0, 0, 'bones', 2.6, -1.4]]);
  // Holzgeländer in ganzen Feldern; ein Feld bleibt gebrochen, bis der Platz belebt ist
  for (const k of [-1, 1]) for (const z of [1.2, 4.5]) j.put('fence', k * 1.65, z, 1.57, { onLane: true, inSolid: true, collide: 0.3, variant: l > 1 || k * z < 0 ? 0 : z > 2 || !l ? 2 : 0 });
  if (l > 1) j.put('lantern', 1.3, 6.6, 0, { onLane: true, collide: 0 });
}
/** Licht und Leben entlang der Wege, versetzt auf beiden Seiten; am Heiligtum ein Kerzenweg. */
function wayside(c: MapCanvas, s: Site, l: number, rng: Rng) {
  const holy = s.id === 'sanctuary', step = holy ? 2 : 4;
  for (let i = 9, n = 0; i < s.way.length - 3; i += step, n++) {
    const p = s.way[i]!, q = s.way[i + 1]!, a = exact.atan2(q.x - p.x, q.z - p.z), t = new Scene(c, rng, p.x, p.z, a);
    for (const k of [-1, 1]) {
      const near = n % 2 === (k > 0 ? 0 : 1);
      if (holy) { if (l > 1 || (l === 1 ? near : n % 3 === 0 && near)) t.put('candles', k * 2.3, 0, 0, near ? {} : { light: false }); if (l === 3 && near) t.put('lantern', k * 3, 0.9, -k * 1.57); }
      else if ((l === 3 && (near || s.id !== 'market')) || (l === 2 && near) || (l === 1 && near && n % 2 === 0)) t.put('lantern', k * 3, 0, -k * 1.57);
      else if (l < 2) t.put(rng.chance(0.4) ? 'rubble' : 'fern', k * 3.1, 0, 0, { scale: 0.7 });
    }
  }
}

/** Seit die Sonne wieder scheint: Was die Bewohner sich vorgenommen hatten, steht jetzt da. Alles liegt neben den Wegen und kommt zur übrigen Ausstattung dazu. */
export function furnishDay(c: MapCanvas) {
  const scene = (salt: number, p: XZ, rot = 0) => { const q = at(...p); return new Scene(c, new Rng(hash2(SEED, salt)), q.x, q.z, rot); };
  // Festtafel auf der Wiese zwischen Feuer und Zelten: zwei lange Tische, Bänke aus Stämmen und Banner
  const feast = scene(60, [14, 10]); for (const x of [-2.2, 1.6]) { feast.put('table', x, 0, 0); feast.put('log', x, 1.9, 0.05, { variant: 0 }); feast.put('stump', x - 0.4, -1.7); }
  feast.put('lantern', -4.2, 0.6); feast.put('banner', 3.6, -1.6, 0.2); feast.put('banner', -4.4, -1.6, -0.2);
  // Reesas Sitzplatz neben dem Portal, daneben ihre Laterne
  const seat = scene(61, [-4, -16]); seat.put('stump', 0, 0); seat.put('lantern', 1.6, -0.2);
  // Corvins Garten südlich der Krämergasse: drei Reihen Tomaten und eine Bank zum Sitzen
  const garden = scene(62, [26, 2.4]); garden.paint(3, G.dirt, 1.4); for (let row = 0; row < 2; row++) for (let i = 0; i < 3; i++) garden.put('bush', -1.7 + i * 1.7, -1.5 + row * 1.8, i, { scale: 0.85, variant: i }); garden.put('fence', 0.2, -3, 0.05); garden.put('crate', 2.6, 2.3, 0.4, { variant: 2 }); garden.put('log', -0.4, 2.7, 0.05, { variant: 0 });
  // Joren hat ein eigenes Grab, etwas abseits der anderen, wo morgens zuerst die Sonne hinscheint
  const grave = scene(63, [NOOKS[0]!.pos[0] - 5.6, NOOKS[0]!.pos[1] + 1.4]); grave.put('gravestone', 0, 0, 0.1); grave.put('candles', 0.8, 0.8); grave.put('bush', -1.1, 0.4, 0, { scale: 0.5, collide: 0 });
  // Waffen von Tallas alten Schülern über dem Sandplatz, dahinter Platz für die neuen
  const wall = scene(64, SAND); wall.put('weapon_rack', -3.4, -7.6, 0); wall.put('banner', -1.5, -7.9, 0);
}
