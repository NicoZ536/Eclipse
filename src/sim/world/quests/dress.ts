/**
 * Kleine Szenen an den Zielen der Aufträge: Wer an einem Ziel steht, soll ohne Text sehen, was dort geschehen ist.
 * Das Ziel liegt in der Mitte (0, 0), vorn (+z) wartet die Raummitte. Alles steht hinter und neben dem Ziel, der Platz davor bleibt frei.
 * Reine Zierde: Zahl, Lage und Wirkung der Ziele bleiben unberührt. Was keinen Platz findet, entfällt von selbst.
 */
import { exact } from '../../../core/exact';
import type { PropKind } from '../../../contracts/ids';
import { GROUND as G } from '../gen/canvas';
import type { Stage } from '../gen/stage';

type Vignette = (s: Stage, n: number) => void;
/** [Art, rechts, vorn, Drehung, Größe, Spielart] */
type Item = [PropKind, number, number, number?, number?, number?];
/** Leuchtendes steht hier ohne eigenes Licht, damit ein Zielplatz höchstens eine Lichtquelle hinzufügt; `lamp` ist diese eine. */
const set = (floor: [number, number] | null, items: Item[], lamp?: Item): Vignette => (s) => {
  if (floor) s.paint(floor[1], floor[0], 0.9, 0, -0.4);
  for (const [k, x, z, rot = 0, scale = 1, variant] of items) s.put(k, x, z, rot, { scale, light: false, ...(variant === undefined ? {} : { variant }) });
  if (lamp) s.put(lamp[0], lamp[1], lamp[2], lamp[3] ?? 0, { scale: lamp[4] ?? 1 });
};
/** Halbkreis hinter dem Ziel */
const arc = (s: Stage, kind: PropKind, n: number, r: number, o: { scale?: number; from?: number; to?: number } = {}) => s.ring(kind, n, r, { from: o.from ?? Math.PI * 0.55, to: o.to ?? Math.PI * 1.45, scale: o.scale ?? 1, light: false });

