/** Handgesetzte Orte der Aschelande, dritter Teil: Brunnenstraße, Glasschlucht, Feuerfelsen, Erzbahn, Glasbläserdorf, Bauernhof. Aufbau: orte_kit.ts. */
import { F, G, SOLID, arch, blob, court, lake, rails, sdCircle, type Look } from './ashlands_kit';
import { amWeg, ort, reihe, type Patch, type Piece } from './orte_kit';

const Q = Math.PI / 2;
/** Beet oder Acker aus gleichlaufenden Furchen: `n` Streifen der Länge `len`, quer zur Drehung */
const furchen = (n: number, r: number, f: number, gap: number, len: number, rot: number): Patch[] => Array.from({ length: n }, (_, i) => { const d = (i - (n - 1) / 2) * gap; return [G.field, Math.round((r + d * (rot ? 0.707 : 1)) * 100) / 100, Math.round((f - d * (rot ? 0.707 : 0)) * 100) / 100, gap * 0.42, len, 0.1, rot]; });

/** An der verschütteten Brunnenstraße. Die Asche liegt bis unter die Dächer; frei gegraben sind nur die Höfe um die Brunnen. Licht: eine Laterne je Hof, dort ist das Wasser. */
export const WELLS: Look = {
  base: SOLID.ruin, floor: G.ash, swept: true, route: 'ortho', way: { half: 3.8, ground: G.ash, rough: 0.8, trail: G.tile, track: 1.7 },
  land(c, _p, at) { lake(c, at(116, 100), 26, SOLID.cliff, 4); lake(c, at(52, 20), 22, SOLID.cliff, 4); lake(c, at(92, 26), 14, SOLID.wall, 1); lake(c, at(20, 128), 12, SOLID.wall, 1); },
  shape: { _: blob(1.2, 1.06, 1), E: court(1, 1, 0.3, 0.3) },
  rooms: {
    S: ort('Das Straßenende', {
      floor: [[G.tile, 3.6, 3.6, 5, 2.4, 0.8, -Q / 2], [G.dirt, -4, -4, 4.6, 3, 1.2, 0, 'rund']],
      tall: [['roof_buried', -3.4, -8, 0.3, 0.95, 0], ['roof_buried', 6.6, -6.4, -0.5, 0.9, 1]],
      set: [['cart', -8.6, -1.6, 1.4, 1, 0], ['crate', -7.6, 2.4, 0.3, 1, 3], ['barrel', -6.4, 4, 0, 1, 1], ['fence', 1.6, -8.2, 0, 1, 0], ['lantern', 8, -1.4, 0, 1.1, 0], ['urn', 7, 0.6]],
    }),
    // Zwischen den Dächern hängen noch die Leinen, in den Bottichen steht alte Farbe
    A: ort('Brunnen der Färber', {
      core: 2.6,
      riss: [[SOLID.ruin, 1, 1, 3, 1.5, 0.35, 0.5]],
      mark: [-1.4, 6.4],
      floor: [[G.tile, 0, 5, 6, 4, 0.6, 0, 'rund'], [G.dirt, 0, -5.4, 6, 3, 1, 0, 'rund'], [G.shallow, -7, 1.4, 1.8, 1.4, 0.4, 0, 'rund']],
      tall: [['roof_buried', -0.4, -8.4, 0.2, 1, 1], ['roof_buried', 9, 5, -1, 0.95, 0], ['laundry', 3.6, -5.6, 0.3, 1, 0], ['laundry', -8.6, 5.4, 0.9, 1, 0]],
      set: [['bath_tub', -7.2, 1.2, 0.8, 1, 1020], ['bath_tub', -8.6, -1.2, 0.8, 1, 1021], ['bath_tub', 1, -5.4, 0, 1, 1020], ['barrel', 6.4, -4.4, 0, 1, 1], ['barrel', -5, 7.8, 0, 1, 1], ['table', 6.6, 3.2, -0.9], ['lantern', 1.6, 8, 0, 1.1, 0], ['urn', 5.4, 5.4, 0, 1.3], ['fern', -3.4, 5.4]],
    }),
    // Der Weg läuft hier über die Dachfirste, nicht zwischen den Häusern
    B: ort('Zwischen den Dächern', {
      core: 2.8,
      riss: [[SOLID.void, 0, 0, 3, 1.9, 0.35, 0.3]],
      floor: [[G.wood, 4.4, -5.6, 3, 2.4, 0.4, 0.2], [G.wood, 0.4, 6.8, 3, 1.8, 0.4], [G.dirt, 0, 0, 4, 3, 1, 0, 'rund']],
      tall: [['roof_buried', 0.4, 9, 0.1, 0.9, 1], ['roof_buried', 3.8, -8, 0.2, 1.05, 0], ['roof_buried', 8.4, -5, -0.5, 1, 1]],
      set: [['crate', 6, -2.8, 0.3, 1, 2], ['urn', 3.4, -3.8, 0, 1.2], ['urn', -4.4, 7.6, 0, 1.2], ['rubble', 5, 6.6, 0.4], ['banner_torn', -3, 7.4, 0.2]],
    }),
    K: ort('Der Dachboden', {
      floor: [[G.wood, 0, -1, 6, 5, 0.1]],
      tall: [['roof_buried', -2.4, -8.6, 0, 0.9, 1]],
      set: [['crate', -5.6, -3, 0.2, 1, 3], ['crate', -6, -0.6, 0.6, 1, 2], ['bunk', 5.4, -3.4, -0.6, 1, 0], ['sacks', -5, 2.4, 0.4], ['book_pile', 5.8, 0.4, -0.5, 0.9, 1020], ['urn', 3, -5, 0, 1.2], ['candles', -3, -4.4]],
    }),
    // Häute auf Rahmen, Gruben mit Lauge, und mittendrin der zweite Brunnen
    C: ort('Brunnen der Gerber', {
      riss: [[SOLID.water, 3.6, -4.8, 1.7, 1.2, 0.35, 0, 'rund'], [SOLID.water, 7, -2.6, 1.7, 1.2, 0.35, 0, 'rund'], [SOLID.water, -4, 4.4, 1.7, 1.2, 0.35, 0, 'rund'], [SOLID.water, -7.4, 2.2, 1.7, 1.2, 0.35, 0, 'rund']],
      mark: [3.4, -5.4],
      floor: [[G.tile, 3.4, -4.4, 5, 3.6, 0.6, 0, 'rund'], [G.shallow, -5.4, 4.4, 1.4, 1.1, 0.2, 0, 'rund'], [G.shallow, -2, 6.6, 1.4, 1.1, 0.2, 0, 'rund'], [G.dirt, -5, 5, 5, 4, 1, 0, 'rund']],
      tall: [['roof_buried', 8.4, -7.6, -0.5, 0.9, 0], ['pelt_rack', 8.8, -1.6, -0.9, 1, 1020], ['pelt_rack', 8, 2, -1.1, 1, 1021]],
      set: [['pelt_rack', -8, 1.6, 0.9, 1, 1020], ['barrel', -7.4, 5, 0, 1, 1], ['barrel', -4.4, 7.4, 0, 1, 3], ['table', -5.6, 1.6, 0.8], ['lantern', 0.6, -7.6, 0, 1.1, 0], ['fence', -0.4, 9, 0.1, 1, 1], ['urn', 6.4, -2.6, 0, 1.2]],
    }),
    // Ein Fuhrwerk blieb stecken und wurde selbst zum Hügel
    D: ort('Die verwehte Kreuzung', {
      riss: [[SOLID.cliff, 1, 6.4, 7, 2.6, 0.35, 0, 'rund']],
      floor: [[G.tile, 0, 0, 4.4, 3.6, 0.9, 0, 'rund'], [G.dirt, 1.4, 6.4, 5, 2.6, 1.2, 0, 'rund']],
      tall: [['roof_buried', 1, -8.4, 0, 1, 1], ['obelisk', 6.4, 2.4, -0.5, 0.8, 0]],
      set: [['cart', -1, 6.6, 1.8, 1.15, 1], ['crate', 2.4, 7.4, 0.4, 1, 3], ['barrel', 3.8, 5.8, 0, 1, 3], ['sacks', -4.4, 7, 0.4], ['fence', 7.4, 6, -0.7, 1, 1], ['fence', -7.6, 2.4, 1.1, 1, 0], ['rubble', -6, 4.6, 0.3], ['lantern', 4.6, -6.6, 0, 1.1, 0]],
    }),
    // Das alte Herz der Stadt: ein gefliester Platz unter dem Standbild, das alle Brunnen stiftete
    E: ort('Der Brunnenplatz', {
      core: 2.6,
      riss: [[SOLID.water, 0, 0, 3.2, 2.4, 0.35, 0, 'rund']],
      mark: [5.4, 4],
      floor: [[G.tile, 0, 0, 10, 10, 0.6], [G.stone, 0, 0, 5, 5, 0.3, 0, 'rund']],
      tall: [['statue_giant', 1.6, -8.2, 0, 0.9, 0], ['roof_buried', 9.6, -5.6, -0.6, 1, 0], ['roof_buried', -8, -7.6, 0.5, 1, 1]],
      set: [['urn', -1.4, -6.4, 0, 1.4], ['urn', 4.6, -6.4, 0, 1.4], ['garden_bench', -5, -5.4, 0.4], ['garden_bench', 7.8, -2.4, -0.7], ['pillar_broken', 10, 1.4, 0.3, 1, 1], ['pillar', 9.4, 5.4, 0, 0.9], ['pillar_broken', 2, 9.8, 0.2, 1, 2], ['lantern', -2.4, 8.8, 0, 1.1, 0], ['lantern', 8, 7.4, 0, 1.1, 0], ['barrel', 7.6, 2.4, 0, 1, 1], ['fern', 3.6, 5.2]],
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    at('S', 'A', 0.5, ['roof_buried', 5, 0, -Q, 0.85, 0], ['fence', -3.8, 0, Q], ['lantern', -3.6, 2.4, 0, 1.1, 0]); at('A', 'B', 0.5, ['roof_buried', 5, 0, -Q, 0.85, 1], ['urn', -3.6, 0, 0, 1.3], ['crate', -3.6, 1.6, 0.3, 1, 1]); at('B', 'C', 0.5, ['roof_buried', 5, 0, -Q, 0.9, 0], ['fence', -3.9, 1, Q]);
    at('C', 'D', 0.35, ['lantern', 3.6, 0, 0, 1.1, 0], ['rubble', -3.7, 0, 0.2]); at('C', 'D', 0.75, ['roof_buried', 5, 0, -Q, 0.8, 1]); at('D', 'E', 0.4, ['pillar_broken', 3.7, 0, 0.2, 0.9, 0], ['pillar', -3.7, 0, 0, 0.9]); at('D', 'E', 0.8, ['lantern', 3.5, 0, 0, 1.1, 0], ['lantern', -3.5, 0, 0, 1.1, 0]);
  },
  rims: [[SOLID.ruin, ['rubble', 'urn', 'fence'], 0.25], [SOLID.cliff, ['rock', 'charred_tree'], 0.4]], crumbs: ['rock', 'rubble', 'bones'],
};

/** In der Glasschlucht. Ein enger Riss im Blitz, der Boden schwarz wie Glas; Licht kommt nur aus den Splittern. */
export const GLASS: Look = {
  base: SOLID.cliff, floor: G.ash, swept: true, route: 'straight', way: { half: 2.9, ground: G.ash, rough: 0.5, trail: G.ember, track: 1 },
  land(c, _p, at) { lake(c, at(104, 60), 20, SOLID.lava, 3); lake(c, at(20, 128), 14, SOLID.lava, 3); lake(c, at(70, 20), 12, SOLID.lava, 2); },
  shape: { _: court(1.25, 0.72, 0.5, 0.8), C: court(1.1, 0.85, 0.5, 0.8), E: blob(1.8) },
  rooms: {
    S: ort('Der Einstieg', {
      floor: [[G.dirt, 0, 3, 6, 4, 1.2, 0, 'rund'], [G.ember, -1, -6, 2, 3, 0.8, 0, 'rund']],
      tall: [['obsidian', 7, -6.4, 0.4, 2.2, 0]],
      set: [['crate', -6.4, 1.8, 1.1, 1, 3], ['crate', 6.2, 1.6, 0.3, 1, 2], ['glass_orbs', 5.6, 4.6, -0.7, 0.9, 1], ['barrel', -5.2, 5.4, 0, 1, 3], ['lantern', 3.4, -6.6, 0, 1.1, 0], ['obsidian', -5.6, -5, 0, 1.4]],
    }),
    // Der Wind fährt durch die Splitter, und die Wand singt. Davor schlafen die Bestien
    A: ort('Die singende Wand', {
      riss: [[SOLID.lava, -6, 3.2, 2.2, 2.8, 0.35, 0, 'rund']],
      mark: [-7.4, -1.6], open: [[G.ash, -6.4, -1, 6.4, 6, 0.6, 0, 'rund']],
      floor: [[G.ember, -7.4, -2, 4, 4.6, 1, 0, 'rund'], [G.stone, 3, 1, 4, 3, 1, 0, 'rund']],
      tall: [['obsidian', -8.8, -6.6, 0.3, 2.6, 0], ['obsidian', -5, -7.8, 0, 2.2, 1], ['obsidian', -12, -3.4, 0.8, 2.2, 2], ['obsidian', -11.8, 1.6, 1.1, 1.8, 0]],
      set: [['obsidian', -8, 5.4, 0, 1.3], ['obsidian', -2.6, 7.4, 0, 1], ['skull_pile', -4.6, 6.8], ['rock_large', 6, -5.6, 0.4, 0.8], ['rock', 5.4, 4.4]],
    }),
    // Kaum breiter als zwei Schilde; an der Außenseite fehlt der Fels
    B: ort('Der Spalt', {
      floor: [[G.ember, 4.4, 1.4, 2.2, 4, 0.8, 0, 'rund']],
      mass: [[SOLID.lava, 5.8, 3.6, 1.6, 2, 0.5, 0, 'rund']],
      tall: [['obsidian', 5.4, -4, -0.5, 2.1, 0]],
      set: [['obsidian', -0.6, 6.4, 0, 1.5], ['obsidian', 3, 6.6, 0, 1.1], ['rock_large', -5.2, -3.6, 0, 0.7], ['lantern', 3.6, -5.6, 0, 1.1, 0]],
    }),
    // Von oben fallen Scherben: Der ganze Boden liegt voll davon
    C: ort('Splittergrund', {
      core: 2.3,
      riss: [[SOLID.lava, 0, 0, 2.5, 1.7, 0.35, 0.3, 'rund']],
      mark: [-5.6, -2.4], open: [[G.ash, -5, -1, 6, 6, 0.6, 0, 'rund']],
      floor: [[G.ember, 0, 0, 5, 7, 1.2, 0, 'rund'], [G.stone, -5, -3, 3, 3, 0.8, 0, 'rund']],
      tall: [['obsidian', -2.6, -8.4, 0, 2.5, 1], ['obsidian', 1.6, -7.6, -0.2, 1.9, 0], ['obsidian', -9.8, -4.4, 0.7, 2.2, 2]],
      set: [['obsidian', -9.6, 2.4, 0, 1.4], ['obsidian', -5.2, 7.4, 0, 1.2], ['lava_vent', -8, 5.4, 0, 0.8, 1], ['rock_large', 6.4, 4.4, 0, 0.7], ['skull_pile', -2.4, 5]],
      more(s) { s.litter(['obsidian'], 9, 6, 0, 0, { scale: 0.32, collide: 0 }); },
    }),
    // Die Glassucher stapelten hier ihre Ausbeute
    D: ort('Schwarzer Knick', {
      riss: [[SOLID.lava, 4.8, 4.4, 3.4, 2, 0.35, 0.3, 'rund']],
      floor: [[G.wood, 3.6, 2.6, 2.6, 2, 0.3, -0.6], [G.ember, 3, -4, 3, 2, 0.8, 0, 'rund']],
      tall: [['obsidian', 5.6, -3.6, -0.6, 2.3, 1]],
      set: [['glass_orbs', 4.6, 1.8, -0.8, 1, 0], ['glass_orbs', 3.2, 4.6, -0.4, 0.9, 1], ['crate', 5.8, 0, 0.3, 1, 1], ['cart', -2, 5.4, 1.9, 0.9, 1], ['obsidian', -5, -4, 0, 1.4], ['lantern', 1, 6.6, 0, 1.1, 0]],
    }),
    // Eine Wand aus einem einzigen Guss, höher als ein Haus. Außen herum bleibt Platz für den Dieb
    E: ort('Die Glaswand', {
      riss: [[SOLID.lava, -7.4, 4.6, 3.4, 2.6, 0.35, 0, 'rund'], [SOLID.lava, 7.8, 2, 2.6, 3.6, 0.35, 0, 'rund']],
      mark: [0.6, -4.4],
      floor: [[G.ember, 0, -4, 7, 5, 1.4, 0, 'rund'], [G.stone, 0, 1, 4, 3.4, 0.8, 0, 'rund']],
      tall: [['obsidian', -7.4, -8.6, 0.5, 2.7, 2], ['obsidian', -3.6, -10.4, 0.2, 2.9, 0], ['obsidian', 0.8, -10.8, 0, 2.7, 1], ['obsidian', 5, -10, -0.2, 2.9, 0], ['obsidian', 9, -7.4, -0.5, 2.5, 2]],
      set: [['obsidian', -10.6, -2.4, 0, 1.6], ['obsidian', 10.6, -1.6, 0, 1.5], ['obsidian', -10, 4, 0, 1.2], ['rock_large', 10.4, 4, 0, 0.8], ['skull_pile', -3.4, 1.6], ['glass_orbs', 3.8, -0.8, -0.6, 0.8, 1]],
      more(s) { s.litter(['obsidian'], 8, 5, 0, -1, { scale: 0.32, collide: 0 }); },
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    at('S', 'A', 0.4, ['obsidian', 3.2, 0, 0, 1.7], ['obsidian', -3.2, 1.4, 0, 1.4]); at('S', 'A', 0.8, ['lantern', 2.9, 0, 0, 1.1, 0], ['rock', -3, 0]); at('A', 'B', 0.5, ['obsidian', 3.2, 0, 0, 1.8], ['obsidian', -3.2, 0.6, 0, 1.2]); at('B', 'C', 0.4, ['obsidian', 3.2, 0, 0, 1.4], ['lantern', -2.9, 0, 0, 1.1, 0]); at('B', 'C', 0.8, ['obsidian', -3.3, 0, 0, 1.9]);
    at('C', 'D', 0.5, ['obsidian', 3.3, 0, 0, 1.9], ['bones', -2.6, 0]); at('D', 'E', 0.35, ['obsidian', 3.2, 0, 0, 1.5], ['obsidian', -3.2, 1, 0, 1.7]); at('D', 'E', 0.75, ['lantern', 2.9, 0, 0, 1.1, 0], ['obsidian', -3.2, 0, 0, 1.3]);
  },
  rims: [[SOLID.cliff, ['obsidian', 'obsidian', 'rock'], 0.45], [SOLID.lava, ['obsidian'], 0.4]], crumbs: ['rock', 'rock', 'bones'],
};

/** Auf dem Feuerfelsen. Durch den Brandwald hinaus auf eine Felsnase, unter der nichts mehr ist. Licht: Der Wald ist dunkel, vorn brennt das Feuer. */
export const SIGNAL: Look = {
  base: SOLID.void, floor: G.dirt, swept: true, way: { half: 3.6, ground: G.dirt, rough: 1.2, trail: G.path },
  land(c, _p, at) { lake(c, at(96, 26), 44, SOLID.cliff, 4); lake(c, at(134, 40), 34, SOLID.cliff, 4); lake(c, at(38, 34), 34, SOLID.cliff, 4); lake(c, at(26, 66), 18, SOLID.cliff, 3); lake(c, at(56, 98), 17.5, SOLID.cliff, 2); lake(c, at(70, 10), 12, SOLID.forest, 2); },
  shape: { _: blob(1.8), E: blob(0.7, 1, 1) },
  rooms: {
    S: ort('Der Hangweg', {
      floor: [[G.ash, 0, 0, 6, 5, 1.6, 0, 'rund'], [G.path, -4, -4, 5, 1.8, 0.8, -Q / 2]],
      tall: [['charred_tree', 5, -7, 0.4, 2, 0]],
      set: [['cart', 8.6, -1.6, -1.4, 1, 1], ['sacks', 7, 1.8, 0.3], ['crate', 5.6, 4.4, 0.4], ['stump', -6.8, 2.6, 0, 1.1], ['log', -3.4, 7, 0.4, 0.9, 1], ['lantern', -2, -7.4, 0, 1.1, 0], ['fence', -7.8, -1, 1.1, 1, 0]],
    }),
    // Hier fielen Bäume, bevor das Feuer kam: Stämme liegen gestapelt, die Axt steckt noch
    A: ort('Der Holzschlag', {
      riss: [[SOLID.void, 8, -0.8, 2.4, 2.2, 0.35, 0, 'rund']],
      mark: [4.4, -4.4],
      floor: [[G.ash, 5, -5, 5, 4, 1.2, 0, 'rund'], [G.wood, 6.6, 0.4, 2, 1.6, 0.6, -0.4]],
      tall: [['charred_tree', 0.6, -8.2, 0.2, 1.7, 1], ['charred_tree', 9, -5, 1, 1.8, 0], ['charred_tree', -9.4, -2, 2, 1.6, 2]],
      set: [['log', 8, -1, 0.9, 1, 0], ['log', 8.4, 0.6, 0.9, 1, 1], ['woodpile', 7, 3, -0.8, 1, 0], ['woodpile', 0.6, -6.4, 0.1, 1, 1], ['stump', 2.4, 6.4, 0, 1.1], ['stump', -1.4, 7.8, 0, 1.2], ['stump', 5, 6, 0, 0.9], ['stump', -7.8, 1.4, 0, 1], ['cart', 0.6, 9.4, 1.4, 1, 0], ['lantern', 1.6, -4.8, 0, 1, 0]],
    }),
    K: ort('Köhlerplatz', {
      floor: [[G.ash, -1, 0, 6, 5, 1, 0, 'rund'], [G.ember, -4.4, -2.6, 1.8, 1.4, 0.4, 0, 'rund']],
      tall: [['charcoal_kiln', -4.4, -4, 0.5, 1, 1020]],
      set: [['charcoal_kiln', -5.6, 1.8, 0.9, 0.85, 1021], ['woodpile', 0.4, -6.6, 0, 1, 0], ['firewood', 1.4, 5.6, 0.2, 1, 1021], ['sacks', -2.4, 5, 0.3], ['bellows', -1.8, -4.4, -0.6, 0.9, 1020]],
    }),
    // Nur Stämme und Schatten. Zwischen ihnen geht der Weg fast verloren
    B: ort('Verbrannter Hain', {
      riss: [[SOLID.lava, -4, 4.8, 4, 1.3, 0.35, -0.2, 'rund']],
      floor: [[G.ash, 0, 0, 9, 7, 1.8, 0, 'rund']],
      tall: [['charred_tree', -6.8, -5.8, 0.3, 1.8, 0], ['charred_tree', -2.6, -7, 1, 2.1, 1], ['charred_tree', 2.4, -6.4, 2, 1.8, 2], ['charred_tree', 6.4, -4.4, 0.6, 1.9, 0], ['charred_tree', 9.4, -0.6, 1.4, 1.6, 1]],
      set: [['log', -4.4, 5.8, 0.4, 1, 1], ['stump', -1, 6.6, 0, 1.2], ['log', 3.8, 7.6, -0.5, 1, 0], ['roots', 0.8, -4.8, 0.3], ['roots', -4.8, -3.8, 1.3], ['rock', 7, 3]],
    }),
    // Am Rand des Waldes: Hütte, Holz für den Winter, und von hier hört man den Wind
    C: ort('Der Holzstapel', {
      riss: [[SOLID.cliff, -6.4, -2, 3, 3.4, 0.35, 0, 'rund']],
      mark: [-3, 1.4],
      floor: [[G.wood, -5, -7.6, 5, 2, 0.3], [G.ash, 0, 0, 6, 5, 1.2, 0, 'rund'], [G.moss, 8, 5, 4, 3, 1.2, 0, 'rund'], [G.wood, 0, 2.6, 2, 1.4, 0.8, 0.4]],
      tall: [['house_ruin', -4.6, -10.4, 0.2, 0.9, 1]],
      set: [['woodpile', -10.4, -3, 0.9, 1, 0], ['woodpile', -10.6, 0.6, 1.3, 1, 1], ['woodpile', 9.6, 4.6, -0.9, 1, 0], ['lantern', 0.4, -9.6, 0, 1.1, 0], ['stump', 0.6, 4.8, 0, 1.1], ['woodpile', 4.6, -3.4, -0.4, 1, 0], ['log', 5, 2.4, 0.9, 0.8, 0], ['crate', -4.6, -2.6, 0.4, 1, 1], ['cart', 8.8, 8, 2.2, 1, 0], ['fence', -8.4, 7.4, Q / 2, 1, 0], ['fence', -5.6, 9.8, Q / 2, 1, 1]],
    }),
    // Der letzte Fels vor dem Abgrund. Das Feuer steht so, dass man es im ganzen Tal sieht
    E: ort('Die Felsnase', {
      riss: [[SOLID.void, -12, 7.6, 6, 6, 0.35, 0, 'rund'], [SOLID.void, 12, 7.6, 6, 6, 0.35, 0, 'rund']],
      mark: [0, 2.4],
      floor: [[G.stone, 0, 2, 8, 6.6, 0.6, 0, 'rund'], [G.ash, 0, 2.4, 3.4, 2.8, 0.5, 0, 'rund'], [G.path, 1, -8, 2, 6, 0.6, -0.2]],
      tall: [['pillar', -8.4, -5.4, 0, 1.1], ['pillar', 8.6, -5, 0, 1.1]],
      set: [['banner_torn', -6.6, -5.8, 0.1], ['banner_torn', 7, -6, -0.1], ['woodpile', -8.6, 0.4, 1.2, 1, 0], ['firewood', -7.8, 3, 1.1, 1, 1021], ['woodpile', 8.8, 0.8, -1.2, 1, 1], ['log', -4.8, 7.2, 0.6, 0.9, 0], ['log', 5, 7.4, -0.6, 0.9, 0], ['bridge_rail', -8.6, 9.4, Q / 2], ['bridge_rail', 8.6, 9.4, -Q / 2], ['bridge_rail', -2.4, 12.8, 0.1], ['bridge_rail', 2.6, 12.8, -0.1], ['lantern', -11, 5.4, 0, 1.1, 0], ['lantern', 11, 5.4, 0, 1.1, 0], ['pillar_broken', 11.4, -0.6, 0.3, 1, 1]],
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    at('S', 'A', 0.4, ['charred_tree', 3.8, 0, 0.3, 1.5, 0], ['stump', -3.6, 1]); at('S', 'A', 0.8, ['log', -4, 0, 0.2, 0.9, 1], ['lantern', 3.4, 0, 0, 1.1, 0]); at('A', 'B', 0.35, ['charred_tree', 3.8, 0, 1, 1.6, 1], ['charred_tree', -3.9, 1, 2, 1.3, 2]); at('A', 'B', 0.75, ['lantern', 3.4, 0, 0, 1.1, 0], ['log', -4, 0, 0.1, 1, 0]);
    at('B', 'C', 0.5, ['charred_tree', 3.8, 0, 0, 1.6, 0], ['stump', -3.6, 0, 0, 1.2]); at('C', 'E', 0.3, ['fence', 3.8, 0, Q], ['fence', -3.8, 0, Q], ['lantern', 3.4, 2.2, 0, 1.1, 0]); at('C', 'E', 0.7, ['fence', 3.8, 0, Q, 1, 1], ['pillar_broken', -3.6, 0, 0.2, 0.9, 0]);
  },
  rims: [[SOLID.cliff, ['charred_tree', 'stump', 'rock'], 0.4], [SOLID.void, ['rock', 'fence'], 0.12], [SOLID.forest, ['charred_tree', 'stump'], 0.3]], crumbs: ['rock', 'roots', 'bones'],
};

/** An der alten Erzbahn. Ein Gleis von Anfang bis Ende, jeder Halt eine Station: verladen, umsteigen, auszahlen, sprengen. Licht: Signallaternen am Gleis. */
export const PAY: Look = {
  base: SOLID.cliff, floor: G.dirt, swept: true, route: 'straight', way: { half: 3.8, ground: G.dirt, rough: 0.5 },
  land(c, _p, at) { lake(c, at(104, 60), 22, SOLID.void, 2); lake(c, at(126, 88), 24, SOLID.void, 3); lake(c, at(78, 26), 22, SOLID.void, 3); lake(c, at(40, 40), 24, SOLID.ruin, 2); lake(c, at(52, 118), 14, SOLID.lava, 2); },
  shape: { _: court(1.1, 0.9, 0.35, 0.6), C: (c, r, _x, floor) => c.carve(sdCircle(r.x, r.z, r.r), r, r.r + 2, floor, 0.4, r.id + 1) },
  rooms: {
    S: ort('Das Verladegleis', {
      floor: [[G.wood, 0, -6.4, 6, 1.6, 0.2, 0.1], [G.ash, 0, 5, 7, 3, 1.4, 0, 'rund']],
      tall: [['crane', -4, -9.2, 0.2, 1.35, 0]],
      set: [['crate', 0.6, -7, 0.1, 1, 3], ['crate', 2.6, -7.2, 0.3, 1, 2], ['ore_cart', 6, -5, 1.2, 1, 0], ['coal_heap', -7.8, 2.4, 0.3, 0.9, 1], ['ore_cart', -4, 6, 0.6, 1, 1], ['barrel', 2.4, 7.2, 0, 1, 3], ['lantern', 7.8, -0.6, 0, 1.1, 0], ['rock', 5.4, 6.4]],
    }),
    // Zwei Gleise treffen sich, dazwischen steht das Stellwerk
    A: ort('Die Weiche', {
      riss: [[SOLID.void, -1, 7.8, 7, 2.4, 0.35, -0.1, 'rund']],
      mark: [2.4, -5.2],
      floor: [[G.stone, 0, -5.6, 7, 2.6, 0.5, 0.2], [G.ash, 0, 6, 8, 3, 1.4, 0, 'rund']],
      tall: [['tower_ruin', -4.6, -8.4, 0.1, 0.8, 1], ['chain_pillar', 7.4, -6.4, -0.4, 1.1]],
      set: [['rail_track', -5.6, 4.6, 1.2, 1, 0], ['rail_track', -1.8, 5.8, 1.35, 1, 0], ['rail_track', 2, 6.4, 1.55, 1, 1], ['ore_cart', -7.4, 4, 1.2, 1, 0], ['ore_cart', 5, 6.6, 1.7, 1, 1], ['lantern', -0.8, -7.2, 0, 1.2, 0], ['lantern', 8.2, 5.6, 0, 1.1, 0], ['crate', 5.8, -5.4, 0.2, 1, 3], ['barrel', -7.8, -4.4, 0, 1, 3], ['rock', -3, 8.4]],
    }),
    // Der Schalter steht offen, die Lohntüten liegen noch in der Reihe
    B: ort('Das Lohnbüro', {
      riss: [[SOLID.void, -7.6, 6.6, 3.2, 2.6, 0.35, 0, 'rund']],
      mark: [0, 5.4],
      floor: [[G.tile, 0, -5.4, 6, 3, 0.2], [G.stone, 0, 4.4, 6, 3, 0.8, 0, 'rund']],
      tall: [['house_ruin', -2.8, -8.8, 0, 0.95, 0], ['bookshelf', 3.8, -7.6, 0, 1, 0], ['bookshelf', 6, -7.2, -0.2, 1, 1]],
      set: [['table', -1, -5, 0, 1, 0], ['table', 2, -5, 0, 1, 1], ['candles', 0.5, -4.8], ['urn', 4.4, -5.6, 0, 1.2], ['fence', -7.6, 5.4, 0.3, 1, 0], ['fence', -4.4, 7.6, 0.2, 1, 0], ['fence', 6, 7, -0.2, 1, 0], ['garden_bench', -7.4, -3.6, 0.6], ['lantern', 7.6, -3.4, 0, 1.2, 0], ['crate', 3.4, 7.6, 0.4]],
    }),
    // Unter den Schwellen ist nichts mehr
    C: ort('Das Viadukt', {
      riss: [[SOLID.void, 0, -7, 8, 2.6, 0.35, -0.3, 'rund'], [SOLID.void, 0, 7, 8, 2.6, 0.35, -0.3, 'rund']],
      floor: [[G.wood, 0, 0, 3, 9, 0.1, 1.25], [G.stone, 0, 0, 8, 7, 0.8, 0, 'rund']],
      tall: [['pillar', -4.4, -7, 0, 1.1], ['pillar', 4, -7.4, 0, 1.1]],
      set: [['bridge_rail', -0.2, -7.8, 0], ['bridge_rail', -6.8, -4.8, 0.7], ['pillar_broken', -5, 6.6, 0.3, 1, 1], ['bridge_rail', -1.2, 7.8, 0], ['pillar_broken', 3.6, 7.2, 0.3, 1, 0], ['lantern', 6.6, -4.4, 0, 1.2, 0], ['crate', 6, 4.6, 0.4]],
    }),
    // Hier wurde der Berg aufgebrochen. Was übrig blieb, liegt ordentlich in Fässern
    D: ort('Der Sprengplatz', {
      riss: [[SOLID.void, 4.4, 6.8, 4, 2.2, 0.35, 0, 'rund']],
      mark: [-1.6, 6],
      floor: [[G.ember, 3, -5.8, 3, 2, 1, 0, 'rund'], [G.ash, 0, -3, 9, 4, 1.6, 0, 'rund']],
      mass: [[SOLID.cliff, 1.2, -8.6, 3.4, 1.6, 0.8, 0, 'rund']],
      tall: [['rock_large', -5, -6.6, 0.4, 1.15], ['rock_large', 7.2, -6, 1.4, 1]],
      set: [['barrel', -8, -2.4, 0, 1, 3], ['barrel', -7, -3.6, 0, 1, 0], ['crate', 8.6, -2.4, 0.3, 1, 1], ['barrel', 7.4, 4.8, 0, 1, 3], ['barrel', 8.4, 3.6, 0, 1, 0], ['rubble', 0.4, -5.4, 0.3, 1.1], ['rubble', 4.6, -4.4, 1, 0.9], ['rock', -3.4, -4.6], ['lantern', -4.8, 7.4, 0, 1.2, 0], ['ore_cart', 4, 7.6, 1.8, 1, 1]],
    }),
    // Prellbock, Schmelzofen, Kran: Weiter fuhr hier niemand
    X: ort('Die Endstation', {
      riss: [[SOLID.void, 8.6, 6.6, 5, 3.6, 0.35, 0, 'rund']],
      floor: [[G.stone, 2, -4, 8, 4, 0.5, 0.1], [G.ember, 4.6, -6, 2, 1, 0.5, 0, 'rund'], [G.wood, 6.6, 3.4, 2.4, 3, 0.2, -0.3]],
      tall: [['chimney', 4.6, -8, 0, 1.15, 0], ['crane', -2.4, -8.8, 0.3, 1.45, 0]],
      set: [['coal_heap', 8.6, -4.6, 0.3, 0.95, 0], ['log', 8.2, 0.8, 1.6, 1.1, 0], ['crate', 7.6, 3.4, 0.2, 1, 3], ['crate', 6.4, 5.4, 0.5, 1, 2], ['ore_cart', 1, -6.8, 1.3, 1, 0], ['ore_cart', -5.6, -6, 0.8, 1, 2], ['brazier', 0.6, 8.6, 0, 1.2], ['weapon_rack', -5.4, 7.4, 2.6], ['chain_pillar', -8.6, 4.4, 0.6, 0.9], ['lantern', 9.6, 6.4, 0, 1.2, 0]],
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    at('S', 'A', 0.4, ['lantern', 3.5, 0, 0, 1.2, 0], ['ore_cart', -3.8, 0.4, 0.3, 1, 1]); at('A', 'B', 0.5, ['lantern', 3.5, 0, 0, 1.2, 0], ['crate', -3.6, 0, 0.3, 1, 3], ['barrel', -3.6, 1.8, 0, 1, 3]);
    at('B', 'C', 0.5, ['pillar_broken', 3.7, 0, 0.2, 1, 0], ['pillar_broken', -3.7, 0, 0.2, 1, 2]); at('C', 'D', 0.5, ['lantern', 3.5, 0, 0, 1.2, 0], ['bridge_rail', -3.8, 0, Q]); at('D', 'X', 0.3, ['rock_large', 4.4, 0, 0.3, 0.8], ['rubble', -3.7, 0.6]); at('D', 'X', 0.8, ['chain_pillar', 3.7, 0, 0, 1], ['chain_pillar', -3.7, 0, 0, 1]);
  },
  rims: [[SOLID.cliff, ['rock', 'rock_large', 'rubble'], 0.4], [SOLID.void, ['rock'], 0.15], [SOLID.ruin, ['crate', 'rubble'], 0.25]], crumbs: ['rock', 'rock', 'rubble'],
  finish(c, p) { rails(c, p.links.filter((l) => l.kind === 'main').flatMap((l) => l.pts)); },
};

/** Im Glasbläserdorf. Hütten rund um den großen Ofen; an jeder Werkstatt sieht man, was dort mit dem Glas geschah. Licht: Glaskugeln glimmen vor den Türen. */
export const GLAZIERS: Look = {
  base: SOLID.cliff, floor: G.dirt, swept: true, way: { half: 3.4, ground: G.dirt, rough: 0.8, trail: G.stone, track: 1.7 },
  land(c, _p, at) { lake(c, at(74, 60), 14, SOLID.ruin, 1); lake(c, at(112, 40), 22, SOLID.ruin, 3); lake(c, at(20, 130), 16, SOLID.ruin, 3); lake(c, at(52, 112), 10, SOLID.ruin, 1); lake(c, at(10, 72), 9, SOLID.wall, 1); },
  shape: { _: blob(1), B: blob(0.8, 1.02, 1.02) },
  rooms: {
    S: ort('Der Dorfweg', {
      floor: [[G.stone, -3.6, -3.6, 5, 1.8, 0.6, -Q / 2], [G.moss, 4, 3, 4, 3, 1.2, 0, 'rund']],
      tall: [['tree_dead', 5.6, -6, 0.3, 1.3, 0]],
      set: [['fence', 1.6, -8.4, 0, 1, 0], ['fence', 8.2, -2.6, -1, 1, 0], ['fence', 8.6, 1, -1.4, 1, 1], ['cart', 6.4, 3.6, -0.8, 1, 0], ['glass_orbs', 4.6, 6.4, -0.4, 0.9, 1], ['lantern', -7.4, -1, 0, 1.1, 0], ['bush', -6.4, 4.4], ['stump', -3.6, 7.4]],
      more(_s, x) { arch(x, 7.6, 1.3, 'arch_broken'); },
    }),
    // Lehm für die Öfen. Die Grube ist vollgelaufen, der Karren steht bis zur Achse darin
    A: ort('Die Lehmgrube', {
      riss: [[SOLID.water, -6.4, 1, 3, 4.4, 0.35, 0, 'rund']],
      mark: [-4.4, 4.6],
      floor: [[G.shallow, -6.4, -3.4, 3.6, 2.8, 0.8, 0, 'rund'], [G.wood, -4.4, 0.6, 2.2, 0.8, 0.1, 0.3]],
      tall: [['house_ruin', -0.8, -9.4, 0.1, 0.85, 1]],
      set: [['cart', -7, -3.4, 0.8, 1, 1], ['barrel', -9, -0.6, 0, 1, 1], ['sacks', -8.8, 2.4, 0.6], ['rock_large', -4, -6.8, 0.3, 0.7], ['crate', 3, -6.4, 0.2, 1, 3], ['glass_orbs', 7.8, -1.2, -1, 1, 0], ['fence', 0.4, 9, 0.1, 1, 0], ['lantern', 7, 1.4, 0, 1.1, 0], ['stump', -7.4, 6.4]],
    }),
    // Der große Ofen brennt noch. Um ihn stehen vier Stände, als käme gleich jemand zurück
    B: ort('Platz am Kuppelofen', {
      core: 3.6,
      floor: [[G.tile, 0, 0, 9.4, 9.4, 0.5, 0, 'rund'], [G.ember, 0, 0, 4.8, 4.8, 0.6, 0, 'rund']],
      tall: [['glass_kiln', 0, 0, 0, 1.4, 0], ['house_ruin', 5.4, -10.4, -0.2, 0.95, 0], ['house_ruin', 11.4, -4.6, -0.7, 0.9, 1]],
      set: [['glass_orbs', 1, -9, 0, 1, 0], ['table', 3.6, -8.4, -0.1], ['glass_orbs', 9, -1.4, -1.2, 1, 1], ['crate', 8.4, -6.6, 0.4, 1, 3], ['glass_orbs', -8.4, 3.4, 1.2, 1, 0], ['table', -9.4, 0.4, 1.3, 1, 1], ['coal_heap', 3.6, 9.6, 0.3, 0.9, 0], ['firewood', 0.4, 10, 0.1, 1, 1020], ['lantern', -2.4, -9.4, 0, 1.1, 0], ['lantern', 9.4, 2.4, 0, 1.1, 0], ['lantern', -6.4, 8, 0, 1.1, 0], ['fence', 7.4, 10, -0.6, 1, 1]],
    }),
    K: ort('Das Sandlager', {
      floor: [[G.sand, 0, 0, 6, 5, 0.8, 0, 'rund']],
      tall: [['sand_drift', 3.4, -4.6, 0.2, 1.4, 0]],
      set: [['sacks', 5.4, -1.4, 0.4], ['sacks', 6, 0.6, 1.2], ['barrel', 0.4, -6.4, 0, 1, 3], ['crate', 4.8, 3, 0.3, 1, 3], ['cart', -2.6, 5, 2, 0.9, 0], ['lantern', -0.8, 6.8, 0, 1.1, 0]],
    }),
    // Räder, Bänke, Ausschuss: Hier bekam das Glas seinen Schliff
    C: ort('Die Schleiferei', {
      riss: [[SOLID.water, -1, 7.4, 2.8, 1.5, 0.35, 0, 'rund']],
      mark: [-3, 5],
      floor: [[G.wood, -4.6, -3.6, 5, 2.6, 0.2, 0.3], [G.stone, 0, 4.4, 6, 3, 0.8, 0, 'rund']],
      tall: [['house_ruin', -9, -5.6, 0.8, 0.85, 0], ['millstone', -0.6, -6.8, 0, 0.9, 1020]],
      set: [['table', -6, -3.4, 0.4], ['table', -3.4, -3.8, 0.1, 1, 2], ['glass_orbs', -8.4, -1, 1, 0.95, 1], ['glass_orbs', 2.6, -6.6, -0.3, 0.9, 0], ['barrel', -8.6, 2, 0, 1, 1], ['lantern', 0.8, -4.6, 0, 1.1, 0], ['crate', -8, 5, 0.3, 1, 2], ['fence', 1.4, 9, 0, 1, 0], ['fence', -5.2, 8.6, 0.3, 1, 1]],
      more(s) { s.litter(['rock'], 5, 3, -4.4, -2, { scale: 0.3, collide: 0 }); },
    }),
    // Regale voller Kugeln, zum Abkühlen in Reihen gestellt. Sie sind noch heiß
    D: ort('Der Trockenhof', {
      core: 2.6,
      riss: [[SOLID.lava, 0, 0, 3, 1, 0.35, 0.2]],
      mark: [1, 5.4],
      floor: [[G.stone, 0, -4, 8, 4, 0.4], [G.ash, 0, 5, 7, 3, 1, 0, 'rund']],
      tall: [['chimney', -7.4, -4.4, 0.5, 0.95, 1]],
      set: [...reihe('glass_orbs', 4, -4, -7, 5.6, -7, 0, 1, 0), ['glass_orbs', -7, -0.8, 1.1, 1, 0], ['glass_orbs', 8, -4.4, -0.9, 1, 1], ['lantern', -1.8, -5, 0, 1.1, 0], ['table', 7, 6, -0.7], ['crate', -2.4, 8.2, 0.3, 1, 3], ['barrel', 8.4, 4, 0, 1, 1], ['fence', 4.6, 9, -0.2, 1, 0]],
    }),
    // Hinter dem letzten Zaun beginnt wieder die Asche
    X: ort('Hinter dem Dorf', {
      riss: [[SOLID.cliff, 7.6, 6.4, 5, 3.2, 0.35, 0, 'rund']],
      floor: [[G.moss, 0, 0, 8, 6, 1.6, 0, 'rund'], [G.ash, 5, 5, 5, 4, 1.4, 0, 'rund']],
      tall: [['charred_tree', 3.4, -7.4, 0.2, 1.9, 0], ['tree_dead', -3.6, -7.6, 0.4, 1.3, 2]],
      set: [['fence', 7.4, -4.6, -0.7, 1, 0], ['fence', 9, -1.4, -1.3, 1, 1], ['fence', 9, 2.2, -1.7, 1, 0], ['glass_orbs', 0.4, -6.6, 0, 0.9, 1], ['lantern', -1.4, -5.8, 0, 1.1, 0], ['cart', 6.2, 5.2, 2.2, 1, 0], ['stump', -4.6, 6.6, 0, 1.1], ['log', 0.8, 8.2, 0.2, 0.9, 1], ['gravestone', -7, -5, 0.4], ['bush', 6.4, -6.4]],
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    at('S', 'A', 0.5, ['fence', 3.7, 0, Q], ['lantern', -3.3, 0, 0, 1.1, 0]); at('A', 'B', 0.4, ['glass_orbs', 3.7, 0, -Q, 0.9, 1], ['fence', -3.7, 0, Q]); at('A', 'B', 0.85, ['lantern', 3.3, 0, 0, 1.1, 0], ['lantern', -3.3, 0, 0, 1.1, 0]); at('B', 'C', 0.5, ['fence', 3.7, 0, Q], ['barrel', -3.4, 0, 0, 1, 1], ['crate', -3.5, 1.6, 0.2]);
    at('C', 'D', 0.5, ['glass_orbs', 3.7, 0, -Q, 0.9, 0], ['fence', -3.7, 0, Q, 1, 1]); at('D', 'X', 0.35, ['fence', 3.7, 0, Q], ['lantern', -3.3, 0, 0, 1.1, 0]); at('D', 'X', 0.75, ['tree_dead', 3.9, 0, 0.3, 1.1, 1], ['stump', -3.5, 0]); at('B', 'K', 0.5, ['fence', 3, 0, Q], ['sacks', -2.9, 0, 0.4]);
  },
  rims: [[SOLID.cliff, ['rock', 'charred_tree', 'bush'], 0.4], [SOLID.ruin, ['fence', 'crate', 'barrel'], 0.2]], crumbs: ['rock', 'bush'],
};

/** Auf dem alten Bauernhof. Acker, Obstgarten, Scheune, Rüben, und am Ende nur noch der Schornstein, aus dem Rauch steigt. */
export const SIBLINGS: Look = {
  base: SOLID.cliff, floor: G.dirt, swept: true, route: 'straight', way: { half: 3.6, ground: G.dirt, rough: 0.8, trail: G.path },
  land(c, _p, at) { lake(c, at(20, 64), 20, SOLID.forest, 3); lake(c, at(104, 108), 26, SOLID.forest, 4); lake(c, at(60, 50), 9, SOLID.ruin, 1); lake(c, at(150, 20), 14, SOLID.forest, 3); },
  shape: { _: court(1.05, 0.86, 0.1), S: blob(1.2), X: court(1, 1, 0.3, 0.5) },
  rooms: {
    S: ort('Der Feldweg', {
      floor: [[G.moss, -4, 4, 5, 4, 1.4, 0, 'rund'], [G.moss, 4, -5, 5, 3, 1.4, 0, 'rund'], [G.path, 4, 4, 5, 1.8, 0.6, -Q / 2]],
      tall: [['tree_dead', 3, -7.4, 0.3, 1.4, 0]],
      set: [['fence', -2, -8.4, 0.1, 1, 0], ['fence', 7.4, -5, -0.6, 1, 0], ['fence', -7.8, 3.4, 0.9, 1, 1], ['fence', -5.2, 6.4, 0.8, 1, 0], ['cart', -8.6, -3, 1.4, 1, 0], ['sacks', -5.6, -4.8, 0.3], ['lantern', 7.8, -0.8, 0, 1.1, 0], ['bush', 0, -6.8], ['stump', 0.6, 7.6]],
    }),
    // Die Furchen laufen noch gerade. In der Mitte steht, was einmal eine Vogelscheuche war
    A: ort('Das Stoppelfeld', {
      riss: [[SOLID.water, 5.9, -5.9, 5.2, 1.2, 0.35, 0.78, 'rund'], [SOLID.water, -5.9, 5.9, 5.2, 1.2, 0.35, 0.78, 'rund']],
      mark: [5, -5],
      floor: [...furchen(5, 5.6, -5.6, 2.6, 12, -Q / 2), ...furchen(5, -5.6, 5.6, 2.6, 12, -Q / 2)],
      tall: [['tree_dead', 10.4, -5, 0.4, 1.3, 1], ['haystack', 1.4, -10.4, 0, 1, 0]],
      set: [['haystack', -8.8, 2.4, 0.4, 0.95, 1], ['haystack', 9, 2.4, 0.4, 0.9, 1], ...reihe('wheat', 5, -1.6, -8.6, 6.4, -0.6, -Q / 2, 1), ...reihe('wheat', 5, -6.6, -1.4, 1.4, 6.6, -Q / 2, 1), ...reihe('wheat', 4, -8.8, 0.4, -2.6, 6.6, -Q / 2, 1), ['stump', -3, 9.2, 0.2, 1.2], ['cart', -6.4, 6.6, 2.2, 1.1, 1], ['fence', 11.4, 0.4, -Q / 2, 1, 0], ['fence', 0, -11.8, Q / 2 - 0.7, 1, 1], ['fence', -11.6, 0.6, Q / 2 - 1.6, 1, 0], ['banner_torn', 7.8, -1.6, -0.4, 0.9], ['bush', -9.6, 5.6]],
    }),
    // Kein Apfel mehr, nur die Reihen sind geblieben
    B: ort('Der verkohlte Obstgarten', {
      riss: [[SOLID.water, 5.4, -1, 3.9, 2.5, 0.35, 0, 'rund']],
      floor: [[G.moss, 4, -4, 8, 5, 1.4, 0, 'rund'], [G.moss, -8, 2, 5, 4, 1.4, 0, 'rund'], [G.ash, 6, 5, 4, 3, 1.2, 0, 'rund']],
      tall: [...([[-3.4, -8.6], [2.2, -9], [7.8, -8.4], [1, -4.9], [6.6, -4.4], [11.6, -3.6], [10.6, 1.6]] as const).map(([r, f], i): Piece => ['charred_tree', r, f, i * 1.3, 1.2 + (i % 3) * 0.12, i % 3])],
      set: [['stump', -8, 3, 0, 1.2], ['stump', -10.6, -0.6, 0, 1.1], ['stump', 5.4, 6.8, 0, 1.2], ['log', 8.6, 5.4, 0.7, 1, 1], ['crate', 4, -6.8, 0.3, 1, 2], ['crate', 9, -1, 0.5, 1, 1], ['cart', -6.8, 6.8, 2.3, 1, 0], ['fence', 11.6, 6, -1.2, 1, 0], ['beehive', -5, -6.8, 0.4, 1, 0], ['bush', -7, 5]],
    }),
    // Das Tor hängt schief, innen ist es dunkel. Außen herum bleibt Platz zum Rennen
    C: ort('Die Scheune', {
      riss: [[SOLID.ruin, 5.4, 5.6, 4.6, 1.4, 0.35, 0.3]],
      mark: [2.4, 2.4],
      floor: [[G.field, 1, 0, 6, 5, 0.8, 0, 'rund'], [G.moss, -7, 6, 5, 3.4, 1.2, 0, 'rund'], [G.wood, 10, -5, 3.4, 3, 0.2, -0.6]],
      tall: [['house_ruin', 10.4, -7, -0.7, 1.05, 0]],
      set: [['haystack', 12, 0.4, -0.4, 1, 2], ['haystack', 10.6, 6, 0.5, 0.95, 0], ['cart', 4.6, 11, 2, 1, 1], ['barrel', -4, 11, 0, 1, 3], ['fence', -11, 4.4, 1.1, 1, 0], ['fence', -9, 7.8, 0.8, 1, 0], ['sacks', 4.8, -1.4, 0.4], ['crate', 3.4, -4.2, 0.2, 1, 1], ['stump', -4.8, 1.6], ['lantern', 7.4, -9.6, 0, 1.1, 0]],
    }),
    // Zwischen den Rübenreihen graben sich die Nester in die Erde
    D: ort('Der Rübenacker', {
      riss: [[SOLID.water, -1, 7, 8, 1.1, 0.35, 0.1, 'rund']],
      mark: [0.6, 6.4],
      floor: [...furchen(6, 0, -6.4, 2.6, 3.6, 0), ...furchen(6, 1, 7.4, 2.6, 3.2, 0)],
      tall: [['tree_dead', -10.4, -4.6, 0.5, 1.4, 2], ['well', 9.8, -4.4, -0.7, 1, 1]],
      set: [['bush', -4.6, -6, 0, 0.8], ['bush', -2.6, -7, 0, 0.8], ['bush', -0.8, -5.8, 0, 0.8], ['bush', 1.2, -7.2, 0, 0.8], ['bush', 3, -6, 0, 0.8], ['bush', 5, -7, 0, 0.8], ['cart', -7.6, -7, 0.6, 1, 1], ['sacks', 7, -7.4, 0.4], ['fence', -9.4, 6.4, 0.7, 1, 0], ['fence', -4, 11.6, 0.1, 1, 0], ['fence', 5.6, 11.4, -0.1, 1, 1], ['barrel', 8.4, -2, 0, 1, 1]],
    }),
    // Vier Mauern ohne Dach, ein Herd, und der Schornstein raucht: So findet man nach Hause
    X: ort('Das Wohnhaus', {
      riss: [[SOLID.water, -6.4, 6, 4.2, 2.2, 0.35, 0, 'rund']],
      floor: [[G.wood, -1, -4.6, 7, 4.4, 0.1], [G.moss, 0, 6, 8, 4, 1.4, 0, 'rund'], [G.ember, -2, -6.4, 1.2, 0.8, 0.3]],
      tall: [['chimney', -2, -8.2, 0, 0.95, 0], ['bookshelf', 2.6, -8, 0, 1, 0]],
      set: [['long_table', 2.8, -4.6, 0.1, 0.9, 2], ['child_bed', -6.4, -6.2, 0.4, 1, 1020], ['urn', -4.4, -7.4, 0, 1.2], ['candles', 0.6, -7], ['pillar_broken', 6.4, -7, 0, 0.9, 1], ['pillar_broken', -8.6, -3, 0, 0.9, 2], ['well', -7.6, 3.4, 0.7, 1, 0], ['garden_bench', -3.4, 7.4, 2.8], ['fence', -7, 8.4, 0.7, 1, 0], ['fence', 1.4, 10.8, 0, 1, 0], ['beehive', 7.6, 5, -0.7, 1, 1], ['lantern', 7.4, -3.6, 0, 1.1, 0]],
      more(s) { F.wallRow(s, -8, 7, -9.6, 0.1, true); },
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    at('S', 'A', 0.5, ['fence', 3.9, 0, Q], ['fence', -3.9, 0, Q, 1, 1], ['bush', 3.7, 2.6]); at('A', 'B', 0.35, ['stump', 3.7, 0, 0, 1.1], ['fence', -3.9, 0, Q]); at('A', 'B', 0.75, ['charred_tree', 3.9, 0, 0, 1.2, 0], ['lantern', -3.5, 0, 0, 1.1, 0]); at('B', 'C', 0.5, ['fence', -3.9, 0, Q], ['haystack', 4.2, 0, 0.3, 0.8, 1]);
    at('C', 'D', 0.5, ['fence', 3.9, 0, Q], ['sacks', -3.5, 0, 0.3]); at('D', 'X', 0.35, ['fence', 3.9, 0, Q], ['fence', -3.9, 0, Q]); at('D', 'X', 0.8, ['lantern', 3.5, 0, 0, 1.1, 0], ['lantern', -3.5, 0, 0, 1.1, 0]);
  },
  rims: [[SOLID.cliff, ['bush', 'rock', 'charred_tree'], 0.35], [SOLID.forest, ['stump', 'bush', 'charred_tree'], 0.35]], crumbs: ['bush', 'rock', 'fern'],
};
