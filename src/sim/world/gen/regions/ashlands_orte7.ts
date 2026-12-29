/** Handgesetzte Orte der Aschelande, siebter Teil: Urtier, Kohlehalden, Steinbruch, Glasstraße. Aufbau: orte_kit.ts. */
import { G, SOLID, band, blob, bowl, court, lake, rails, square, thaw, type Look } from './ashlands_kit';
import { amWeg, ort, type Piece } from './orte_kit';

const Q = Math.PI / 2;

/** Im Gerippe des Urtiers. Der ganze Weg ist ein einziges Tier: Schwanz, Wirbel, Brustkorb, Hals, Schädel. Licht: Glut unter den Knochen und die Laternen der Knochensucher. */
export const BEAST: Look = {
  base: SOLID.cliff, floor: G.ash, swept: true, way: { half: 4, ground: G.ash, rough: 1.2, trail: G.dirt, track: 1.5 },
  land(c, _p, at) { lake(c, at(48, 14), 13, SOLID.lava, 2); lake(c, at(118, 74), 14, SOLID.lava, 2); lake(c, at(84, 74), 11, SOLID.void, 2); },
  shape: { _: blob(1.5), B: blob(1.6, 1.2, 0.95), D: blob(1.2, 1.05, 1) },
  rooms: {
    // Man hält es für Zaunpfähle. Dann sieht man, wie gerade sie stehen
    S: ort('Das Schwanzende', {
      floor: [[G.dirt, 1, 1, 7, 4, 1.4, 0, 'rund']],
      tall: [['giant_ribs', -8.8, -3.4, 0.9, 0.9, 2]],
      set: [['skull_pile', 6.6, -4.4, 0, 1.1], ['bones', -5, -5.6], ['bones', 3, -7], ['campfire', 5, -6.6, 0, 0.8, 1], ['banner_torn', 7.4, -1.6, -0.5, 1.2], ['weapon_rack', -8.4, 1.8, 1.2]],
    }),
    // Wirbel, groß wie Fässer. Dazwischen haben Leute geschlafen, die es nicht besser wussten
    A: ort('Die Schwanzwirbel', {
      floor: [[G.dirt, 0, 1, 8, 3, 1.2, 0.4, 'rund'], [G.stone, 4, -5, 4, 2.4, 1, 0, 'rund']],
      riss: [[SOLID.void, 7, 6.4, 3, 1.6, 0.35, 0, 'rund']],
      tall: [['giant_ribs', 2.6, -5, Q, 1.2, 2], ['giant_ribs', -5.4, 4.6, Q, 1, 2]],
      set: [['bones', -1.6, -5.4], ['skull_pile', 7.4, 1.6, 0, 1.1], ['weapon_rack', 0, 7.4, 3], ['bones', 4.4, 6.4, 1], ['log', -8.4, 1, 0.9, 0.8, 0], ['obsidian', 8.4, 3.4, 0, 1.2]],
    }),
    // Rippen wie die Pfeiler einer Kirche. Unter ihnen lagern Öl und Werkzeug der Knochensucher
    B: ort('Der Brustkorb', {
      floor: [[G.dirt, 0, 0, 12, 5, 1.2, 0.5, 'rund'], [G.wood, 9, -4.4, 3.4, 2.4, 0.2], [G.ember, -9.6, 4, 3, 2.2, 1, 0, 'rund']],
      tall: [['giant_ribs', 1.8, -6.6, Q, 2, 0], ['giant_ribs', -8.6, 3.4, Q, 1.5, 0], ['prop_beam', 9.4, -5.4, -0.3, 1.2, 0]],
      set: [['crate', 11, -3.4, 0.2, 1, 3], ['crate', 8, -3.6, 0.5, 1, 2], ['lantern', 7, -5, 0, 1.2, 0], ['barrel', 11.6, -1.6, 0, 1.1, 3], ['skull_pile', -3, 8.4, 0, 1.2], ['bones', 3.4, 8], ['cart', 10.8, 1.4, -0.7, 1, 1], ['weapon_rack', -12.4, -1, 1.2, 1.1, 2], ['bones', -10, -4, 1]],
    }),
    // Hier wird es eng. Rechts Wirbel, links Glut
    C: ort('Der Hals', {
      floor: [[G.stone, 0, 0, 5, 4, 1.2, 0, 'rund']],
      riss: [[SOLID.lava, -5.4, 3.6, 1.8, 2.4, 0.35, 0, 'rund']],
      tall: [['giant_ribs', 3.6, -4.2, 0.8, 1.2, 2]],
      set: [['bones', -2.4, -5.6], ['bones', 5.4, 0.6, 1], ['obsidian', 5.8, -2.6, 0, 1.4], ['rock', -1.4, 5.4, 0, 1.2], ['skull_pile', -3, 6.2]],
    }),
    // Zwei leere Augen, jedes groß genug für einen Menschen. Drum herum liegen die, die zu nah kamen
    D: ort('Der Schädel', {
      floor: [[G.dirt, 1, -3, 9, 5, 1.2, 0, 'rund'], [G.ember, 4, -4.6, 5, 3, 1, 0, 'rund']],
      riss: [[SOLID.cliff, -10, 4.6, 2.4, 1.8, 0.35, 0, 'rund'], [SOLID.void, 10.6, 8, 5, 3.2, 0.35, 0, 'rund']],
      tall: [['giant_skull', 5.4, -5.2, -0.2, 1.2, 0], ['giant_ribs', 12, -1, -0.9, 1.3, 2]],
      set: [['skull_pile', -1.6, -6.4, 0, 1.3], ['skull_pile', -11.4, -1, 0, 1.2], ['bones', 7, 2.4], ['bones', -6, 6.6, 1], ['bones', 1, 8.4, 2], ['cart', -10, -4.4, 0.6, 1.1, 1], ['banner_torn', -8, 7.8, 0.6, 1.2], ['obsidian', 11.6, 3.4, 0, 1.4], ['rock_large', -3, 11, 0.4, 0.9]],
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    // Das Rückgrat läuft am Weg mit
    for (const [a, b] of [['S', 'A'], ['A', 'B'], ['B', 'C'], ['C', 'D']] as const) { at(a, b, 0.25, ['giant_ribs', 5, 0, 0, 0.8, 2], ['bones', -3.6, 0]); at(a, b, 0.7, ['skull_pile', -4, 0, 0, 1.1], ['bones', 3.8, 0, 1]); }
    at('A', 'B', 0.5, ['lantern', -3.9, 0, 0, 1.2, 0]); at('C', 'D', 0.5, ['obsidian', -4.2, 0, 0, 1.3]);
  },
  rims: [[SOLID.cliff, ['rock', 'rock_large', 'bones'], 0.35], [SOLID.lava, ['obsidian'], 0.3], [SOLID.void, ['rock'], 0.15]], crumbs: ['bones', 'bones', 'rock'],
};

/** Auf den Kohlehalden. Alles ist schwarz, nur was brennt, hat Farbe. Man folgt dem Weg der Kohle: Halde, Waage, Karren, Meiler, Turm. Licht: Glut in den Haufen, Laternen am Gleis. */
export const COAL: Look = {
  base: SOLID.cliff, floor: G.dirt, swept: true, way: { half: 4, ground: G.dirt, rough: 0.8, trail: G.stone, track: 1.4 },
  land(c, _p, at) { lake(c, at(68, 72), 14, SOLID.void, 2); lake(c, at(34, 28), 20, SOLID.ruin, 3); lake(c, at(132, 112), 12, SOLID.lava, 2); },
  shape: { _: blob(1.4), B: court(1, 1, 0.3, 0.6), E: court(1, 1, 0.3, 0.4) },
  rooms: {
    // Wer hier durchging, kam schwarz wieder heraus
    S: ort('Das Haldentor', {
      floor: [[G.ash, -1, 0, 8, 6, 1.4, 0, 'rund'], [G.stone, -2, 4, 2, 5, 0.4, 0.3]],
      tall: [['coal_heap', -9.4, -3.6, 0.6, 1.2, 0], ['prop_beam', 2, -6.4, 0, 1.4, 0]],
      set: [['banner', 4.6, -7.4, -0.2, 1.3], ['ore_cart', 7.8, -3.4, -0.7, 1, 0], ['crate', 8.4, 0.4, 0.3, 1, 3], ['barrel', 8, 2, 0, 1.1, 3], ['weapon_rack', -7.6, 1.8, 1.2, 1.1, 2], ['lantern', -5.6, -5.6, 0, 1.2, 0], ['fence', 6.4, 5.6, -0.8, 1, 0]],
    }),
    // Drei Halden übereinander, und jede wartet nur darauf, dass jemand hustet
    A: ort('Rutschende Halde', {
      mark: [5, 0.6],
      floor: [[G.ash, -3, -2, 8, 5, 1.2, 0, 'rund'], [G.ember, -6, -1.6, 3, 2, 1, 0, 'rund']],
      riss: [[SOLID.void, -6.4, 5.4, 3.4, 2.2, 0.35, 0, 'rund']],
      tall: [['coal_heap', -3, -6.6, 0.1, 1.2, 0], ['coal_heap', -8, -3.8, 0.6, 1.4, 0], ['coal_heap', -10.4, 1, 1, 1, 1]],
      set: [['prop_beam', 8.8, -3.4, -0.6, 1.2, 1], ['ore_cart', 8.4, 3.8, -0.4, 1, 1], ['rock', -4.4, -3], ['rock', -1.4, -3.8, 0, 1.2], ['lantern', 7.6, 5.4, 0, 1.2, 0], ['weapon_rack', 9, 0, -1.3, 1, 2]],
    }),
    // Karhaz ließ jeden Korb zweimal wiegen: einmal für sich, einmal für die Strafe
    B: ort('Die Kohlenwaage', {
      floor: [[G.stone, 1, -4, 6, 3, 0.2], [G.wood, 1, -4.4, 3, 1.8, 0.1], [G.ash, -4, 5, 5, 2.4, 1, 0, 'rund']],
      riss: [[SOLID.lava, -4.4, 6.4, 3.8, 1.5, 0.35, 0, 'rund']],
      tall: [['crane', 1.6, -5.6, 0.2, 1.3, 1], ['house_ruin', 7.6, -5.8, -0.4, 0.75, 1]],
      set: [['table', 4.8, -4, -0.3, 1, 0], ['crate', -8.4, -1.4, 0.3, 1.1, 2], ['crate', -8.6, 0.4, 0.1, 1.1, 3], ['barrel', 8.6, -0.8, 0, 1.1, 3], ['ore_cart', 4.6, 7.4, 1.8, 1, 0], ['lantern', 6.4, -3, 0, 1.2, 0]],
    }),
    // Die Karren fuhren immer im Kreis um die große Halde. Außen bleibt die Bahn frei für den Dieb
    C: ort('Karrenplatz', {
      core: 3, mark: [0.6, 5.6],
      floor: [[G.stone, 0, 0, 9.4, 8.6, 0.5, 0, 'rund'], [G.ash, 0, 0, 6, 5.4, 1, 0, 'rund'], [G.ember, 0, 0, 3.4, 3, 0.6, 0, 'rund']],
      tall: [['coal_heap', 0, -0.4, 0, 1.5, 1]],
      set: [['ore_cart', -10.8, 1.4, 0.3, 1, 0], ['ore_cart', -10.4, 4, 0.5, 1, 2], ['ore_cart', 11, 1.8, -0.2, 1, 1], ['barrel', 10.6, 4.4, 0, 1.1, 3], ['weapon_rack', 2.6, -11, 0, 1.1, 2], ['crate', -2, -11, 0.2, 1.1, 3], ['lantern', 0.4, -10.4, 0, 1.2, 0]],
    }),
    // Zugedeckt schläft das Feuer drei Wochen. Dieses hier ist seit hundert Jahren wach
    D: ort('Schwelende Meiler', {
      floor: [[G.ash, 2, -2, 7, 5, 1.2, 0, 'rund'], [G.ember, 3, -4, 3.4, 2, 0.8, 0, 'rund'], [G.dirt, -3, 4, 4, 3, 1, 0, 'rund']],
      riss: [[SOLID.void, 7, 5, 3, 2, 0.35, 0, 'rund']],
      tall: [['charcoal_kiln', 5, -4.8, -0.2, 1.15, 1020], ['charcoal_kiln', 8.6, 0, -0.8, 1, 1021]],
      set: [['firewood', 1.6, -5.8, 0.2, 1, 1020], ['woodpile', -5.6, -4, 0.6, 1], ['stump', -4, 6.4, 0, 1.2], ['log', -6.6, 4.4, 0.6, 0.9, 1], ['weapon_rack', 0.4, 7.4, 3, 1, 2], ['lava_vent', 5.8, 1.6, 0, 0.8, 0]],
    }),
    // Der Turm, an dem jede Kohle endet. Er steht schief, und jeder weiß es
    E: ort('Der Kohleturm', {
      mark: [-6, 1.4],
      floor: [[G.stone, 0, -1, 10, 7, 0.4], [G.ember, 1, -4, 5, 2.6, 0.8, 0, 'rund'], [G.wood, 9, 0, 3, 4, 0.1]],
      riss: [[SOLID.lava, -8.6, 7.4, 4, 2, 0.35, 0, 'rund']],
      tall: [['coal_tower', 0.2, -7.2, 0.12, 1.4], ['crane', 6.2, -6.4, -0.4, 1.3, 1], ['coal_heap', -5, -6.4, 0.3, 1.4, 0], ['coal_heap', 10.4, -4.4, -0.6, 1.3, 1]],
      set: [['ore_cart', 9.6, 0.4, -0.6, 1, 2], ['ore_cart', 9.4, 3, -0.3, 1, 0], ['bellows', 3.2, -3.8, -0.3, 1.4, 1020], ['crate', -10.4, -2, 0.4, 1.1, 3], ['lantern', -9.4, -4, 0, 1.2, 0], ['barrel', 6.6, 8.4, 0, 1.1, 3], ['weapon_rack', 9, 6, -1.6, 1.1, 2]],
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    at('S', 'A', 0.5, ['coal_heap', 5.2, 0, 0, 0.9, 0], ['lantern', -4, 0, 0, 1.2, 0]); at('A', 'B', 0.5, ['ore_cart', 4.4, 0, 0.1, 1, 1], ['rock', -4, 0.4]); at('B', 'C', 0.35, ['lantern', 4, 0, 0, 1.2, 0], ['barrel', -4, 0, 0, 1.1, 3]); at('B', 'C', 0.75, ['coal_heap', 5.2, 0, 0, 0.8, 0]);
    at('C', 'D', 0.5, ['lantern', 4, 0, 0, 1.2, 0], ['log', -4.2, 0, 0.1, 0.9, 1]); at('D', 'E', 0.4, ['firewood', 4.2, 0, Q, 1, 1020], ['stump', -4, 0, 0, 1.2]); at('D', 'E', 0.8, ['brazier', 4, 0, 0, 1.2], ['brazier', -4, 0, 0, 1.2]);
  },
  rims: [[SOLID.cliff, ['rock', 'rock_large', 'rock'], 0.35], [SOLID.ruin, ['crate', 'rubble'], 0.25], [SOLID.void, ['rock'], 0.2], [SOLID.lava, ['obsidian'], 0.3]], crumbs: ['rock', 'obsidian', 'rock'],
  finish(c, p) { const k = p.byKey; rails(c, p.links.filter((l) => l.a === k.B || l.a === k.C).flatMap((l) => l.pts), 0.25); thaw(c); },
};

/** Behauene Quader in zwei Lagen */
const quader = (r: number, f: number, rot = 0): Piece[] => [['blocks', r, f, rot, 1.4], ['blocks', r + 2.1, f + 0.2, rot + 0.1, 1.4], ['blocks', r + 1, f - 1.6, rot, 1.4]];
/** Im Steinbruch der warmen Steine. Helle Stufen hinunter in einen Bruch, in dem der Fels noch lebt; unten dampft alles. Licht: Glut in den Ritzen, von Stufe zu Stufe mehr. */
export const STONES: Look = {
  base: SOLID.cliff, floor: G.stone, swept: true, way: { half: 3.8, ground: G.dirt, rough: 0.6, trail: G.path, track: 1.5 },
  land(c, p, at) { band(c, p, SOLID.ruin, 4, 1); lake(c, at(112, 50), 21, SOLID.lava, 3); lake(c, at(26, 124), 16, SOLID.cliff, 3); lake(c, at(136, 22), 16, SOLID.cliff, 3); },
  shape: { _: court(1, 0.96, 0.4, 0.6), S: blob(1.2), C: bowl(SOLID.ruin, 2.4), E: court(1, 1, 0.24, 0.3) },
  rooms: {
    // Ein Schlitten wartet, wo sonst nie einer steht: Seine Kufen sind schon warm
    S: ort('Der Rand des Steinbruchs', {
      floor: [[G.dirt, 1, 1, 7, 5, 1.2, 0, 'rund'], [G.path, 2, 4, 2, 5, 0.6, -0.3]],
      tall: [['crane', -9.4, -4, 0.7, 1.2, 1], ['rock_large', 2, -8.6, 0.2, 1.3]],
      set: [['sled', 8, -3.4, -0.8, 1.1, 0], ['fur_rug', 6.4, -5.4, 0.3, 0.9, 1020], ...quader(-8.8, 1.8, 0.6), ['bridge_rail', -4.4, 6.6, 0.4], ['lantern', 5, -7, 0, 1.2, 0], ['crate', 8.6, 0.6, 0.2, 1, 3]],
    }),
    // Die Steine liegen zum Abkühlen aus. Seit hundert Jahren tun sie es nicht
    A: ort('Das glühende Lager', {
      mark: [2.4, -4.6],
      floor: [[G.ember, 2, -2, 8, 5, 1, 0, 'rund'], [G.dirt, -6, 1, 4, 5, 1, 0, 'rund']],
      riss: [[SOLID.lava, 7.6, 5, 3.2, 2, 0.35, 0, 'rund']],
      tall: [['rock_large', 8, -5.4, 0.4, 1.7], ['rock_large', 10.8, -0.6, 1, 1.2]],
      set: [['obsidian', 5.8, -3.6, 0.3, 1.6, 0], ['obsidian', -2.4, -6.4, 1, 1.6, 1], ['obsidian', 6.4, 1, 1.6, 1.4, 0], ['lava_vent', 3.4, 6.4, 0, 1, 0], ['lava_vent', -1.4, 5.4, 0, 0.9, 1], ['bath_tub', -9, -1.4, 0.8, 1.2, 1020], ['barrel', -9.2, 1.4, 0, 1.2, 0], ['barrel', -8, 2.4, 0, 1.2, 0]],
    }),
    // Halb Fels, halb König: Der Auftraggeber war vor der Statue fertig
    B: ort('Bank der Steinmetze', {
      floor: [[G.tile, -1, -4, 6, 2.6, 0.4], [G.wood, 5.4, 3.4, 3.4, 2.4, 0.1]],
      tall: [['statue', -1.8, -5.4, 0.05, 1.8, 2], ['prop_beam', -4.8, -5, 0.2, 1.4, 0]],
      set: [...quader(0.8, -5.4, 0), ['table', 6.4, 2.4, -1, 1, 0], ['weapon_rack', 7.4, -0.4, -1.3, 1.1, 1], ['statue_broken', 5.4, 5.6, 2.6, 1.2, 0], ['rubble', -7, 3.6, 0.4], ['lantern', 3.6, -4, 0, 1.2, 0]],
    }),
    // Der wärmste Platz im ganzen Land. Jemand hat Felle mitgebracht
    K: ort('Die warme Grotte', {
      floor: [[G.dirt, 0, 0, 6, 5, 0.8, 0, 'rund'], [G.ember, -3.4, -3.4, 2.6, 1.8, 0.8, 0, 'rund'], [G.shallow, 1.6, -3.6, 2.6, 1.6, 0.4, 0, 'rund']],
      tall: [['rock_large', -6.4, -2.2, 0.3, 1.3]],
      set: [['lava_vent', -3.6, -3, 0, 0.7, 0], ['fur_rug', -3, 1.6, 0.4, 1, 1020], ['fur_rug', -0.4, 4, 1.2, 0.9, 1021], ['log', -5, 3, 1, 0.8, 0], ['candles', 4.4, -3.6], ['urn', 5, -2.4, 0, 1.3], ['mushroom_glow', 0, -5.4, 0, 1.2]],
    }),
    // Der Korb hängt noch im Schacht, und unten liegt die zweite Kiste
    C: ort('Am alten Förderschacht', {
      mark: [5.8, -3.8],
      floor: [[G.wood, -4, -1.4, 5, 4.4, 0.1], [G.dirt, 3, 5, 6, 3, 1, 0, 'rund']],
      riss: [[SOLID.void, -5, -0.8, 2.8, 2.2, 0.1, 0, 'rund']],
      tall: [['crane', -7.4, -5, 0.7, 1.4, 1], ['gearwork', -10.4, -0.4, 1.4, 1.2, 1020]],
      set: [['bridge_rail', -5, 2.8, 0, 1.1], ['chain_link', -1.4, -5.4, 0.3, 1, 1021], ...quader(-6.4, 7.2, 0.3), ['lantern', -2.6, -7, 0, 1.2, 0], ['ore_cart', 9.6, -0.6, -0.4, 1, 1], ['rubble', 8.6, -6, 0.3]],
    }),
    // Rampe, Gleis, volle Loren: Hier ging früher jede Stunde ein Zug ab
    E: ort('Der Verladeplatz', {
      mark: [0.4, 5],
      floor: [[G.wood, 1, -5.4, 9, 2.2, 0.1], [G.dirt, 0, 4, 8, 4, 1, 0, 'rund']],
      riss: [[SOLID.lava, 8.4, 7.4, 3.6, 2, 0.35, 0, 'rund']],
      tall: [['prop_beam', 6.4, -6.6, -0.2, 1.5, 0], ['crane', 1, -6.6, 0.1, 1.25, 1]],
      set: [...quader(-4.6, -4.6, 0), ['ore_cart', 4.2, -4.8, Q, 1, 0], ['crate', -9.6, 3.4, 0.3, 1.2, 3], ['crate', -9, 5.2, 0.1, 1.2, 2], ['barrel', 10.8, 2, 0, 1.1, 3], ['brazier', -2, -7.6, 0, 1.2], ['weapon_rack', -6.4, 8.4, 2.8, 1.1, 2]],
    }),
    // Hinter dem Schlagbaum beginnt die Straße nach Norden, und mit ihr der Schnee
    X: ort('Die Rampe zur Fahrstraße', {
      floor: [[G.path, 1, 0, 9, 3, 0.8, -0.2], [G.dirt, 4, -4, 5, 2.4, 1, 0, 'rund']],
      riss: [[SOLID.void, 7.4, 7, 4.4, 2.2, 0.35, 0, 'rund']],
      tall: [['house_ruin', 0.4, -7.4, 0, 0.8, 1], ['statue', 8.4, -3.6, -0.6, 1.7, 0]],
      set: [['toll_bar', 6, 1.4, -0.4, 1.2, 0], ['sled', -4.8, -5.4, 0.4, 1.1, 0], ['fur_rug', 4.4, -5, 0.3, 0.9, 1020], ['campfire', 5.8, -3.8, 0, 0.9, 1], ['banner_torn', 10, 0.4, -0.8, 1.3], ...quader(-6, 7, 0.4), ['lantern', 3.4, -6, 0, 1.2, 0]],
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    at('S', 'A', 0.5, ['blocks', 4, 0, Q, 1.3], ['lantern', -3.8, 0, 0, 1.2, 0]); at('A', 'B', 0.5, ['lava_vent', 4.2, 0, 0, 0.8, 0], ['rock_large', -4.6, 0, 0.3, 0.8]); at('B', 'C', 0.4, ['blocks', 4, 0, Q, 1.3], ['blocks', 4, 2.2, Q, 1.3], ['lantern', -3.8, 0, 0, 1.2, 0]); at('B', 'C', 0.8, ['prop_beam', 4.4, 0, -Q, 1, 1]);
    at('C', 'E', 0.5, ['ore_cart', 4.2, 0, 0.1, 1, 0], ['lantern', -3.8, 0, 0, 1.2, 0]); at('E', 'X', 0.4, ['obsidian', 4.2, 0, 0, 1.4], ['blocks', -4, 0, Q, 1.3]); at('E', 'X', 0.8, ['obelisk', 4, 0, 0, 0.9, 0], ['lantern', -3.8, 0, 0, 1.2, 0]);
  },
  rims: [[SOLID.cliff, ['rock', 'rock_large'], 0.4], [SOLID.ruin, ['rock', 'rubble', 'rock'], 0.3], [SOLID.lava, ['obsidian'], 0.3]], crumbs: ['rock', 'rubble', 'rock'],
  finish(c, p) { const k = p.byKey; rails(c, p.links.filter((l) => l.a === k.C || l.b === k.E).flatMap((l) => l.pts), 0.3); thaw(c); },
};

/** Bei den vergessenen Glaswagen. Eine Lieferung blieb Stück für Stück liegen: in der Schlacke, mit gebrochener Achse, unter dem Hang, am Kran. Licht: Glasscheiben, in denen sich die Glut spiegelt. */
export const GLASSROAD: Look = {
  base: SOLID.cliff, floor: G.ash, swept: true, way: { half: 3.5, ground: G.dirt, rough: 0.8, trail: G.path, track: 1.5 },
  land(c, p, at) { band(c, p, SOLID.cliff, 4, 0.8); lake(c, at(70, 52), 22, SOLID.lava, 2); lake(c, at(120, 100), 13, SOLID.lava, 1.6); lake(c, at(48, 18), 14, SOLID.ruin, 1.6); },
  shape: { _: blob(1.5), A: court(1.02, 0.94, 0.16), C: blob(1.7), E: square(0.98, 0.94, 0.12), X: court(1, 1, 0.24) },
  rooms: {
    // Drei Tage stand der Fuhrmann hier und stritt um den Zoll. Drei Tage zu lang
    S: ort('Der Schlagbaum der Glasstraße', {
      floor: [[G.path, 0, 0, 3, 8, 0.6, -0.4], [G.dirt, 4, -3, 5, 4, 1.2, 0, 'rund']],
      tall: [['house_ruin', 8.8, -5, -0.6, 0.8, 0], ['toll_bar', -6.4, -4.4, 0.3, 1.3, 0]],
      set: [['table', 7.6, 0.6, -1, 1, 0], ['banner', 3.4, -7, -0.1, 1.3], ['lantern', 5.4, -5.2, 0, 1.2, 0], ['campfire', -8, 2, 0, 0.9, 1], ['log', -7.4, 4.2, 0.3, 0.8, 0], ['cart', 0, -8, 1.4, 1, 0], ['crate', 6.4, 4.6, 0.4, 1, 3]],
    }),
    // Auf den Tischen wurde Glas zu Scheiben gewalzt. Eine Kiste kippte in die Schlacke
    A: ort('Der Hof der Glasgießer', {
      mark: [6.4, 1.4],
      floor: [[G.tile, -2, -2, 8, 5.4, 0.2], [G.ember, 6.4, 1.6, 3.6, 3, 0.8, 0, 'rund']],
      riss: [[SOLID.lava, -7.4, 5.2, 2.6, 2, 0.35, 0, 'rund']],
      tall: [['glass_kiln', -4.6, -5.4, 0.2, 1.2, 0], ['greenhouse_wall', -10.4, 1.4, 1.2, 1.1, 0]],
      set: [['table', 9.4, -5, -0.6, 1.1, 0], ['glass_orbs', -9.6, -1.8, 0.9, 1, 1], ['bellows', -7.6, -3, 0.6, 1.3, 1020], ['bath_tub', 9.6, -2.6, -0.8, 1.1, 1020], ['barrel', 10, -0.6, 0, 1.1, 0], ['crate', 6.4, 7, 0.3, 1, 2]],
    }),
    // Die Achse brach. Der Fuhrmann lud ab, setzte sich und wartete auf Hilfe
    B: ort('Der erste liegen gebliebene Wagen', {
      floor: [[G.dirt, 1, -2, 7, 4.4, 1.2, 0, 'rund'], [G.path, 4, 2, 4, 1.4, 0.6, -0.4]],
      riss: [[SOLID.void, -6.4, 4, 2.6, 2.8, 0.35, 0, 'rund']],
      tall: [['cart', 4, -4.8, 0.9, 1.6, 1], ['greenhouse_wall', 7.6, -3.4, -0.7, 1, 1]],
      set: [['crate', 1.6, -5.6, 0.4, 1.1, 3], ['crate', 6, -6, 0.1, 1.1, 2], ['bones', 1, -3.8], ['tent', -5.6, -4, 0.5, 1, 2], ['campfire', -7.4, -0.8, 0, 0.8, 1], ['lantern', 2.4, -7, 0, 1.2, 0], ['log', 2.4, 6.4, 0.2, 0.9, 1]],
    }),
    // Oben bröckelt es. Der zweite Wagen liegt schon halb darunter
    C: ort('Die Kurve unter dem Steilhang', {
      mark: [4.6, 5],
      floor: [[G.dirt, 0, 0, 9, 4, 1.4, 0, 'rund'], [G.stone, 1, -5, 7, 2.4, 1, 0, 'rund']],
      riss: [[SOLID.lava, -4, 7.4, 4, 1.7, 0.35, 0, 'rund']],
      tall: [['rock_large', -4.2, -7, 0.2, 1.7], ['cart', 0.6, -5.4, 2.2, 1.2, 1], ['rock_large', 5.4, -6.4, 1.6, 1.7]],
      set: [['crate', 2.6, -4.4, 0.6, 1.1, 3], ['rock', -1.4, -4, 0, 1.4], ['rock', 7.4, -3.4, 0.4, 1.3], ['rubble', -7.4, -3.4, 0.4, 1.1], ['blind_mirror', 9.6, 5, -1, 1, 0], ['bones', 0.4, 4.6], ['charred_tree', -10.2, 1.6, 0.4, 1.5, 1]],
    }),
    // Kisten bis zum Kran, jede mit Stroh gefüllt. Die letzte schwebt seit hundert Jahren
    E: ort('Das Lager am Seilzug', {
      mark: [5.6, 2.8],
      floor: [[G.wood, 0, -2, 10, 6, 0.1], [G.field, 8, -4, 2.6, 2, 0.6, 0, 'rund']],
      riss: [[SOLID.ruin, 8.4, 7, 2.6, 1, 0.35, 0]],
      tall: [['crane', 2, -6, 0.2, 1.45, 1], ['greenhouse_wall', 6, -6.4, -0.2, 1.2, 0], ['prop_beam', -6.4, -6, 0.3, 1.4, 0]],
      set: [['crate', -4.4, -5, 0, 1.3, 0], ['crate', -2.8, -5.2, 0.1, 1.3, 0], ['crate', -3.6, -3.8, 0.1, 1.2, 0], ['haystack', 8.8, -3.8, -0.4, 0.9], ['haystack', 10, -1, -0.8, 0.7], ['crate', -9, 3.4, 0.3, 1.3, 0], ['crate', -9.2, 5, 0.1, 1.2, 0], ['lantern', 4, -4.6, 0, 1.2, 0], ['barrel', 10.4, 1.4, 0, 1.1, 0]],
    }),
    // Hier wartet der Rest der Lieferung: ein Bett, ein Regal, eine Schaukel. Alles für ein Zimmer
    X: ort('Die Verladerampe nach Osten', {
      floor: [[G.wood, -2, -5.4, 8, 2.4, 0.1], [G.path, 4, 1, 8, 2.4, 0.6, -0.2]],
      riss: [[SOLID.void, -8.4, 6.6, 4.4, 2.8, 0.35, 0, 'rund']],
      tall: [['gatehouse', 9.4, -5, -0.7, 0.75, 0], ['swing', -8.4, -4.8, 0.5, 1.2, 0], ['bookshelf', -1.8, -7, 0.1, 1.1, 0]],
      set: [['child_bed', -4.4, -5.8, 0.2, 1.2, 1020], ['crate', 0.4, -5.8, 0.1, 1.2, 0], ['cart', 8.4, 3.4, -1.2, 1.2, 0], ['fur_rug', -5, -2.8, 0.3, 0.9, 1020], ['lantern', -2.4, -4.6, 0, 1.2, 0], ['lantern', 6.4, -3, 0, 1.2, 0], ['crate', 7, 7.4, 0.4, 1.2, 0], ['urn', -10, 0.4, 0, 1.3]],
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    at('S', 'A', 0.5, ['crate', 3.7, 0, 0.3, 1.1, 0], ['lantern', -3.6, 0, 0, 1.2, 0]); at('A', 'B', 0.5, ['obsidian', 4, 0, 0, 1.3], ['crate', -3.8, 0, 0.6, 1, 3]); at('B', 'C', 0.4, ['blind_mirror', 3.9, 0, -Q, 1, 0], ['rock', -3.8, 0]); at('B', 'C', 0.8, ['rock_large', 4.6, 0, 0.3, 1], ['rubble', -3.8, 0, 0.3]);
    at('C', 'E', 0.5, ['haystack', 4, 0, 0, 0.7], ['lantern', -3.6, 0, 0, 1.2, 0]); at('E', 'X', 0.35, ['crate', 3.7, 0, 0.1, 1.2, 0], ['crate', 3.8, 1.6, 0.3, 1.1, 0]); at('E', 'X', 0.75, ['lantern', 3.6, 0, 0, 1.2, 0], ['greenhouse_wall', -4.4, 0, Q, 0.9, 1]);
  },
  rims: [[SOLID.cliff, ['rock', 'rock_large', 'charred_tree'], 0.3], [SOLID.ruin, ['rubble', 'pillar_broken'], 0.3], [SOLID.lava, ['obsidian'], 0.3]], finish: thaw,
};