const VIGNETTES: Record<string, Vignette> = {
  // ------------------------------------------------------------ Verlorene Wälder
  /** Der Nebel lässt jeden im Kreis gehen: ausgetretener Ring, darin, wer nicht herausfand */
  woods_fog: (s) => { s.paint(3.2, G.moss, 0.6, 0, -0.3); s.paint(1.6, G.stone, 0.4); arc(s, 'rock', 7, 2.6, { scale: 0.7 }); s.put('bones', -1.7, 0.9, 0.6); s.put('lantern', 2.6, 0.4, 0.3); },
  /** Schlagplatz, von dem die Leute verschleppt wurden */
  woods_cutters: set([G.dirt, 3.2], [['log', -2.6, -1.9, 0.1, 0.9, 1], ['log', -2.5, -2.9, 0.05, 0.9, 1], ['stump', 2.7, -1.6, 0, 0.9], ['stump', 3.6, -0.4, 1, 0.7]]),
  woods_hunter: set([G.dirt, 2.8], [['cage', 0, -0.6, 0.2], ['bones', 0.9, 0.7], ['stump', -1.9, -0.8, 0, 0.8], ['weapon_rack', 2, -1.2, -0.4], ['skull_pile', -1.1, 0.5, 0, 0.8], ['log', -2.6, 0.7, 1.2, 0.7]], ['lantern', 1.5, 0]),
  /** Die Hecke wächst aus dem Siegel */
  woods_thorns: (s) => { s.paint(3, G.corrupted, 1.2, 0, -0.4); arc(s, 'thorns', 5, 2.3, { scale: 1.2 }); arc(s, 'thorns', 5, 3.7, { scale: 1.2, from: Math.PI * 0.64, to: Math.PI * 1.36 }); s.put('roots', -1.6, 0.6, 0.6); s.put('roots', 1.6, 0.5, 2.4); },
  /** Abgeworfenes Gepäck auf der Flucht */
  woods_letters: set([G.dirt, 2.4], [['cart', -2.6, -1.4, 0.9, 0.9], ['barrel', 1.9, -0.9, 0.4, 0.8], ['bones', 1.3, 0.8], ['fence', 2.6, -1.8, 0.3, 0.8]]),
  /** Kräuterstelle: dichtes Grün um die Pflanze */
  woods_herbs: (s) => { s.paint(2.6, G.moss, 1, 0, -0.3); arc(s, 'fern', 6, 1.5, { from: 1.4, to: 4.9 }); arc(s, 'mushroom_glow', 4, 2.1, { scale: 0.7 }); s.put('stump', 2.5, -1.2, 0, { scale: 0.8 }); },
  woods_wagon: set([G.dirt, 3.2], [['cart', -3, -1.4, 0.7], ['barrel', -1.9, 0.4], ['crate', 2.4, -1.5, 0.3], ['crate', 3.2, -0.8, 0.9, 0.9], ['barrel', 2.6, -0.2, 0, 0.9]]),
  /** Umgestürzter Mehlwagen */
  woods_flour: set([G.dirt, 3], [['cart', -2.8, -1.4, 1.3, 0.95], ['barrel', 2.2, -1.1, 0.4], ['barrel', 2.9, -0.4, 0, 0.9], ['crate', 1.6, -1.9, 0.6, 0.8]]),
  woods_scouts: set([G.dirt, 3], [['tent', -3.2, -1.6, 0.5, 0.85], ['log', 3, -0.6, 1.3, 0.8, 0], ['banner', 2.4, -1.9, -0.2]]),
  /** Drei Hügel, frisch aufgebrochen */
  woods_graves: (s) => { s.paint(3.4, G.dirt, 1.3, 0, -0.4); for (const [x, z, r] of [[-2, -0.7, 0.15], [2, -0.8, -0.12], [-1.1, -2.2, 0.05], [1.2, -2.3, -0.06]] as const) s.put('gravestone', x, z, r); s.put('coffin', 3.2, 0.2, 0.9); s.put('bones', -1.6, 0.9); s.put('bones', 0.9, 1.3); },
  /** Fauliges Wasser um kranke Wurzeln */
  woods_roots: (s) => { s.paint(3.2, G.shallow, 1, 0, -0.5); s.paint(1.9, G.corrupted, 0.8); s.put('tree_dead', 0, -2, 0, { scale: 1.1 }); for (const [x, z, r] of [[-1.4, -0.7, 0.5], [1.5, -0.6, 2.6], [-0.7, -1.5, 1.4], [0.9, 0.8, 4]] as const) s.put('roots', x, z, r, { scale: 1.35 }); s.put('mushroom_glow', -2.3, 0.2, 0, { scale: 0.8, light: false }); s.put('mushroom_glow', 2.4, -1.3, 0, { scale: 0.9 }); s.put('reeds', 2.7, 0.3); s.put('bones', -1.7, 0.9); },
  /** Umgerannte Zäune */
  woods_greymaw: set([G.dirt, 3], [['fence', -2.4, -0.6, 0.7], ['fence', 1.9, -1.2, -0.9], ['log', 0, -0.9, 0.5, 0.7, 1], ['cart', 3.4, 0.2, 1.4, 0.8], ['bones', -0.8, 0.5], ['bones', 1, 0.6, 1], ['skull_pile', -1.7, 0.9, 0, 0.8]]),
  /** Lichter, denen man folgt, und was vom letzten Gast blieb */
  woods_piper: set([G.shallow, 2.6], [['candles', -1.9, 0.6], ['candles', -0.7, 0], ['candles', 0.7, -0.3], ['reeds', -2.4, -0.9], ['reeds', 2.3, -1], ['reeds', 1.5, -1.7], ['bones', 1.2, 0.8], ['skull_pile', 0, -1.4, 0, 0.8]], ['lantern', 2.2, 0.2]),

  // ------------------------------------------------------------ Valtheris
  valtheris_camp: set([G.dirt, 2.8], [['crate', -2, -1.1, 0.4], ['crate', -2.8, -0.4, 0.9, 0.9], ['log', 2.3, -0.5, 1.4, 0.8, 0], ['barrel', 1.9, -1.6], ['banner', 0, -2.3]]),
  valtheris_chronicle: set([G.wood, 2.8], [['table', 2.5, -0.9, 0.3], ['bookshelf', -2.5, -1.1, 0.25], ['rubble', -1.8, 0.7, 0, 0.7], ['urn', 1.5, -1.7]], ['candles', 1.7, 0.4]),
  valtheris_wall: set([G.stone, 2.8], [['weapon_rack', 0, -0.9], ['barrel', -1.5, -0.7], ['barrel', -2.2, -0.1, 0, 0.9], ['banner', 1.6, -1.1, -0.1], ['skull_pile', -0.8, 0.5, 0, 0.8], ['rubble', 2.4, -0.2, 0, 0.8]], ['brazier', 1.5, 0.3]),
  valtheris_market: set([G.stone, 3], [['table', -2.6, -0.8, 0.3], ['table', 2.6, -1, -0.3], ['banner', -1.5, -2, 0.1], ['banner', 1.5, -2, -0.1], ['urn', -1.8, 0.4], ['crate', 3.4, 0.2, 0.4], ['barrel', -3.5, 0.2]]),
  /** Zwei Siegel setzte die Stadtwache, das dritte der tote Wächter selbst */
  valtheris_seals: (s, n) => { s.paint(2.8, n === 2 ? G.corrupted : G.tile, 0.4, 0, -0.3); for (const k of [-1, 1]) { s.put('chain_pillar', k * 2.5, -0.8, -k * 0.3); s.put(n === 2 ? 'skull_pile' : 'banner', k * 1.6, -1.6, 0, { scale: n === 2 ? 0.9 : 1 }); } s.put('statue', 0, -2.5, 0, { scale: n === 2 ? 1.2 : 1 }); },
  valtheris_ore: set([G.dirt, 2.6], [['cart', -2.7, -1, 0.7, 0.9], ['crate', 1.9, -1, 0.5], ['crystal_violet', 2.6, 0, 0.4, 0.55], ['crystal_violet', 1.6, -1.9, 1, 0.45], ['rock', -1.3, -1.7, 0, 0.8]]),
  valtheris_names: set([G.grass, 3], [['gravestone', -1.9, -0.8, 0.12], ['gravestone', 1.9, -0.9, -0.14], ['gravestone', -1, -2.1, 0.05], ['gravestone', 1.1, -2.1, -0.05], ['candles', 1, 0.6], ['urn', -1.6, 0.3], ['fence', 0, -3, 0, 1, 1]], ['candles', -0.9, 0.6]),
  valtheris_brothers: set([G.dirt, 3], [['cart', -3, -1.2, 0.8], ['crate', 2.5, -1.2, 0.4], ['barrel', 3.2, -0.3], ['log', -2, -2.7, 0.2, 0.7, 1]]),
  valtheris_masons: set([G.dirt, 3], [['rubble', -2.5, -1.3], ['pillar_broken', 2.7, -1.2, 0.4], ['rubble', 3.3, 0.1, 1, 0.8], ['table', -3.2, 0.1, 0.8, 0.9]]),
  valtheris_rifts: (s) => { s.paint(3, G.corrupted, 1.3, 0, -0.2); arc(s, 'rubble', 4, 2.3, { scale: 0.7 }); s.put('crystal_violet', -2.2, 0.2, 0.5, { scale: 0.5, light: false }); s.put('crystal_violet', 2.3, 0.1, 2, { scale: 0.6, light: false }); s.put('bones', -1.3, 1.1); s.put('bones', 1.4, 1); },
  /** Aufmarschplatz der Eroberer */
  valtheris_banners: set([G.dirt, 3], [['weapon_rack', -2.3, -0.6, 0.4], ['weapon_rack', 2.3, -0.7, -0.4], ['skull_pile', -1.2, -1.2], ['skull_pile', 1.2, -1.1, 1], ['bones', -1.3, 0.7], ['bones', 1.2, 0.9, 1]], ['brazier', 0, -2.2]),
  valtheris_jailer: set([G.dirt, 3], [['cage', -1.7, -0.8, 0.3], ['cage', 1.7, -0.9, -0.3], ['chain_pillar', 0, -1.9], ['bones', -0.5, 0.4], ['bones', 1, 0.7, 2], ['table', 3.4, 0.2, -0.8, 0.9]], ['torch', 0, -0.6]),
  valtheris_glutton: set([G.corrupted, 3], [['urn', -1.3, -0.3], ['urn', 1.4, -0.4, 1], ['gravestone', -2.1, -1.2, 0.3], ['gravestone', 2.1, -1.3, -0.35], ['skull_pile', 0, -1.1], ['bones', -0.6, 0.6], ['bones', 0.9, 0.7, 1.3], ['rubble', 2.9, -0.1, 0, 0.7]], ['candles', 0.4, -0.2]),
  valtheris_knights: set([G.stone, 2.9], [['coffin', -2.5, -0.9, 0.15], ['coffin', 2.5, -1, -0.15], ['weapon_rack', 1.4, -2], ['banner_torn', -1.4, -2], ['bones', 1.3, 0.9]]),
  valtheris_traders: set([G.dirt, 3], [['cart', 3.2, -1.4, -0.7], ['crate', -2.4, -1.3, 0.2], ['crate', -3, -0.4, 0.8, 0.9], ['barrel', 2, 0.9], ['urn', 2.2, 0.2]]),
  /** Ein Tritt, ein Haus */
  valtheris_giant: set([G.dirt, 3.4], [['rubble', -1.5, -0.8, 0, 1.2], ['rubble', 1.6, -0.6, 1, 1.1], ['pillar_broken', 0.3, -1.6, 0.5, 1.1], ['rubble', -2.9, 0.2, 2, 0.9], ['cart', 2.9, 0.9, 1.6, 0.8], ['rock', -0.5, 0.6, 0, 0.8]]),
  valtheris_corvin: set([G.dirt, 2.6], [['cart', -2.7, -1.1, 1, 0.95], ['barrel', 1.8, -1], ['bones', 1.4, 0.8], ['skull_pile', 2.4, -0.2, 0, 0.7], ['crate', 1.2, -1.9, 0.5, 0.8]]),
  /** Verlassene Werkstatt: Ofen, Werkbank, Kohlen */
  valtheris_tools: set([G.stone, 2.8], [['table', -2.4, -0.7, 0.4, 0.95], ['barrel', 1.9, -1], ['crate', 2.6, -0.3, 0.5, 0.9], ['chain_pillar', -1.1, -2.3, 0, 0.75], ['rubble', 1.6, 0.8, 0, 0.7]], ['brazier', 0.9, -1.9, 0, 0.9]),
  /** Hausrat von Leuten, die im Dunkeln umkehren mussten */
  valtheris_beacon: set([G.dirt, 2.8], [['cart', -2.8, -1.2, 0.7, 0.9], ['crate', 2.3, -1.1, 0.3, 0.9], ['urn', 1.7, -1.7], ['log', 2.7, 0.3, 1.3, 0.75, 1], ['stump', -1.8, 0.7, 0, 0.7]]),
  /** Waffenkammer der Stadtwache */
  valtheris_shields: set([G.stone, 2.8], [['weapon_rack', -2.3, -0.8, 0.4], ['weapon_rack', 2.3, -0.9, -0.4], ['banner', -0.9, -2, 0.1], ['banner', 1, -2, -0.1], ['barrel', 3, 0.1, 0, 0.9]]),
  /** Requisitenecke: Hier wartet der Hofschauspieler auf seinen Auftritt */
  valtheris_theatre: set([G.wood, 3], [['crate', -2.4, -1, 0.4, 0.9], ['table', 2.4, -1, -0.3, 0.9], ['urn', 1.4, -1.8], ['banner', -0.9, -2.2, 0.1]], ['candles', 1.6, 0.4]),
  /** Setzerplatz mit Bögen, die noch trocknen */
  valtheris_printers: set([G.wood, 2.8], [['book_pile', -2.2, -0.8, 0.3], ['book_pile', 2.3, -1, 1], ['barrel', 2.8, 0.1, 0, 0.8], ['crate', -2.7, 0.4, 0.5, 0.8]], ['candles', 1.4, 0.5]),
  /** Lagerplatz im Weinkeller */
  valtheris_wine: set([G.stone, 2.8], [['crate', 2.4, -1, 0.4, 0.8], ['urn', -2.3, -0.8], ['sacks', 2.6, 0.4, 0.8, 0.8], ['table', 0.2, -2.3, 0, 0.8]], ['candles', -1.5, 0.6]),
  /** Waschplatz: Wanne, Handtücher, Seifenkiste */
  valtheris_soap: set([G.tile, 2.8], [['bath_tub', -2.4, -1, 0.3, 0.9], ['urn', 2, -1.1], ['barrel', 2.8, -0.2, 0, 0.8], ['cloth_line', 0.2, -2.6, 0, 0.8]], ['candles', -1.6, 0.6]),
  /** Ersatzteile der Torwache */
  valtheris_gate: set([G.dirt, 2.8], [['weapon_rack', -2.3, -0.9, 0.4], ['barrel', 2.2, -1], ['barrel', 2.9, -0.3, 0, 0.9], ['log', 1.6, -2.3, 0.2, 0.7, 1]]),
  /** Das Wasser steht rund um den Riss */
  valtheris_aqueduct: (s) => { s.paint(3, G.shallow, 1, 0, -0.3); s.paint(1.7, G.corrupted, 0.7); arc(s, 'rubble', 4, 2.4, { scale: 0.7 }); s.put('fern', -2.1, 0.4, 0, { scale: 0.8 }); s.put('fern', 2.2, 0.2, 1, { scale: 0.8 }); },
  /** Puppen und Schaukelpferde, ordentlich aufgereiht */
  valtheris_toys: set([G.wood, 2.8], [['statue', -2.1, -0.9, 0.3, 0.45], ['statue', -1.2, -1.8, 0.1, 0.45], ['statue', 2.1, -1, -0.3, 0.45], ['cart', 2.7, 0.2, -0.8, 0.5], ['table', 0.4, -2.5, 0, 0.8]], ['candles', -1.8, 0.5]),
  /** Pult des Gerichtsschreibers */
  valtheris_court: set([G.wood, 2.9], [['book_pile', -2.2, -0.7, 0.2], ['book_pile', 2.2, -0.8, 0.9], ['chain_pillar', -2.6, -2, 0.2, 0.75], ['chain_pillar', 2.6, -2, -0.2, 0.75]]),

  // ------------------------------------------------------------ Rückwege in frühere Gebiete (data/chapters/back)
  /** Holzplatz: gefällte Stämme, Sägebock */
  valtheris_carpenters: set([G.dirt, 3], [['log', -2.8, -1.4, 0.1, 0.9, 1], ['log', -2.7, -2.4, 0.05, 0.9, 1], ['log', 2.9, -1.3, 1.3, 0.8, 0], ['stump', 2.2, -2.1, 0, 0.9], ['cart', 3.8, 0.1, 1.2, 0.85]]),
  /** Lagerplatz des Imkers */
  valtheris_honey: set([G.moss, 2.8], [['stump', -1.9, -0.8, 0, 0.9], ['stump', 2, -1, 1, 0.8], ['fern', -1.1, -1.7], ['fern', 1, -1.9], ['urn', 1.4, 0.3, 0.5, 0.7], ['fence', 0, -2.7]]),
  /** Hinterhalt an der Feuerstelle */
  valtheris_ambush: set([G.dirt, 3], [['tent', -3, -1.5, 0.5, 0.85], ['log', 2.4, -0.8, 1.3, 0.8, 0], ['weapon_rack', 1.3, -2, -0.2], ['bones', -1.4, 0.8], ['crate', 3.1, 0.2, 0.4, 0.8]]),
  valtheris_post: set([G.dirt, 2.8], [['cart', -2.7, -1.2, 1.1, 0.95], ['crate', 2, -1.1, 0.4, 0.85], ['barrel', 2.7, -0.3, 0, 0.8], ['log', 1.4, -2.2, 0.3, 0.7, 1]]),
  /** Ansitz: Felle, Fallen, Pfeile */
  valtheris_poacher: set([G.dirt, 2.8], [['tent', -2.3, -1.2, 0.4, 0.8], ['weapon_rack', 1.8, -1.1, -0.3], ['bones', 1, 0.7], ['skull_pile', -0.9, 0.5, 0, 0.7], ['log', 0.4, -2, 0.1, 0.7, 1]], ['lantern', 0.6, -0.5]),
  sanctum_resin: set([G.moss, 2.7], [['stump', 2.1, -0.9, 0, 0.9], ['log', -2.3, -1.2, 0.3, 0.8, 1], ['fern', -1.2, -1.8], ['fern', 1.2, -1.9], ['barrel', 2.8, 0.2, 0, 0.8]]),
  sanctum_mushrooms: set([G.moss, 3], [['mushroom_glow', -2.3, -0.9, 0, 0.8], ['mushroom_glow', 2.4, -1.1, 1, 0.9], ['mushroom_glow', 1.5, -2, 2, 0.7], ['fern', -1.6, -2], ['log', 3.1, 0.1, 1.2, 0.8, 0]]),
  /** Geöffnete Gräber */
  sanctum_gravedigger: set([G.dirt, 3], [['coffin', -1.9, -0.7, 0.2], ['gravestone', -1.9, -1.9, 0.1], ['gravestone', 1.8, -1.5, -0.12], ['gravestone', 0, -2.2], ['bones', 0.8, 0.5], ['skull_pile', 2.3, -0.1, 0, 0.7]], ['lantern', 0.9, -0.7]),
  sanctum_books: set([G.wood, 2.8], [['table', 2.5, -0.8, 0.3], ['bookshelf', -2.5, -1, 0.3], ['rubble', -1.7, 0.7, 0, 0.6], ['urn', 1.6, -1.8]], ['candles', 1.6, 0.4]),
  sanctum_market: (s) => { s.paint(2.9, G.corrupted, 0.9, 0, -0.3); arc(s, 'gravestone', 5, 2.4, { scale: 0.9 }); s.put('candles', -1.4, 0.5, 0, { light: false }); s.put('candles', 1.4, 0.5); s.put('bones', 2.2, 0.6); },
  ash_corals: (s) => { s.paint(2.8, G.shallow, 0.7, 0, -0.3); arc(s, 'rock', 4, 2.3, { scale: 0.75 }); s.put('reeds', -1.7, 0.2); s.put('reeds', 1.8, -0.2); s.put('urn', 2.4, 0.6, 0.4, { scale: 0.7 }); },
  /** Zum Trocknen aufgehängter Fang */
  ash_netman: set([G.shallow, 2.8], [['fence', -1.8, -1.1, 0.3], ['fence', 1.8, -1.2, -0.3], ['barrel', 2.6, 0, 0, 0.9], ['bones', -0.8, 0.5], ['bones', 1.1, 0.7, 1.4], ['reeds', -2.7, 0.1]], ['lantern', 0, -0.7]),
  ash_friends: set([G.stone, 3], [['cart', -3, -1.3, 0.8, 0.9], ['weapon_rack', 2.4, -1.4, -0.3], ['crate', 3.1, -0.4, 0.5, 0.9], ['barrel', -2.1, 0.5]]),
  ash_runes: (s) => { s.paint(2.8, G.corrupted, 0.8, 0, -0.3); s.put('gravestone', -1.9, -0.9, 0.15); s.put('gravestone', 1.9, -1, -0.15); s.put('skull_pile', 0, -1.9, 0, { scale: 0.8 }); s.put('bones', -1.3, 0.7); s.put('candles', 1.5, 0.5); },
  /** Kohlenmeiler */
  ash_colliers: set([G.ash, 3.2], [['log', -2.8, -1.4, 0.2, 0.85, 1], ['log', -2.7, -2.3, 0.1, 0.85, 1], ['rock', 2.7, -1.4, 0, 1.1], ['barrel', 3.2, -0.2, 0, 0.9], ['crate', -3.2, 0.2, 0.5, 0.85]]),
  /** Niedergetrampelter Rastplatz */
  cit_beast: set([G.ash, 3.2], [['cart', 2.8, -0.9, 1.5, 0.85], ['rubble', -1.8, -0.9, 0, 0.9], ['bones', -0.7, 0.5], ['bones', 1, 0.7, 1], ['skull_pile', 0.4, -1.4, 0, 0.8]]),
  cit_coal: set([G.ash, 2.8], [['crate', 2.1, -1, 0.4, 0.9], ['barrel', -1.9, -0.9], ['barrel', -2.6, -0.2, 0, 0.9], ['rubble', 1.4, -1.9, 0, 0.8]], ['brazier', -0.9, -1.9, 0, 0.9]),
  cit_divers: set([G.shallow, 3], [['barrel', -2.4, -1], ['crate', 2.4, -1.2, 0.3], ['reeds', 3, -0.2], ['reeds', -3, 0.1], ['log', 1.6, -2.3, 0.2, 0.8, 1]]),
  cit_forest: (s) => { s.paint(3, G.corrupted, 1.3, 0, -0.2); arc(s, 'roots', 4, 2.4, { scale: 0.9 }); s.put('stump', -2.2, 0.3); s.put('crystal_violet', 2.3, 0.1, 2, { scale: 0.5, light: false }); s.put('bones', 1.4, 1); },
  cit_crest: set([G.stone, 2.9], [['pillar_broken', -2.4, -1, 0.3], ['statue', 2.4, -1.2, -0.3, 0.9], ['rubble', 1.5, 0.7, 0, 0.6], ['urn', -1.6, 0.4]], ['candles', 1.1, 0.3]),

  // ------------------------------------------------------------ Versunkenes Heiligtum
  /** Schleusenwerk: Steg, Schieberketten, stehendes Wasser */
  sanctum_sluices: set([G.wood, 2.7], [['bridge_rail', 0, -2.2], ['chain_pillar', -2.4, -1.4, 0.2, 0.8], ['chain_pillar', 2.4, -1.4, -0.2, 0.8], ['barrel', -1.9, 0.4], ['vines', 1.6, -0.6]]),
  /** Einer, der oft hier saß: Kerze, Decke, ein Platz auf der Bank */
  sanctum_brother: set([G.stone, 2.4], [['log', -1.9, -0.6, 1.3, 0.75, 0], ['urn', 1.6, -0.9], ['vines', 1.9, 0.2], ['candles', -1, 0.7]], ['lantern', 1.3, -1.5]),
  /** Tempelwache und Stufenaltar */
  sanctum_priest: set([G.tile, 2.8], [['altar', 0, -1.1], ['banner', -1.7, -1.3, 0.1], ['banner', 1.7, -1.3, -0.1], ['weapon_rack', -2.6, -0.2, 0.7], ['urn', 1.4, -0.2], ['candles', -1.2, 0.2]], ['candles', 1.1, 0.5]),
  sanctum_notebooks: set([G.stone, 2.8], [['table', 2.4, -0.7, 0.25], ['bookshelf', -2.5, -1.1, 0.3], ['urn', 1.6, -1.8], ['vines', -1.5, 0.3]], ['candles', 1.6, 0.4]),
  sanctum_bells: set([G.tile, 2.8], [['pillar_broken', -2.7, -1, 0.2], ['pillar_broken', 2.7, -1, -0.2], ['chain_pillar', 0, -2.4, 0, 0.8], ['vines', 2.2, 0.3]]),
  sanctum_pearls: (s) => { s.paint(2.8, G.shallow, 0.8, 0, -0.2); arc(s, 'coral', 5, 2.1, { scale: 0.8 }); s.put('reeds', -2.5, 0.2); s.put('reeds', 2.6, 0.1); s.put('rock', 1.5, -2.5, 0, { scale: 0.7 }); },
  sanctum_water: (s) => { s.paint(2.6, G.shallow, 0.5, 0, -0.9); s.paint(1.3, G.tile, 0.3); s.put('statue', 0, -2, 0, { scale: 0.95 }); s.put('urn', -1.6, -0.6); s.put('urn', 1.7, -0.7); s.put('candles', -1.4, 0.7, 0, { light: false }); s.put('reeds', 2.5, -1.5); s.put('reeds', -2.5, -1.4); },
  /** Boot und Netze der Fischer */
  sanctum_fishers: set([G.wood, 2.9], [['cart', -3, -1.1, 0.6, 1, 2], ['barrel', 2.4, -1], ['barrel', 3, -0.3, 0, 0.9], ['reeds', 2.6, -2], ['crate', -2, 0.6, 0.4, 0.9]]),
  sanctum_pilgrims: set([G.tile, 2.8], [['statue', 2.7, -1.4, -0.3, 0.9], ['urn', -2.3, -0.9], ['urn', -2.8, -0.2], ['candles', -1.9, 0.6], ['candles', 2, 0.4]]),
  /** Staffelei, Farbtöpfe und das Bild, das sie abmalten */
  sanctum_painters: set([G.stone, 2.8], [['table', -2.7, -0.8, 0.5, 0.9], ['statue', 2.7, -1.5, -0.3, 0.9], ['urn', -2, 0.5, 0, 0.8], ['urn', -1.6, 0.9, 0, 0.7], ['barrel', 3.2, -0.2, 0, 0.8]]),
  sanctum_altars: (s) => { s.paint(2.9, G.shallow, 0.9, 0, -0.5); s.paint(1.7, G.corrupted, 0.5); s.put('coffin', -2.4, -0.9, 0.2); s.put('coffin', 2.5, -0.9, -0.2); s.put('coral', -1.3, -1.9, 0, { scale: 0.9 }); s.put('coral', 1.4, -1.9, 0, { scale: 0.8 }); s.put('bones', 0.9, 1.3); },
  /** Eis kriecht vom Kristall über den Boden */
  sanctum_crystals: (s) => { s.paint(2.6, G.tile, 1.4, 0, -0.2); arc(s, 'crystal_blue', 5, 2.1, { scale: 0.5 }); s.put('crystal_blue', -1.9, 0.5, 1, { scale: 0.4, light: false }); s.put('crystal_blue', 2, 0.6, 2, { scale: 0.45, light: false }); s.put('weapon_rack', 0.2, -2.6); s.put('bones', 1.3, 1); },
  sanctum_ferryman: set([G.wood, 2.8], [['cart', -1.5, -0.9, 0.5, 1.05, 2], ['bridge_rail', 0.6, -2.1], ['barrel', 1.2, -0.8], ['reeds', 2.4, -0.7], ['reeds', -3, 0.2], ['skull_pile', 0.5, 0.3, 0, 0.8]], ['lantern', 1.9, 0.3]),
  /** Er predigt den Ertrunkenen: Altar, Bänke, geschenkte Habe */
  sanctum_liar: set([G.tile, 3], [['altar', 0, -1.4], ['log', -1.9, 0.2, 0.3, 0.7, 0], ['log', 1.9, 0.2, -0.3, 0.7, 0], ['crate', -2.6, -1.2, 0.3], ['urn', 1.6, -1.3], ['urn', 2.1, -0.9], ['banner_torn', 0, -2.5]], ['candles', 0.9, -0.3]),
  sanctum_shell: (s) => { s.paint(3.2, G.shallow, 1, 0, -0.3); arc(s, 'coral', 5, 2.2, { scale: 1.1 }); s.put('rock', -1, -0.7, 0, { scale: 0.9 }); s.put('rock_large', 0.4, -1, 0, { scale: 0.7 }); s.put('reeds', -2.6, 0.4); s.put('bones', 1.2, 0.7); s.put('bridge_rail', 2.8, 0.4, 1); },
  sanctum_talla: set([G.stone, 2.6], [['banner', -1.8, -0.9, 0.1], ['banner', 1.8, -0.9, -0.1], ['bones', -1.3, 0.8], ['bones', 1.4, 0.7, 1], ['vines', 2.3, 0]], ['candles', 0.6, 0.9]),
  /** Beschriebene Steine im Halbkreis, davor ein Lesepult */
  sanctum_visit: (s) => { s.paint(2.8, G.tile, 0.5, 0, -0.3); arc(s, 'rune_stone', 4, 2.4, { scale: 0.75 }); s.put('table', 2.6, 0.2, -0.7, { scale: 0.85 }); s.put('candles', -1.6, 0.6); s.put('vines', 1.4, -0.7); },
  /** Anlegestelle: Steg, Taue, Fracht */
  sanctum_boat: set([G.wood, 2.9], [['bridge_rail', 0, -2.3], ['barrel', -2.2, -0.8], ['barrel', -2.8, -0.1, 0.5, 0.9], ['crate', 2.3, -0.9, 0.4, 0.9], ['reeds', 2.8, 0.3], ['reeds', -1.4, -2]]),
  /** Herabgestürztes Tempeldach */
  sanctum_copper: set([G.stone, 2.9], [['pillar_broken', -2.6, -1, 0.3], ['rubble', 2.3, -0.9, 0, 0.9], ['rubble', 1.2, -2, 1, 0.8], ['log', -1, -2.3, 0.3, 0.8, 1], ['vines', 2.6, 0.3]]),
  /** Geschmückter Platz, an dem gefeiert werden sollte */
  sanctum_wedding: set([G.moss, 2.9], [['garden_bench', -2.6, -1, 0.4], ['flower_bed', 2.4, -1.1], ['flower_bed', 1.4, -2.1], ['flower_bed', -1.3, -2.2], ['urn', 2.8, 0.2]], ['candles', -1.7, 0.6]),
  /** Orgelwerk: Rohre und ein Haufen loser Pfeifen */
  sanctum_organ: set([G.wood, 2.8], [['pipes', 0, -2.4], ['chain_pillar', -2.6, -1, 0.2, 0.8], ['barrel', 2.4, -1], ['rubble', 2.5, 0.4, 0, 0.7]]),
  sanctum_blankets: set([G.wood, 2.8], [['bunk', -2.8, -1, 0.3], ['sacks', 2.2, -1.2, 0.4], ['urn', 2.8, -0.2]], ['candles', 1.5, -1.9]),
  /** Der alte Brunnenplatz: Bank, Tafel, verlorene Münzen */
  sanctum_wells: set([G.tile, 2.8], [['rune_stone', -2.5, -1, 0.3, 0.9], ['garden_bench', 2.7, -1.2, -0.4], ['urn', -1.7, 0.6, 0, 0.8]], ['candles', 1.8, 0.5]),
  /** Platz des Feuerwärters: Holz, Tran, Tau */
  sanctum_seamarks: set([G.wood, 2.8], [['firewood', -2.5, -0.9, 0.4, 0.9], ['barrel', 2.3, -1], ['mooring', 2.8, 0.3], ['net_rack', 0.2, -2.6, 0, 0.8]]),
  sanctum_cook: set([G.tile, 2.9], [['table', -2.4, -0.9, 0.3], ['barrel', 2.2, -1.1], ['sacks', 2.9, -0.2, 0.5], ['urn', -1.6, 0.5]], ['candles', 0.4, -1.7]),
  /** Holz und Siedegerät am Rand eines Beckens */
  sanctum_salt: set([G.tile, 2.8], [['barrel', -2.4, -1], ['sacks', 2.3, -1.1, 0.3], ['crate', 2.9, -0.2, 0.6, 0.8]]),
  /** Zeichentisch und Fernglas unter dem Riss */
  sanctum_stars: set([G.corrupted, 2.8], [['lectern', -2.4, -0.9, 0.3], ['book_pile', 2.3, -1], ['obelisk', 0.2, -2.6, 0, 0.8], ['rubble', 2.7, 0.3, 0, 0.7]]),
  /** Schwarzes Wasser rund um den Riss */
  sanctum_blackwater: (s) => { s.paint(3.2, G.shallow, 1, 0, -0.2); s.paint(2, G.corrupted, 1); arc(s, 'reeds', 5, 2.6); s.put('coral', -2.1, 0.3, 0, { scale: 0.7 }); s.put('bones', 1.5, 0.9); s.put('crystal_violet', 2.3, -0.2, 1, { scale: 0.5, light: false }); },

  // ------------------------------------------------------------ Aschelande
  ash_couriers: set([G.ash, 3], [['crate', -2.5, -1.1, 0.4], ['banner', 2.4, -1.4, -0.2], ['fence', 3.1, 0, 0.9], ['barrel', -3.1, -0.3], ['bones', -1.8, 0.8]]),
  /** Ein Hof, von dem nur Zaun, Schlittenspur und Spielzeugkiste blieben */
  ash_sled: set([G.ash, 2.8], [['fence', -2.6, -1.1, 0.4], ['fence', 2.5, -1.3, -0.3], ['log', -1.4, -1.7, 0.2, 0.8, 1], ['cart', 2.6, 0.2, 0.7, 0.75], ['stump', -2.2, 0.4, 0, 0.7]]),
  ash_smith: set([G.stone, 3], [['table', 0, -0.9, 0, 0.95], ['weapon_rack', -2, -0.9, 0.4], ['chain_pillar', 2, -1.2, -0.3], ['barrel', -1.3, 0.3], ['crate', 2.7, 0, 0.4]], ['brazier', 1, 0.2]),
  ash_links: set([G.ember, 3], [['chain_pillar', -3.2, -0.8, 0.3, 0.9], ['chain_pillar', 3.2, -0.8, -0.3, 0.9], ['obsidian', 0, -3, 0, 0.9]]),
  /** Ein Schmiedeplatz im Freien */
  ash_fires: set([G.stone, 2.8], [['table', -3.2, -0.7, 0.4, 0.95], ['weapon_rack', 3.2, -0.8, -0.4], ['barrel', 2, -2.4], ['crate', -1.9, -2.4, 0.3]]),
  /** Halb in der Asche: Schutt am Brunnenrand, liegen gelassene Krüge */
  ash_wells: set([G.ash, 3.2], [['rubble', -1.9, -0.9, 0, 0.9], ['rubble', 1.8, -1.1, 1, 0.9], ['rock', 0.2, -2, 0, 0.9], ['urn', 1.8, 0.5], ['urn', 2.2, 0.1, 1, 0.9], ['barrel', -2.4, 0.3, 0.4, 0.9]]),
  ash_glass: (s) => { s.paint(2.8, G.ash, 1.2, 0, -0.2); arc(s, 'obsidian', 5, 2.4, { scale: 0.7 }); s.put('crate', -2.2, 0.6, 0.4, { scale: 0.9 }); s.put('lava_vent', 2.3, 0.5, 0, { scale: 0.7 }); },
  /** Zahltisch, von dem alle davonliefen */
  ash_pay: set([G.stone, 2.6], [['table', -2.3, -0.6, 0.4], ['crate', 1.8, -1.1, 0.3], ['crate', 2.5, -0.4, 0.9, 0.9], ['barrel', 0.6, -1.9], ['banner_torn', -1, -2], ['bones', 1.4, 0.9]]),
  ash_glaziers: set([G.ash, 3], [['obsidian', 2.6, -1.2, 0.3, 0.9], ['obsidian', 3.3, -0.2, 1, 0.7], ['crate', -2.4, -1.1, 0.3], ['crate', -3.1, -0.4, 0.8, 0.9], ['lantern', -2, 0.6]]),
  ash_siblings: set([G.dirt, 3], [['fence', -2.8, -1.2, 0.4], ['fence', 2.8, -1.4, -0.4], ['cart', 3.4, 0.2, 1.1, 0.8], ['stump', -2.3, 0.4, 0, 0.7], ['charred_tree', -1.4, -2.6]]),
  ash_buriers: set([G.dirt, 3], [['gravestone', -2.4, -1, 0.15], ['gravestone', -1.6, -2.1, 0.05], ['gravestone', 2.4, -1.2, -0.12], ['coffin', 3.1, 0, 0.9], ['urn', -2.6, 0.3], ['candles', -1.9, 0.7]]),
  ash_arsenal: set([G.stone, 2.8], [['weapon_rack', -2.2, -0.9, 0.4], ['weapon_rack', 2.2, -0.9, -0.4], ['banner_torn', 0, -1.9], ['skull_pile', -1.4, 0.6, 0, 0.8], ['bones', 1.4, 0.8], ['crate', 1.2, -2.1, 0.3]]),
  ash_vents: (s) => { s.paint(3.4, G.ash, 1.3, 0, -0.2); s.put('lava_vent', -2.6, -0.8, 0, { scale: 0.75, light: false }); s.put('lava_vent', 2.5, -1, 0, { scale: 0.65, light: false }); s.put('charred_tree', 3.6, 0.2); s.put('rock', -2.9, 0.6, 0, { scale: 0.8 }); },
  /** Heizstelle der Schamanen: Urnen im Halbkreis um die Glut */
  ash_urns: (s) => { s.paint(2.8, G.corrupted, 0.9, 0, -0.2); arc(s, 'urn', 6, 1.8, { scale: 1.1 }); s.put('brazier', 0, -2.4); s.put('skull_pile', -2.4, 0.2, 0, { scale: 0.9 }); s.put('banner_torn', 2.4, -0.6); },
  /** Zwei Karren, beide Corvins */
  ash_tusk: set([G.ash, 3.2], [['cart', -1.6, -0.9, 0.9], ['cart', 1.8, -1.1, 2.2, 0.95], ['barrel', 0.2, -0.4, 0.5, 0.9], ['crate', -0.4, 0.7, 0.8, 0.8], ['bones', 1.3, 0.8], ['fence', 3.1, 0.3, 1]]),
  ash_caller: (s) => { s.paint(3, G.corrupted, 1, 0, -0.2); s.ring('candles', 7, 1.9, { light: false }); s.put('skull_pile', -2.6, -0.8); s.put('skull_pile', 2.6, -0.9); s.put('rune_stone', 0, -2.4, 0, { scale: 1.1, light: false }); s.put('lava_vent', 0, -0.2, 0, { scale: 0.7 }); },
  ash_giant: set([G.ash, 3.2], [['rock_large', -0.2, -1.2, 0, 0.8], ['obsidian', -2, -0.6, 0.4, 0.9], ['cart', 2.4, -0.7, 0.6, 0.9], ['crate', 1.3, 0.4, 0.3, 0.9], ['rubble', -1.4, 0.7, 0, 0.8]], ['lava_vent', 0.5, 0.1, 0, 0.7]),
  /** Kiste neben Amboss und Werkzeug */
  ash_hammer: set([G.stone, 2.7], [['table', -2.3, -0.8, 0.3, 0.95], ['weapon_rack', 2.2, -0.9, -0.4], ['barrel', 1.2, -1.9], ['chain_pillar', -1, -2.3, 0, 0.8], ['log', 2.8, 0.4, 1.2, 0.7, 1]], ['torch', 0.2, -1.6]),
  /** Holzplatz, beim dritten Ziel die Feuerstelle: Steinkranz und eine Bank für die, die kommen */
  ash_signal: (s, n) => {
    s.paint(2.9, G.ash, 1, 0, -0.3); if (n === 2) { arc(s, 'rock', 6, 2.4, { scale: 0.6 }); s.put('log', -2.9, 0.5, 1.2, { scale: 0.75, variant: 0 }); s.put('banner', 2.7, -1.6, -0.2); return; }
    for (const [x, z, r, k] of [[-2.2, -1.2, 0.1, 0.8], [-2.1, -2, 0.05, 0.8], [2.2, -1.5, 1.3, 0.7]] as const) s.put('log', x, z, r, { scale: k, variant: 1 }); s.put('charred_tree', 0.4, -2.7); s.put('stump', 2.4, 0.1, 0, { scale: 0.8 });
  },
  /** Drei einsame Gräber: ein umgefallener Zaun, eine leere Urne, sonst nur Asche */
  ash_blessing: set([G.ash, 2.8], [['fence', -2.4, -1.3, 0.3, 0.9], ['charred_tree', 1.8, -2.4], ['urn', 1.5, -0.5, 0.4, 0.8], ['rock', -1.5, -2.1, 0, 0.7]]),
  /** Krankenlager: Betten links und rechts, davor das Waschbecken */
  ash_bandages: set([G.wood, 3], [['bunk', -2.4, -1.4, 0.3, 0.9, 0], ['bunk', 2.4, -1.5, -0.3, 0.9, 0], ['table', 0.2, -2.4, 0, 0.8], ['urn', 1.5, 0.3], ['barrel', -2.6, 0.7, 0, 0.8]], ['lantern', -1.2, -0.6]),
  ash_jester: set([G.wood, 3], [['easel', -2.4, -1, 0.4], ['banner', 1.6, -2, -0.1], ['banner', -1, -2.4, 0.1], ['crate', 2.5, -0.6, 0.4, 0.9], ['garden_bench', 0.4, -1.2, 0, 0.9]], ['candles', 1.2, 0.2]),
  /** Liegen gelassenes Gepäck der Karawane */
  ash_caravan: set([G.corrupted, 2.6], [['sacks', -2.4, -1, 0.3], ['crate', 2.3, -1.1, 0.4, 0.9], ['urn', 2.9, 0]], ['lantern', 1.6, -2]),
  /** Zapfplatz: Bock, Krüge, verschütteter Wein */
  ash_cellar: set([G.corrupted, 1.8], [['barrel', -2.1, -1.2], ['barrel', -2.7, -0.4, 0, 0.9], ['table', 2.3, -1, -0.3, 0.85], ['urn', 1.4, -1.7], ['urn', 1.9, -2, 1]], ['candles', 1.2, 0.3]),
  /** Eine Ecke im Park, wie für ein Kind hergerichtet */
  ash_treasure: set([G.moss, 2.8], [['garden_bench', 0, -2, 0, 0.9], ['urn', -1.8, -1.2, 0, 1.3], ['urn', 1.8, -1.2, 0, 1.3], ['thorns', -2.8, 0.2, 0, 0.8], ['thorns', 2.8, 0.2, 0, 0.8]], ['lantern', 1.4, 0.4]),
  /** Schleifbank; am dritten Ziel steht das Fernrohr, dort nur Zeichentisch und Bücher */
  ash_telescope: (s, n) => { s.paint(3, G.tile, 0.2, 0, -0.3); if (n === 2) { s.put('drafting_table', -3.4, 0.4, 0.8); s.put('candles', 3, -0.6); return; } s.put('table', -2.3, -0.8, 0.3, { scale: 0.9 }); s.put('crate', 2.2, -1.1, 0.4, { scale: 0.9 }); s.put('pillar_broken', 0.2, -2.6); s.put('candles', 1.6, 0.3); },
  ash_salt: set([G.stone, 3], [['snow_drift', -2.3, -1.2, 0.4, 1.2, 1], ['snow_drift', 2.4, -1.4, 1.2, 1, 2], ['sacks', 2.3, 0.2, 0.4], ['barrel', -2.4, 0.4], ['fence', 0, -2.7]]),
  /** Vor dem Ofen: fertige Ziegel, Kohle, Schürzeug */
  ash_bricks: set([G.ember, 3], [['blocks', -3.3, -0.4, 0.3], ['blocks', 3.3, -0.6, -0.3], ['barrel', 2.9, 1, 0, 0.9], ['crate', -2.6, 0.9, 0.5, 0.85], ['weapon_rack', 0, -3]]),
  /** Um den Riss ist der Boden aufgeplatzt */
  ash_dark: (s) => { s.paint(3.1, G.corrupted, 1.3, 0, -0.2); arc(s, 'obsidian', 5, 2.5, { scale: 0.65 }); s.put('bones', -1.4, 1.1); s.put('banner_torn', 2.6, 0.1, -0.4); },

  // ------------------------------------------------------------ Zitadelle
  /** Schlösser des inneren Tors: Säulenpaar, Bodenplatte, Ketten */
  cit_gate: set([G.tile, 2.8], [['chain_pillar', -2.4, -0.9, 0.3], ['chain_pillar', 2.4, -0.9, -0.3], ['rubble', 1.8, 0.6, 0, 0.7]]),
  cit_diary: set([G.tile, 2.8], [['table', 2.4, -0.7, 0.3], ['bookshelf', -2.5, -1.1, 0.3], ['statue', 0.6, -2.5, 0, 0.85], ['urn', -1.7, 0.4]], ['candles', 1.6, 0.4]),
  cit_master: set([G.stone, 3], [['chain_pillar', -1.7, -0.9, 0.3], ['chain_pillar', 1.7, -0.9, -0.3], ['weapon_rack', 0, -2], ['table', -3, 0.2, 0.8, 0.9], ['bones', 0.7, 0.6]], ['brazier', 0, -0.4]),
  /** Winde im Turm: Kettenständer und Balken */
  cit_tower: set([G.stone, 3], [['chain_pillar', -2.6, -1, 0.3], ['chain_pillar', 2.6, -1, -0.3], ['log', 0, -2.4, 0, 1, 1], ['barrel', 3.2, 0.2]]),
  cit_anchors: set([G.stone, 3], [['rubble', -1.8, -0.9, 0, 1], ['rubble', 1.8, -0.8, 1, 0.9], ['chain_pillar', 0, -2.2, 0, 1.2], ['pillar_broken', -2.8, 0.1, 0.3]]),
  cit_seeds: set([G.moss, 2.6], [['crate', 1.8, -1, 0.3], ['barrel', -1.8, -0.9], ['barrel', -2.4, -0.2, 0, 0.9], ['urn', 1.6, 0.4], ['fern', -1.3, 0.8], ['fern', 0.4, -1.4]]),
  cit_iron: set([G.ash, 2.8], [['rubble', -1.8, -0.8, 0, 0.9], ['chain_pillar', 2.3, -1.4, -0.4, 0.75], ['rubble', 1.6, 0.6, 2, 0.7], ['bones', -1.4, 0.9]]),
  /** Zifferblatt am Boden: zwölf Steine, der Obelisk ist der Zeiger */
  cit_clocks: (s) => {
    s.paint(2.9, G.tile, 0.2); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, big = i % 3 === 0, r = 2.5; s.put(big ? 'pillar_broken' : 'rock', exact.sin(a) * r, exact.cos(a) * r, a, { scale: big ? 0.5 : 0.45, collide: 0 }); }
    s.put('candles', 0.95, -1.4, 0, { light: false }); s.put('candles', 0.55, -0.85); s.put('statue_broken', 0, -3.6, 0, { scale: 0.9 });
  },
  cit_heralds: set([G.stone, 3], [['banner', -2.3, -1.2, 0.2], ['banner_torn', 2.3, -1.3, -0.2], ['crate', 3, -0.3, 0.5], ['bones', -1.9, 0.7]]),
  /** Fässer, Tisch und Bank für ein Fest, das warten muss */
  cit_band: set([G.stone, 3], [['table', -2.7, -0.9, 0.4], ['barrel', 2.4, -1.1], ['barrel', 3, -0.4, 0.5, 0.9], ['log', -2.7, 0.5, 0.4, 0.7, 0], ['banner', 0, -2.4]]),
  cit_smiths: set([G.stone, 3], [['weapon_rack', 2.5, -1.2, -0.4], ['table', -2.7, -0.9, 0.4, 0.95], ['crate', 3.1, -0.1, 0.4, 0.9], ['barrel', -2.1, 0.6]]),
  cit_crystals: (s) => { s.paint(3, G.corrupted, 1.3, 0, -0.2); arc(s, 'crystal_violet', 5, 2.2, { scale: 0.55 }); s.put('lantern', -2, 0.6, 0.4, { light: false }); s.put('bones', 1.4, 0.9); },
  /** Giftküche: Tisch, Fässer, Pilze */
  cit_poison: set([G.corrupted, 2.8], [['table', -2.3, -0.6, 0.4], ['barrel', 1.8, -1], ['barrel', 2.4, -0.3, 0, 0.9], ['urn', -1.3, -1.4], ['urn', 1.2, -1.7, 1], ['skull_pile', 1.7, 0.6, 0, 0.7]], ['mushroom_glow', 0.2, -1.6, 0, 1]),
  cit_altars: set([G.corrupted, 2.9], [['banner', -1.9, -1.3, 0.15], ['banner', 1.9, -1.3, -0.15], ['log', -2.4, 0.5, 0.4, 0.7, 0], ['log', 2.4, 0.5, -0.4, 0.7, 0], ['skull_pile', 0, -2]]),
  /** Grab einer Schülerin, die Waffe daneben */
  cit_knight: set([G.stone, 2.8], [['gravestone', 0, -0.9, 0, 1.2], ['weapon_rack', -1.7, -0.8, 0.4], ['coffin', 2, -0.7, -0.3], ['banner_torn', 0.9, -1.9], ['bones', -0.7, 0.6]], ['candles', 0.6, 0.2]),
  /** Predigtplatz mit zwei Bänken – mehr Zuhörer hat er nicht */
  cit_preacher: set([G.tile, 2.8], [['altar', 0, -1.5], ['log', -1.4, 0.4, 0.2, 0.7, 0], ['log', 1.4, 0.4, -0.2, 0.7, 0], ['banner', -1.7, -1.6, 0.1], ['banner', 1.7, -1.6, -0.1]], ['candles', 0, -0.3]),
  /** Lauerplatz hinter gestohlenen Kisten */
  cit_prowler: set([G.ash, 2.8], [['crate', -1.2, -0.7, 0.3], ['crate', -0.4, -1.2, 0.8, 0.9], ['barrel', 0.8, -0.9], ['bones', 1, 0.6], ['skull_pile', -1.6, 0.4, 0, 0.8], ['banner_torn', 1.9, -1.4]]),
  /** Kleiner Platz mit Bank: Hier soll jemand warten können */
  cit_lanterns: set([G.tile, 2.5], [['log', -1.9, -0.5, 1.4, 0.75, 0], ['urn', 1.6, -0.6], ['statue', 0, -2.4, 0, 0.85], ['rubble', 2.4, 0.2, 0, 0.6]]),
  /** Holzvorrat der Wache, beim dritten Ziel die Zinne für das Feuer */
  cit_beacon: (s, n) => {
    s.paint(2.8, G.stone, 0.5, 0, -0.3); if (n === 2) { for (const k of [-1, 1]) s.put('pillar_broken', k * 2.6, -1.1, k * 0.3); arc(s, 'rock', 5, 2.1, { scale: 0.5 }); s.put('banner', 0, -2.8); return; }
    s.put('crate', -2.2, -1, 0.4, { scale: 0.9 }); s.put('log', 2.2, -1.2, 0.2, { scale: 0.8, variant: 1 }); s.put('log', 2.2, -2, 0.1, { scale: 0.8, variant: 1 }); s.put('barrel', -2.5, -0.1, 0, { scale: 0.9 }); s.put('weapon_rack', 0, -2.2);
  },
  /** Der Riss hat Boden und Wächterstatue zerbrochen */
  cit_dark: (s) => { s.paint(3.1, G.corrupted, 1.2, 0, -0.2); arc(s, 'rubble', 4, 2.4, { scale: 0.75 }); s.put('statue_broken', 0, -3, 0, { scale: 0.85 }); s.put('crystal_violet', 2.4, 0.3, 1, { scale: 0.5, light: false }); s.put('bones', 1.3, 1.1); },
  /** Zusammengelegtes Bettzeug, daneben die Truhe, aus der es kommt */
  cit_blankets: set([G.wood, 2.6], [['crate', 2.1, -1, 0.3], ['sacks', -2.2, -0.9, 0.5, 0.9], ['candles', 0.2, -1.9]]),
  /** Scherben und zwei Spiegel, die sich gegenüberstehen */
  cit_mirrors: set([G.corrupted, 2.6], [['blind_mirror', -2.5, -1.2, 0.5, 0.9], ['blind_mirror', 2.5, -1.2, -0.5, 0.9], ['rubble', 0.3, -2.5, 0, 0.6]], ['candles', 1.9, 0.6]),
  /** Zutaten; am dritten Ort steht der Ofen allein, daneben der Brottisch */
  cit_bread: (s, n) => { s.paint(2.6, n === 2 ? G.ash : G.dirt, 0.7, 0, -0.3); if (n === 2) { s.put('table', -3.6, -0.6, 0.3); s.put('barrel', 3.4, -0.8); return; } s.put('urn', -1.7, -0.9); s.put('crate', 2.1, -1.1, 0.3, { scale: 0.9 }); s.put('barrel', -2.4, 0.1, 0, { scale: 0.9 }); },
  /** Offene Kassen links und rechts vom Zähltisch */
  cit_treasure: set([G.path, 2.7], [['crate', 2.5, -0.9, -0.3], ['urn', -1.8, -0.7], ['urn', -2.4, 0], ['book_pile', 0.2, -1.9, 0, 0.8]], ['candles', 2, 0.6]),
  /** Bank im Blumenkranz */
  cit_bride: (s) => { s.paint(2.6, G.moss, 0.8, 0, -0.3); for (const k of [-1, 1]) s.put('urn', k * 2.1, -0.6, 0); s.put('bush', -2.6, 0.5, 0, { scale: 0.8 }); s.put('bush', 2.7, 0.4, 1, { scale: 0.8 }); },
  cit_telescope: set([G.tile, 2.6], [['book_pile', -2, -0.8, 0.3, 0.9], ['brass_lamp', 2, -0.9]]),
  /** Hier hat der Puppenspieler gearbeitet: Webstuhl für die Fäden, Spiegel, abgelegte Köpfe */
  cit_puppets: set([G.corrupted, 2.6], [['blind_mirror', -2.4, -1.1, 0.4, 0.9], ['cloth_line', 2.5, -1.4, -0.3, 0.8], ['crate', 0.2, -2, 0.2, 0.9], ['skull_pile', 1.5, 0.5, 0, 0.7]]),
  cit_novices: (s) => { s.paint(2.9, G.shallow, 0.9, 0, -0.3); s.put('ice_spire', -2.5, -1, 0, { scale: 0.9, light: false }); s.put('ice_spire', 2.6, -1.3, 1, { scale: 0.7, light: false }); s.put('straw_mat', 1.8, 1, 0.3); },

  // ------------------------------------------------------------ Nebelmeer
  /** Lager am Strand: Wer hier wartet, hat Planken und nasse Sachen aufgehängt */
  sea_pilot: set([G.dirt, 3], [['log', -2.2, -0.4, 1.3, 0.8, 0], ['net_rack', 1.9, -1.9, -0.2], ['barrel', 2.9, -0.6], ['crate', -2.8, -1.7, 0.5, 0.9], ['driftwood', 0.2, -2.6, 0.3]], ['campfire', 2.1, 0.7, 0, 0.8]),
  sea_families: set([G.dirt, 3], [['crate', -2.2, -1.2, 0.4], ['crate', -3, -0.4, 0.9, 0.9], ['sacks', 2.3, -1.2], ['barrel', 3, -0.3], ['laundry', 0, -2.8, 0, 0.8]]),
  sea_net: set([G.wood, 3], [['net_rack', -1.8, -1.4, 0.2], ['net_rack', 1.8, -1.6, -0.2], ['mooring', 0, -2.4], ['driftwood', -2.7, 0.3, 0.6]]),
  /** Glockenstuhl mit Seilen und Laternen */
  sea_bells: set([G.tile, 3], [['bell_rope', -2.3, -0.8, 0.2], ['rock', 2.4, -1, 0.4], ['kelp', 1.4, 0.6], ['sea_stack', 0, -3.4, 0.5, 0.8]], ['lantern', 2.2, 0.2]),
  sea_keel: set([G.dirt, 3], [['ship_rib', -2.6, -1.5, 0.5, 0.8], ['woodpile', 2.6, -1.2, -0.3], ['driftwood', 0.6, -2.2, 0.8], ['stump', -1.9, 0.5, 0, 0.8]]),
  /** Holzlager, beim dritten Ziel die Feuerstelle auf Steinen */
  sea_beacon: (s, n) => { s.paint(3, n === 2 ? G.stone : G.dirt, 0.7, 0, -0.3); if (n === 2) { arc(s, 'rock', 6, 2.2, { scale: 0.6 }); s.put('mast', 0, -3, 0, { scale: 0.8 }); return; } s.put('ship_rib', -2.7, -1.4, 0.6, { scale: 0.7 }); s.put('driftwood', 2.2, -1.3, 0.4); s.put('barrel', 2.7, -0.2); },
  sea_nephews: set([G.shallow, 2.8], [['shells', -1.6, 0.8], ['shells', 1.5, 0.9, 1], ['kelp', 2.2, -1], ['barrel', -2.3, -1, 0.2], ['rock', 0.2, -2.3]]),
  sea_bottles: set([G.shallow, 2.4], [['driftwood', -1.7, -0.6, 0.5], ['shells', 1.3, 0.6], ['kelp', 1.8, -0.9], ['rock', -0.6, -1.7, 0, 0.8]]),
  /** Dill zwischen Schilf und Steinen */
  sea_dill: (s) => { s.paint(2.6, G.moss, 1, 0, -0.3); arc(s, 'fern', 6, 1.7, { from: 1.4, to: 4.9 }); s.put('rock', 2.3, -1.2, 0, { scale: 0.8 }); s.put('barrel', -2.4, -0.6, 0.2, { scale: 0.8 }); },
  /** Leere Reusen und Schalen */
  sea_crab: set([G.shallow, 3], [['net_rack', -2.4, -1.2, 0.4], ['shells', -0.8, 0.7], ['shells', 0.9, 0.5, 1], ['bones', 1.7, -0.4], ['cage', 2.4, -1.4, 0.4, 0.7]]),
  sea_lures: set([G.shallow, 2.7], [['boat_wreck', -2.7, -1.6, 0.5, 0.7], ['bones', 1.3, 0.8], ['skull_pile', 1.9, -0.8, 0, 0.7], ['reeds', 2.7, 0.1], ['driftwood', 0.2, -2.3, 0.4]]),
  sea_amber: set([G.dirt, 2.7], [['barrel', -2, -0.9], ['driftwood', 1.9, -1.1, 0.5], ['sacks', 2.5, 0], ['anchor', -0.4, -2.2, 0.3, 0.8]]),
  sea_dark: (s) => { s.paint(3, G.corrupted, 1.2, 0, -0.2); arc(s, 'rock', 4, 2.4, { scale: 0.7 }); s.put('kelp', -1.6, 1); s.put('bones', 1.4, 1); },
  /** Stapellauf ohne Schiff: Hobelbank und Späne um die Galionsfigur */
  sea_hearts: set([G.wood, 2.8], [['driftwood', -2, -0.9, 0.4], ['woodpile', 2.4, -1.2, -0.2], ['table', -2.7, 0.3, 0.9, 0.8], ['shells', 1.5, 0.7]], ['candles', 1.4, 0.2]),
  sea_sailmakers: set([G.stone, 3], [['table', -2.6, -0.9, 0.4], ['laundry', 0, -2.6, 0, 0.8], ['sacks', 2.4, -0.9], ['crate', 3, 0, 0.4, 0.9]]),
  sea_charts: set([G.tile, 2.7], [['bookshelf', -2.4, -1.2, 0.3], ['table', 2.4, -0.8, -0.3], ['urn', -1.6, 0.6]], ['candles', 1.5, 0.4]),
  // ------------------------------------------------------------ Frostkrone
  /** Rastplatz der Boten: Kiste und Laterne sind noch da, die Fahne liegt */
  frost_flags: set([G.dirt, 2.6], [['snow_drift', -2.3, -1, 0.5, 1.1], ['crate', 2, -1.1, 0.4, 0.9], ['log', 2.4, 0.1, 1.2, 0.7, 0], ['snow_drift', 0.4, -2.3, 1.2, 1.2]], ['lantern', -1.6, 0.4]),
  /** Halvar hat gründlich geschoben: ein Wall quer, dahinter ein halb begrabener Wagen */
  frost_pass: (s, n) => { s.paint(3.4, G.stone, 0.6, 0, 0.8); for (const [x, z, r] of [[-3.1, -0.4, 0.3], [-1.6, -1.5, 0.1], [1.6, -1.5, -0.1], [3.1, -0.4, -0.3]] as const) s.put('snow_drift', x, z, r, { scale: 1.5 }); if (n === 1) s.put('cart', 0.2, -3.1, 0.5, { scale: 0.9 }); else s.put('fence', -0.4, -2.9, 0.1, { scale: 0.9 }); s.put('torch', 2.5, 0.9); },
  /** Seine Wachstube: Waffen, Tisch, ein kaltes Feuer */
  frost_gate: set([G.stone, 2.8], [['weapon_rack', 0, -1.6], ['table', -2.2, -0.8, 0.4, 0.9], ['barrel', 2.1, -0.9], ['banner', 1.5, -2, -0.1], ['firewood', 2.6, 0.2, 0.4, 0.8]]),
  /** Gepackt, aber nie abgeholt */
  frost_things: (s, n) => { s.paint(2.6, G.wood, 0.4, 0, -0.3); if (n === 2) s.put('child_bed', 0, -2.6, 0, { tall: true }); else s.put('bookshelf', n ? -0.8 : 0.8, -2.4, 0, { scale: 0.85 }); s.put('crate', -2.1, -1, 0.4, { scale: 0.7 }); s.put('banner', 2.1, -1.8, -0.2, { scale: 0.8 }); s.put('candles', 1.7, -0.3); },
  /** Tiefer Schnee zwischen Zaunpfählen, die letzte Laterne vor dem Hof */
  frost_sled: (s, n) => { s.paint(3, G.stone, 1, 0, 0.6); for (const k of [-1, 1]) { s.put(n === 2 ? 'statue' : 'fence', k * 3.3, -1.7, k * 0.4, { scale: 0.9 }); s.put('snow_drift', k * 2.2, -2.1, k * 0.8, { scale: 1.2 }); } s.put('lantern', -2.7, 0.7); },
  frost_heralds: set([G.stone, 3], [['banner', -2.3, -1.2, 0.2], ['snow_drift', 2.4, -1.4, 0.4, 1.1], ['firewood', 3, -0.2, 0.5, 0.8], ['log', -2.7, 0.5, 0.4, 0.7, 0]]),
  /** Schaufeln lehnen am Gestell; beim dritten Ziel ein Ring aus Steinen, den man vom Tal aus sieht */
  frost_shovels: (s, n) => { s.paint(2.8, G.dirt, 0.7, 0, -0.3); if (n === 2) { arc(s, 'rock', 6, 2.2, { scale: 0.55 }); s.put('log', -3, 0.4, 0.4, { scale: 0.7, variant: 0 }); s.put('snow_drift', 0.3, -3, 0.5, { scale: 1.3 }); return; } s.put('weapon_rack', 1.9, -1.3, -0.3); s.put('barrel', -2.3, -1, 0, { scale: 0.9 }); s.put('snow_drift', -0.5, -2.4, 0.9, { scale: 1.2 }); s.put('tent', 3.6, -2.4, -0.5, { scale: 0.75 }); },
  /** Eiskeller: gestapelte Kisten zwischen Zapfen */
  frost_ice: set([G.ice, 2.8], [['ice_spire', -2, -1.6, 0.3, 1.1], ['ice_spire', 1.5, -2, 1, 0.9], ['crate', 2.4, -0.8, 0.4, 0.9], ['crate', -2.8, -0.4, 0.8, 0.8], ['barrel', 2.9, 0.3, 0, 0.8]]),
  /** Zerbissenes Geschirr, Näpfe, ein Zaun */
  frost_bells: set([G.dirt, 2.7], [['fence', -2.2, -1.5, 0.3], ['fence', 1.4, -2, -0.1], ['bones', 1.7, 0.6], ['bones', -1.6, 0.8, 1], ['urn', 2.5, -0.8, 0, 0.8], ['snow_drift', -0.6, -2.6, 0.4]]),
  /** Schneebälle, so groß wie Kühe, und was sie getroffen haben */
  frost_giant: set([G.stone, 3.2], [['snow_drift', -2.4, -0.9, 0.6, 1.6], ['snow_drift', 2.7, -1.3, 1.4, 1.5], ['cart', 0.4, -2.5, 1.1, 0.9], ['fence', -1.3, 0.7, 0.9, 0.8], ['ice_spire', 3.3, 0.3, 0.2, 0.8]]),
  frost_dark: (s) => { s.paint(3.1, G.corrupted, 1.2, 0, -0.2); arc(s, 'ice_spire', 5, 2.5, { scale: 0.7 }); s.put('statue_broken', 0, -3.1, 0, { scale: 0.85 }); s.put('bones', 1.3, 1.1); },
  /** Pause der Schaufler: Feuerholz, Sitzbank, Zelt */
  frost_soup: set([G.dirt, 2.9], [['tent', -3.4, -2, 0.5, 0.8], ['log', -2.5, 0.8, 0.5, 0.7, 0], ['weapon_rack', 3.2, -1.6, -0.5, 0.9], ['barrel', 0.6, -2.7, 0, 0.9]], ['lantern', 2.8, 0.6]),
  /** Bücher, die seit hundert Jahren keiner zurückgestellt hat */
  frost_guestbook: set([G.wood, 2.7], [['table', 2.4, -0.8, 0.3, 0.95], ['bookshelf', -2.4, -1.1, 0.25, 0.95], ['banner', 1.5, -2.2, -0.1], ['snow_drift', -1.9, 0.8, 0.3, 0.7]], ['candles', 1.6, 0.4]),
  /** Rückweg in den Wald: gefällte Stämme um die alte Wurzel */
  frost_resin: set([G.moss, 2.7], [['log', -2.3, -1.4, 0.2, 0.8, 1], ['stump', 2.2, -1.2, 0, 0.9], ['stump', 2.9, 0.1, 1, 0.7], ['fern', -1.8, 0.7]]),
  /** Rückweg in die Aschelande: warme Steine, sauber gestapelt */
  // ------------------------------------------------------------ Land im Morgen
  /** Wer hier lag, hat aufgeräumt: Schuhe in Reihe, ein Bündel, die Laterne aus */
  morning_trail: (s, n) => { s.paint(2.8, G.grass, 0.6, 0, -0.3); for (const k of [-1, 1]) s.put('straw_mat', k * 2.2, -0.9 - 0.3 * k, k * 0.3, { scale: 0.8 }); s.put(n === 0 ? 'fence' : 'cloth_line', 0, -2.6, 0.05); s.put('lantern', -2.8, 0.5); },
  /** Webstube: Garn in Kisten, das fertige Tuch hängt daneben */
  morning_looms: set([G.wood, 3], [['cloth_line', -2.9, -1.6, 0.4, 0.9], ['crate', 2.3, -1.1, 0.4, 0.8], ['crate', 3, -0.2, 0.9, 0.7], ['urn', -2.2, 0.3, 0, 0.8]], ['candles', 1.9, 0.6]),
  /** Vor dem Käfig steht ein gedeckter Stuhlplatz, den keiner erreicht */
  morning_witness: set([G.stone, 2.8], [['table', 2.6, -1.4, 0.4, 0.85], ['garden_bench', -2.7, -1.5, 0.4, 0.8], ['cloth_line', 0, -2.9]], ['lantern', 2.6, 0.5]),
  /** Bei den Kisten altes Kirchengerät, an der Glocke Blumen für den ersten Morgen */
  morning_bell: (s, n) => { s.paint(2.8, G.tile, 0.6, 0, -0.3); if (n === 2) { for (const k of [-1, 1]) { s.put('flower_bed', k * 2.7, -1.2, k * 0.4, { scale: 0.8 }); s.put('candles', k * 2, 0.8); } s.put('garden_bench', 0, -2.9, 0, { scale: 0.9 }); return; } s.put('bookshelf', 0.6, -2.3, 0, { scale: 0.8 }); s.put('urn', -2, -1, 0, { scale: 0.8 }); s.put('candles', 1.8, 0.2); },
  /** Eine Bank am Weg: Hier hat jemand gewartet und sich nicht weiter getraut */
  morning_lantern: (s, n) => { s.paint(2.9, G.path, 0.8, 0, 0.3); s.put(n === 2 ? 'sun_gate' : 'garden_bench', 0, -2.8, 0, { scale: 0.9 }); for (const k of [-1, 1]) s.put(n === 2 ? 'flower_bed' : 'fence', k * 2.9, -1.4, k * 0.5, { scale: 0.85 }); },
  /** Der leere Pfahl und zertretenes Korn */
  morning_scarecrow: set([G.field, 3.2], [['haystack', -2.6, -1.4, 0.3, 0.7], ['fence', 2.4, -1.5, -0.2, 0.9], ['log', 0.2, -2.6, 0.1, 0.7, 0], ['haystack', 3.1, 0.3, 1, 0.5]]),
  morning_apples: set([G.grass, 2.8], [['apple_tree', -0.6, -3.2, 0, 0.9], ['crate', 2.4, -0.8, 0.4, 0.8], ['barrel', -2.4, -0.7, 0, 0.8]]),
  morning_dark: (s) => { s.paint(3.1, G.corrupted, 1.2, 0, -0.2); arc(s, 'fence', 4, 2.7, { scale: 0.7 }); s.put('tree_dead', 0, -3.2, 0, { scale: 0.8 }); s.put('straw_mat', 1.6, 0.9, 0.7, { scale: 0.7 }); },
  morning_sleepless: set([G.grass, 2.8], [['straw_mat', -2.2, -1, 0.4, 0.9], ['bush', 2.4, -1.7, 0, 0.8], ['stump', 2.2, -0.2, 0, 0.7], ['flower_bed', 0, -2.8]]),
  morning_beacon: (s, n) => { s.paint(2.8, G.dirt, 0.7, 0, -0.3); if (n === 2) { arc(s, 'rock', 6, 2.3, { scale: 0.55 }); s.put('garden_bench', 0, -3.3, 0, { scale: 0.85 }); return; } s.put('stump', 1.9, -1.2, 0, { scale: 0.8 }); s.put('fence', -1.6, -2, 0.2, { scale: 0.8 }); s.put('log', 2.6, 0, 0.5, { scale: 0.6, variant: 0 }); },
  morning_bells: set([G.stone, 2.8], [['long_table', 0, -2.9, 0, 0.7], ['urn', -2.4, -0.8, 0, 0.8], ['urn', 2.4, -0.8, 0, 0.8]], ['lantern', -2.5, 0.8]),
  morning_names: set([G.grass, 2.9], [['gravestone', -2.4, -1.2, 0.2, 0.9], ['gravestone', 2.3, -1.4, -0.2, 0.9], ['flower_bed', 0, -2.6, 0, 0.8]], ['candles', 1.5, 0.7]),
  /** Drei Betten, von hart bis weich */
  morning_nap: (s, n) => { s.paint(2.7, G.grass, 0.7, 0, -0.3); if (n === 0) { s.put('haystack', -1.9, -1.9, 0.3, { scale: 0.7 }); s.put('haystack', 1.9, -2.1, 1, { scale: 0.6 }); } else if (n === 1) { s.put('straw_mat', -2.2, -0.9, 0.3); s.put('bush', 2, -1.8, 0, { scale: 0.8 }); } else { s.put('apple_tree', 0, -3.2, 0); s.put('flower_bed', -2.3, -1.2, 0.3, { scale: 0.8 }); } },
  /** Rückweg in die Aschelande: ein Zimmer, das nie fertig wurde */
  morning_glass: set([G.wood, 2.7], [['bookshelf', -0.8, -2.4, 0, 0.8], ['crate', 2.2, -1, 0.4, 0.7], ['child_bed', 2.7, -2.2, -0.3, 0.8]], ['brazier', -2.4, -0.6]),
  morning_roses: set([G.moss, 2.7], [['bush', -2.2, -1.4, 0.2, 0.9], ['bush', 2.2, -1.5, 1, 0.8], ['fern', 1.7, 0.6], ['stump', -2.6, 0.3, 0, 0.7]]),
  frost_stones: set([G.ash, 2.7], [['rock', -1.9, -1.2, 0.3, 0.9], ['rock', -2.6, -0.4, 1.1, 0.7], ['rubble', 1.9, -1.4], ['crate', 2.6, -0.3, 0.4, 0.8]], ['brazier', 0.2, -2.1]),

  // ------------------------------------------------------------ Vereiste Türen
  /** Mahlsteine und Späne, wo Gunnars Leute das Mahlwerk zerlegt haben */
  doors_mill: set([G.dirt, 2.8], [['millstone', -2.2, -1.2, 0.3, 0.8], ['flour_sacks', 2.3, -1.4, -0.2, 0.9], ['log', 2.8, 0.2, 1.2, 0.7, 1]]),
  /** Ein Zeichen im Holz; daneben liegt eine zugeschnappte Falle */
  doors_lodge: set([G.moss, 2.6], [['roots', -2, -1.2, 0.4, 1.1], ['chain_link', 2.1, -0.8, 0.6, 0.5], ['bones', 1.4, 0.8], ['fern', -1.6, 0.6]]),
  doors_dough: set([G.dirt, 2.8], [['barrel', -2.2, -1.2], ['barrel', -2.8, -0.3, 0, 0.9], ['crate', 2.3, -1.2, 0.3, 0.9], ['urn', 1.5, -1.9, 0, 0.9]], ['lantern', 2.6, 0.2]),
  /** Dunkle Ecke mit Büchern, die niemand mehr lesen durfte */
  doors_archive: set([G.stone, 2.6], [['book_pile', -1.9, -1, 0.4], ['lectern', 2.1, -1, -0.4], ['urn', -2.5, 0.2, 0, 0.8]]),
  /** Stroh unter dem Seil: Der Läuter wusste, warum */
  doors_belfry: set([G.stone, 2.8], [['haystack', -2.4, -1.4, 0.2, 0.7], ['pillar_broken', 2.4, -1.4], ['rubble', 2.6, 0.2, 0, 0.6]], ['torch', 0, -2.4]),
  doors_books: (s, n) => { s.paint(2.7, G.wood, 0.4, 0, -0.3); s.put('archive_shelf', 0, -2.4, 0, { scale: 0.9 }); s.put('book_pile', n % 2 ? -2.1 : 2.1, -0.9, 0.5); s.put('candles', n % 2 ? 2 : -2, -0.4); },
  doors_night: (s) => { s.paint(3, G.corrupted, 1.2, 0, -0.2); arc(s, 'barrel', 4, 2.5, { scale: 0.85 }); s.put('cloth_line', 0, -3, 0, { scale: 0.8 }); },
  /** Werkzeug und Schrauben, der Abbau ging schnell */
  doors_bath: set([G.tile, 2.7], [['barrel', -2.1, -1.2], ['crate', 2.2, -1.1, 0.4, 0.8], ['urn', 1.6, -1.9]], ['lantern', -2.5, 0.1]),
  doors_boathouse: set([G.wood, 2.8], [['nets', -2.2, -1.1, 0.4], ['barrel', 2.2, -1.2], ['crate', 2.8, -0.2, 0.5, 0.8]]),
  doors_stove: set([G.stone, 2.7], [['barrel', -2.1, -1.1], ['log', 2.2, -1.3, 0.2, 0.7, 1], ['log', 2.2, -0.5, 0.1, 0.7, 1]], ['torch', 0, -2.3]),
  doors_couriers: set([G.sand, 2.8], [['shells', -2.1, -1.2, 0.3], ['bones', 1.6, 0.8], ['crate', 2.3, -1, 0.4, 0.8]], ['lantern', -2.4, 0.3]),
  doors_chainforge: set([G.stone, 2.8], [['chain_pillar', -2.4, -1.2, 0.3], ['chain_pillar', 2.4, -1.2, -0.3], ['anvil', 0, -2.4, 0, 0.9]]),
  doors_kiln: set([G.ash, 3], [['firewood', -2.7, -1.4, 0.3, 0.9], ['stump', 2.8, -1.2, 0, 0.8], ['weapon_rack', 0.4, -3, 0, 0.8]]),
  doors_links: set([G.stone, 2.8], [['chain_link', -2.4, -1.1, 0.6, 0.8], ['chain_link', 2.4, -1.3, -0.4, 0.7], ['anvil', 0.2, -2.4]]),
  doors_toys: set([G.grass, 2.6], [['rock', -1.9, -1.1, 0.3, 0.8], ['roots', 1.9, -1.2, 0.8, 0.9], ['fence', 0, -2.4, 0.05, 0.8]]),
  /** Was der Eintreiber gestern geholt hat */
  doors_collector: set([G.dirt, 2.8], [['garden_bench', -2, -1.4, 0.5], ['table', 2.1, -1.3, -0.4, 0.8], ['woodpile', 0, -2.6]]),

  // ------------------------------------------------------------ Wüste am Leuchtturm
  /** Kasimirs altes Lager: Zelt nach Süden, Suppe nach Norden */
  sands_trail: set([G.path, 2.8], [['dune_tent', -2.8, -1.4, 0.5, 0.9], ['barrel', 1.9, -1], ['weapon_rack', 2.7, -0.4, -0.5, 0.9], ['bones', -1.4, 0.7], ['banner_torn', 0.6, -2.2, 0.1]]),
  sands_lampers: set([G.slab, 3], [['drafting_table', -2.9, -1.2, 0.5, 0.9], ['crate', 2.4, -1.4, 0.3, 0.9], ['urn', 3.1, -0.6], ['brass_lamp', -1.9, -2.1]]),
  /** Freier Blick zum Turm: nur Sockelsteine und ein vergessener Putzeimer */
  sands_mirrors: set([G.slab, 2.6], [['urn', 1.7, 0.5, 0.4, 0.8], ['rubble', -1.8, 0.6, 0, 0.6]]),
  sands_village: set([G.slab, 2.6], [['candles', -1.5, 0.7], ['candles', 1.5, 0.7], ['urn', 1.9, -0.4, 0, 0.8]]),
  sands_marshal: set([G.path, 3], [['weapon_rack', -2.4, -0.9, 0.4], ['banner', 2.3, -1.3, -0.2], ['crate', 1.5, -1.9, 0.4], ['barrel', -1.4, -2]], ['torch', 0, -1.6]),
  /** Was Kasimirs Leute sonst noch eingepackt haben */
  sands_lamps: set([G.path, 2.6], [['brass_lamp', -1.9, -1.1], ['crate', 2.1, -1, 0.5, 0.9], ['blind_mirror', 0.5, -2.3, 0.2, 0.9], ['sacks', -2.7, -0.2]]),
  sands_polish: set([G.slab, 2.7], [['barrel', 1.8, 0.2, 0, 0.8], ['urn', -1.7, 0.4, 0, 0.8], ['pillar_broken', -2.5, -1.2, 0.3]]),
  sands_well: set([G.slab, 2.8], [['urn', -1.9, -0.9], ['urn', -2.5, -0.3, 1, 0.9], ['barrel', 2.1, -1], ['dead_palm', 2.9, -1.9], ['bones', 1.5, 0.8]]),
  sands_chains: (s) => { s.paint(3, G.stone, 1, 0, -0.3); s.put('chain_link', -2.5, -1, 0.4, { scale: 0.8 }); s.put('chain_link', 2.5, -1.1, 2.6, { scale: 0.8 }); s.put('rubble', 0, -2.3, 0, { scale: 0.9 }); s.put('bones', 1.3, 0.9); },
  /** Ausgetrunkene Lampen */
  sands_moth: set([G.path, 2.8], [['brass_lamp', -1.8, -0.7, 0.4], ['brass_lamp', 1.8, -0.8, 1.2], ['brass_lamp', 0, -1.9], ['dead_palm', -2.9, -1.4], ['bones', 0.8, 0.6]]),
  sands_traders: set([G.path, 3], [['cart', -3, -1.3, 0.8, 0.95], ['sacks', 2.3, -1.3], ['crate', 3.1, -0.5, 0.6, 0.9], ['urn', -2, 0.5]]),
  sands_dark: (s) => { s.paint(3, G.corrupted, 1.3, 0, -0.2); arc(s, 'rubble', 4, 2.3, { scale: 0.7 }); s.put('brass_lamp', -2.3, 0.3); s.put('bones', 1.4, 1); s.put('skull_pile', 2.4, -0.2, 0, { scale: 0.8 }); },
  /** Rückwege: Muschelbank im Heiligtum, Holzplatz im Wald */
  sands_polishing: set([G.shallow, 2.8], [['reeds', 2.4, -0.9], ['reeds', -2.6, 0.2], ['barrel', 2.6, 0.5, 0, 0.8]]),
  sands_handles: set([G.dirt, 3], [['log', -2.7, -1.4, 0.1, 0.9, 1], ['log', -2.6, -2.3, 0.05, 0.85, 1], ['stump', 2.4, -1.2, 0, 0.9], ['stump', 3, -0.2, 1, 0.7], ['fern', 1.2, -2]]),
  sands_colors: set([G.slab, 2.7], [['urn', -1.8, -0.7, 0, 0.9], ['urn', -1.2, -1.5, 1, 0.8], ['easel', 2.2, -1, -0.4], ['rubble', 1.4, -1.9, 0, 0.7]]),

  // ------------------------------------------------------------ Die Kette hinauf
  /** Hier wurde eben noch geschmiedet: Amboss, Zange und Späne neben dem neuen Glied */
  chain_tracks: (s, n) => { s.paint(2.8, n === 2 ? G.ash : G.stone, 0.6, 0, -0.3); s.put('anvil', -2.2, -1, 0.4, { scale: 0.9 }); s.put('barrel', 2.3, -1.2, 0, { scale: 0.9 }); s.put(n === 1 ? 'weapon_rack' : 'chain_link', 0.3, -2.5, 0.2, { scale: n === 1 ? 1 : 0.7 }); },
  /** Blasebalg und Kohlen: Das Schloss wird warm gehalten */
  chain_frauke: set([G.stone, 2.8], [['chain_pillar', -2.5, -1.2, 0.3], ['chain_pillar', 2.5, -1.2, -0.3], ['barrel', 3.1, 0.1, 0, 0.8]], ['brazier', 0, -2.4, 0, 0.9]),
  /** Lesepult und Bänke: Hier wird jeden Abend der Zettel vorgelesen */
  chain_foreman: set([G.wood, 2.9], [['lectern', 0, -1.8], ['garden_bench', -2.4, -0.6, 1.1], ['garden_bench', 2.4, -0.6, -1.1], ['banner_torn', 1.5, -2.6, -0.1]]),
  /** Sortiertisch der Poststelle, daneben Fächer, in die nie jemand etwas gelegt hat */
  chain_letters: set([G.wood, 2.7], [['table', 2.4, -1, 0.3, 0.9], ['bookshelf', -2.4, -1.2, 0.25, 0.9], ['book_pile', 1.6, -2, 0.3, 0.8]], ['candles', -1.7, 0.4]),
  /** Gräber der Gesellen, dann ein Glied des Urgroßvaters, zuletzt das Joch */
  chain_home: (s, n) => {
    s.paint(2.9, n ? G.stone : G.dirt, 0.5, 0, -0.3); for (const k of [-1, 1]) s.put(n === 0 ? 'gravestone' : 'chain_pillar', k * 2.2, -1, -k * 0.15, { scale: n ? 0.9 : 1 });
    if (n === 0) { s.put('gravestone', -0.9, -2.2, 0.05); s.put('gravestone', 1, -2.3, -0.06); s.put('candles', 1.5, 0.5, 0, { light: false }); } else s.put(n === 1 ? 'anvil' : 'banner', 0, -2.4, 0, { scale: 0.9 });
  },
  /** Gestapeltes Holz unter dem Dach; am dritten Ziel ein Kreis zum Sitzen */
  chain_break: (s, n) => { s.paint(2.8, G.dirt, 0.6, 0, -0.3); if (n === 2) { s.put('log', -3, 0.3, 0.5, { scale: 0.7, variant: 0 }); s.put('log', 3, 0.2, -0.5, { scale: 0.7, variant: 0 }); s.put('bell_frame', 0, -3.2, 0, { scale: 0.8 }); return; } s.put('woodpile', -2.3, -1.3, 0.2); s.put('stump', 2.2, -1, 0, { scale: 0.8 }); s.put('barrel', 1.3, -2, 0, { scale: 0.8 }); },
  /** Eine Pritsche, ein Napf und Striche an der Wand */
  chain_crew: set([G.stone, 2.8], [['straw_mat', -3.2, -0.6, 0.3, 0.8], ['bones', 1.6, 0.8], ['urn', 1.9, -0.9, 0, 0.8], ['chain_pillar', 0, -2.3, 0, 0.9]], ['torch', 2.6, -1.6]),
  chain_night: (s) => { s.paint(3.1, G.corrupted, 1.2, 0, -0.2); arc(s, 'crystal_violet', 4, 2.5, { scale: 0.55 }); s.put('chain_link', 0, -3.1, 0.3, { scale: 0.8 }); s.put('bones', 1.3, 1.1); },
  /** Regalreihe voller Kisten, davor die Waage */
  chain_rivets: set([G.stone, 2.8], [['crate', -2.2, -1.2, 0.2], ['crate', -2.8, -0.3, 0.7, 0.8], ['barrel', 2.2, -1.2], ['barrel', 2.8, -0.4, 0, 0.8], ['archive_shelf', 0, -2.6, 0, 0.85]]),
  /** Was vom letzten Haltering übrig ist */
  chain_worm: set([G.dirt, 3], [['chain_link', -2.3, -1, 0.7, 0.6], ['rubble', 2.2, -1.2], ['rubble', -1.3, -2, 1, 0.8], ['bones', 1.4, 0.8], ['chain_link', 2.9, 0.1, 1.6, 0.45]]),
  /** Zeichentisch, Modelle und Tinte in der alten Werkstatt */
  chain_workshop: set([G.wood, 2.7], [['drafting_table', -2.4, -1, 0.4, 0.9], ['book_pile', 2, -0.9, 0.3], ['chain_link', 0.4, -2.4, 0.3, 0.5]], ['candles', 1.6, 0.4]),
  /** Ein Mast im Wind und Tariks Putzeimer */
  chain_lanterns: set([G.stone, 2.6], [['fence', -2.2, -1.2, 0.2, 0.9], ['fence', 2.2, -1.2, -0.2, 0.9], ['barrel', 1.6, 0.5, 0, 0.6], ['crate', -1.7, 0.4, 0.4, 0.6]]),
  // ------------------------------------------------------------ Unterstadt: Das Ziel steht in der Mitte, dahinter Hausrat, der hundert Jahre gewartet hat
  // Vor dem Rohr hat jemand gesessen und gezählt
  cellar_knocks: (s, n) => { s.paint(2.7, G.stone, 0.6, 0, -0.2); s.put('chalk_wall', -2, -1.8, 0.2, { variant: n % 2 }); s.put('stump', 1.5, 0.5, 0, { scale: 0.7 }); s.put('candles', -1.4, 0.4, 0, { scale: 0.8 }); s.put(n === 1 ? 'barrel' : 'crate', 2.3, -1, 0.4, { scale: 0.85 }); },
  // Bänke vor jedem Aushang: Man las ihn gemeinsam
  cellar_crier: (s, n) => { s.paint(3, G.tile, 0.4, 0, -0.2); for (const k of [-1, 1]) s.put('log', k * 1.9, 1.1, 0, { scale: 0.65, variant: 0 }); s.put('banner', -2.4, -1.6, 0.15, { scale: 0.85 }); s.put('banner', 2.4, -1.6, -0.15, { scale: 0.85 }); s.put(n === 1 ? 'lectern' : 'crate', 1.4, -2.2, 0.1, { scale: 0.85 }); },
  // Der Tisch ist noch gedeckt, nur gegessen hat hier lange niemand
  cellar_bell: (s) => { s.paint(3.2, G.wood, 0.5, 0, -0.4); s.put('table', -1.1, -1.7, 0, { variant: 0 }); s.put('table', 1.1, -1.7, 0, { variant: 0 }); for (const x of [-1.9, 0, 1.9]) s.put('stump', x, -0.5, 0, { scale: 0.65 }); s.put('candles', 2.9, -0.9, 0, { scale: 0.8 }); },
  // Zwei Säcke liegen, wo sie gelandet sind; am Ofen steht alles bereit
  cellar_oven: (s, n) => { s.paint(n === 2 ? 3.2 : 2.6, n === 2 ? G.tile : G.dirt, 0.6, 0, -0.2); if (n === 2) { s.put('table', -2.6, -0.6, 0.4, { scale: 0.95 }); s.put('barrel', 2.5, -1.3, 0, { scale: 0.9 }); s.put('firewood', 2.9, 0.1, 0.4, { scale: 0.8 }); s.put('crate', -2.2, -1.9, 0.2, { scale: 0.8 }); return; } s.put('rubble', 1.8, -1.2, 0.4, { scale: 0.9 }); s.put('rubble', -1.9, -0.7, 1.3, { scale: 0.7 }); s.put('crate', -1.5, -1.9, 0.5, { scale: 0.8 }); },
  // Schlafplätze an der Kerzenwand: Hier sitzen sie und warten
  cellar_walk: (s, n) => { s.paint(3, G.wood, 0.5, 0, -0.3); for (const k of [-1, 1]) s.put('bunk', k * 2.9, -1.7, k * -0.25, { variant: (n + k + 3) % 3 }); s.put('sacks', 2.7, 0.3, 0.4, { scale: 0.75 }); s.put('candles', -2.4, 0.4, 0, { scale: 0.8 }); },
  cellar_seekers: set([G.dirt, 3], [['dug_earth', -2.5, -1.4, 0.3], ['dug_earth', 2.6, -1.3, 1.4, 0.8], ['crate', 3, 0, 0.5, 0.8], ['weapon_rack', 0.4, -2.6, 0.1, 0.9]], ['lantern', -2.4, 0.7]),
  // Regale voller Akten
  cellar_files: (s, n) => { s.paint(2.8, G.wood, 0.5, 0, -0.3); s.put('bookshelf', -2, -1.8, 0.2, { scale: 0.95 }); s.put(n === 1 ? 'lectern' : 'bookshelf', 1.9, -1.8, -0.2, { scale: 0.95 }); s.put('book_pile', 1.7, 0.6, 0.6); s.put('book_pile', -2.5, 0.2, 1.4, { scale: 0.8 }); },
  cellar_hinges: set([G.stone, 2.9], [['barrel', -2.7, -0.6, 0, 0.9], ['sacks', 2.7, -0.7, 0.4, 0.85], ['crate', 3, 0.5, 0.2, 0.7]], ['lantern', -2.2, 0.7]),
  // Wo ein Balken fehlt, liegt die Decke unten
  cellar_beams: set([G.dirt, 3.2], [['prop_beam', -3, -1.6, 0.3], ['rubble', 2.4, -1.6, 0.5, 1.2], ['rubble', -1.2, -2.4, 1.2], ['log', 1.6, 0.9, 0.5, 0.9, 0], ['log', 2.6, 0.2, 0.7, 0.8, 0], ['rock', 3.4, -0.6, 0.3, 0.9]]),
  cellar_dark: (s) => { s.paint(3.1, G.corrupted, 1.2, 0, -0.2); arc(s, 'candle_wall', 4, 2.9, { scale: 0.85 }); s.put('gravestone', 2, 0.9, 0.2, { scale: 0.8 }); },
  // Gute Stube im Keller
  cellar_family: (s, n) => { s.paint(2.9, G.wood, 0.4, 0, -0.2); s.put('table', 2.3, -0.9, 0.3, { scale: 0.85, variant: 0 }); s.put(n === 1 ? 'child_bed' : 'bunk', -2.6, -1.5, 0.3, { scale: 0.95 }); s.put('stump', 1.6, 0.6, 0, { scale: 0.65 }); s.put('urn', -2.1, 0.5, 0, { scale: 0.8 }); },
  // Unter jeder Glocke liegt, was Fledermäuse so liegen lassen
  cellar_bats: set([G.stone, 3], [['bones', 1.9, 0.9, 0.5, 0.7], ['bones', -2, 0.8, 1.6, 0.7], ['rubble', -2.8, -0.9, 0.3, 0.8]], ['lantern', -2.9, 0.2]),
  cellar_locks: set([G.tile, 2.9], [['gearwork', -2.8, -1.1, 0.4, 0.75], ['crate', 2.8, -0.9, 0.3, 0.85], ['table', 2.9, 0.3, 1.4, 0.8]], ['lantern', -2.3, 0.7]),
  // Rückwege
  cellar_moss: set([G.moss, 2.8], [['log', -2.2, -1.3, 0.3, 0.8, 1], ['fern', 1.9, -1.1], ['fern', -1.8, 0.8, 0.8], ['rock', 2.5, 0.1, 0.4, 0.9], ['mushroom_glow', -2.8, -0.2, 0, 0.8]]),
  cellar_hatches: set([G.stone, 2.9], [['rubble', -2.4, -0.9, 0.3], ['barrel', 2.6, -0.8, 0, 0.9], ['crate', 2.2, -1.8, 0.3, 0.9], ['urn', -2.2, 0.6, 0, 0.9]]),
};
export const hasVignette = (id: string) => id in VIGNETTES;
/** Setzt die Szene von Ziel `n` und hält den Platz davor frei. */
export function dressMark(id: string, s: Stage, n: number) { VIGNETTES[id]?.(s, n); }
