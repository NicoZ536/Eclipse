/** Aschelande, Abschnitte des Türen-Kapitels: vor der Kettenschmiede, Köhlerhang, Erzhafen, Garten der Köhlerkinder. Vor den Türen bleibt die hintere Wand frei. */
import * as S from '../scenes';
import { A, G, SOLID, arch, band, blob, bowl, court, fwd, hero, lake, line, posts, room, row, scenes, set, square, type Look } from './ashlands_kit';

const links = set([G.stone, 3.2], ['chain_link', -1.8, -1.6, 0.4], ['chain_link', 1.2, -2, -0.6], ['anvil', 3.2, -0.6, -0.4], ['crate', -3.4, -0.2, 0.5]);
const forge = set([G.tile, 3.2], ['cold_forge', 0, -1.6, 0, 1], ['anvil', -2.6, -0.2, 0.4], ['barrel', 2.6, -0.8], ['weapon_rack', 3.6, -2, -0.4]);
const heap = (v: number) => set([G.ash, 3.2], ['coal_heap', 0, -1.5, 0, 1, v], ['firewood', 2.8, -0.8, 0.3], ['firewood', -2.8, -1, -0.3]);
const huts = set([G.dirt, 3.4], ['tent', -1.8, -1.8, 0.2, 0.95], ['firewood', 1.6, -1.8, 0.2], ['table', 3.4, -0.8, -0.4, 0.9], ['barrel', -3.8, -0.2]);
const nets = set([G.wood, 3.2], ['crate', -1.6, -1.8, 0.2], ['crate', 0, -2.2, 0.5], ['mooring', 2.2, -1], ['barrel', 3.4, -1.6], ['chain_link', -3.6, -0.4, 0.4, 0.8]);
const play = set([G.grass, 3], ['swing', 0, -1.8, 0], ['log', -2.8, -0.4, 0.8, 0.8, 0], ['urn', 2.4, -0.8, 0, 0.8]);
const burrow = set([G.dirt, 3], ['roots', -1.4, -1.6, 0.4, 1.2], ['roots', 1.6, -1.8, 1.4, 1], ['bones', 0.4, 0.2], ['rock', 3, -0.6]);

export const DOOR_LOOKS: Record<string, Look> = {
  // Werkshöfe hinter hohen Mauern, quer hindurch läuft das Gleis zur Schmiede
  doors_chainforge: {
    base: SOLID.wall, floor: G.stone, swept: true, route: 'straight', way: { half: 3.6, ground: G.stone, rough: 0.2, trail: G.tile },
    land(c, _p, at) { lake(c, at(24, 118), 20, SOLID.lava, 2.4); lake(c, at(112, 34), 22, SOLID.cliff, 3); lake(c, at(30, 146), 14, SOLID.cliff, 2); },
    shape: { _: square(1, 0.92, 0.2), S: blob(1.2), B: court(1.05, 0.85), E: square(1, 1, 0.3), X: square(1.02, 0.92, 0.15) },
    rooms: {
      S: room('Vor dem Werktor', (x) => { arch(x, 9, 1.4); scenes(x, 2.4, links); line(x, 8, 1.2, ['rock', 'fence', null]); }),
      A: room('Der Gleishof', (x) => { scenes(x, 3, nets, forge); line(x, 12, 1.1, ['crate', 'pillar', null, 'barrel']); }),
      B: room('Die Kettenhalle', (x) => { const s = x.mid(fwd(x)); for (const k of [-1, 1]) row(s, 'chain_pillar', 4, k * 7.4, -7, k * 7.4, 7); scenes(x, 3, links); line(x, 10, 1, ['chain_link', null, 'torch']); }),
      C: room('Das glühende Lager', (x) => { x.mid().paint(5, G.ember, 1.2); scenes(x, 3, forge, links); line(x, 12, 1.1, ['barrel', null, 'chain_link', 'crate']); }),
      D: room('Der Ölkeller', (x) => { scenes(x, 2.6, set([G.dirt, 3], ['barrel', -1.6, -1.6], ['barrel', -0.6, -2], ['barrel', 0.6, -1.7], ['crate', 2.2, -1.2, 0.4])); line(x, 9, 1.1, ['barrel', 'crate', null]); }),
      E: room('Der Hammerhof', (x) => { x.mid().paint(9, G.tile, 0.3); hero(x, 'drop_hammer', 1.6, { scale: 1.3 }); scenes(x, 3.2, forge, links); line(x, 13, 1.1, ['pillar', 'torch', null, 'crate']); }),
      X: room('Vor der Schmiede', (x) => { scenes(x, 2.6, links); line(x, 8, 1.1, ['chain_pillar', 'barrel', null]); }),
    },
    wayside(s, _l, i, side, half) { s.put(i % 2 ? 'chain_pillar' : 'torch', side * (half - 0.2), 0, side * -1.57); },
    rims: [[SOLID.wall, ['crate', 'barrel'], 0.1], [SOLID.cliff, ['rock'], 0.3], [SOLID.ruin, ['rubble'], 0.25]], crumbs: ['rock'],
  },
  // Ein kahler Hang, darauf runde Meilerplätze mit aufgeworfenem Rand
  doors_kiln: {
    base: SOLID.cliff, floor: G.ash, route: 'organic', way: { half: 3.2, ground: G.dirt, rough: 1, trail: G.ash },
    land(c, _p, at) { lake(c, at(76, 110), 17, SOLID.forest, 3); lake(c, at(22, 40), 20, SOLID.forest, 3); lake(c, at(124, 116), 12, SOLID.void, 2); },
    shape: { _: bowl(SOLID.ruin, 2.4), S: blob(1.6), B: blob(1.4, 1.1, 0.9), D: blob(1.4, 0.95, 1.1), X: blob(0.8, 1.02, 0.94) },
    rooms: {
      S: room('Der Rußpfad', (x) => { scenes(x, 2.4, huts); line(x, 9, 1.2, ['charred_tree', 'stump', null]); }),
      A: room('Der erste Meiler', (x) => { x.mid().paint(4.4, G.ember, 1.2); scenes(x, 3, heap(0), huts); line(x, 12, 1, ['stump', 'firewood', null, 'rock']); }),
      B: room('Der Holzplatz', (x) => { scenes(x, 2.8, set([G.dirt, 3], ['log', -1.6, -1.8, 0.1, 1, 1], ['log', -1.4, -0.8, 0, 1, 1], ['woodpile', 2.2, -1.8, -0.1]), A.charredGrove); line(x, 9, 1.1, ['stump', 'log', null]); }),
      C: room('Der spuckende Meiler', (x) => { x.mid().paint(5, G.ember, 1.3); hero(x, 'chimney', 1.6, { variant: 0 }); scenes(x, 3, A.vents, heap(1)); line(x, 12, 1, ['rock', 'lava_vent', null]); }),
      D: room('Der verkohlte Hain', (x) => { scenes(x, 2.8, A.charredGrove, S.deadCamp); line(x, 10, 1.1, ['charred_tree', 'stump', null]); }),
      E: room('Der letzte Meiler', (x) => { x.mid().paint(4.6, G.ember, 1.2); scenes(x, 3, heap(2), huts); line(x, 12, 1, ['firewood', null, 'stump', 'barrel']); }),
      X: room('Vor der Köhlerhütte', (x) => { scenes(x, 2.6, huts); line(x, 8, 1.1, ['firewood', 'stump', null]); }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('charred_tree', side * (half + 1), 0); else if (i % 3 === 1) s.put('stump', side * (half + 0.3), 0); },
    rims: [[SOLID.cliff, ['rock', 'charred_tree'], 0.35], [SOLID.forest, ['charred_tree', 'stump', 'bush'], 0.5], [SOLID.ruin, ['rock', 'rubble'], 0.35]],
  },
  // Kai an einem See aus Lava: Bohlen, Kräne, Kettenhaufen, am Ende das Hafentor
  doors_links: {
    base: SOLID.cliff, floor: G.stone, route: 'straight', way: { half: 3.8, ground: G.wood, rough: 0, trail: G.tile },
    land(c, _p, at) { for (const [x, z, r] of [[108, 24, 24], [92, 30, 14], [30, 84, 26], [150, 96, 20]] as const) lake(c, at(x, z), r, SOLID.lava, 2); },
    shape: { _: court(1.05, 0.85, 0.15), S: blob(1.2), C: square(1, 0.9, 0.1), X: square(1, 1, 0.3) },
    rooms: {
      S: room('Die Hafenmauer', (x) => { scenes(x, 2.4, nets); line(x, 8, 1.2, ['mooring', 'crate', null]); }),
      A: room('Der Verladekai', (x) => { hero(x, 'crane', 1.6); scenes(x, 3, nets, links); line(x, 11, 1.1, ['mooring', 'barrel', null, 'crate']); }),
      C: room('Unter der Glutrinne', (x) => { x.mid().paint(4, G.ember, 1.2); hero(x, 'chimney', 1.6, { variant: 1 }); scenes(x, 3, forge, links); line(x, 11, 1.1, ['chain_pillar', 'rock', null]); }),
      B: room('Der Kohlenspeicher', (x) => { scenes(x, 2.6, heap(1)); line(x, 9, 1.1, ['barrel', 'crate', null]); }),
      E: room('Am Hafengleis', (x) => { scenes(x, 3, links, nets); line(x, 11, 1.1, ['chain_link', null, 'crate', 'mooring']); }),
      X: room('Das Hafentor', (x) => { hero(x, 'tower_ruin', 2.6, { scale: 0.95 }); posts(x, 6, 4, (s) => s.put('brazier', 0, 0)); line(x, 8, 1.1, ['mooring', 'crate', null]); }),
    },
    wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put('mooring', side * (half - 0.1), 0); else if (side > 0) s.put('torch', half - 0.2, 0); },
    rims: [[SOLID.cliff, ['rock', 'rock_large'], 0.3], [SOLID.ruin, ['rubble'], 0.3]], crumbs: ['rock'],
  },
  // Wo noch Gras wächst: kleine Hügel mit Zäunen, Schaukeln und vielen Löchern im Boden
  doors_toys: {
    base: SOLID.ruin, floor: G.dirt, route: 'organic', way: { half: 2.9, ground: G.path, rough: 1, trail: G.dirt },
    land(c, p, at) { band(c, p, SOLID.forest, 5, 2); lake(c, at(76, 64), 18, SOLID.cliff, 3); lake(c, at(112, 78), 12, SOLID.lava, 2); lake(c, at(14, 18), 14, SOLID.cliff, 3); },
    shape: { _: blob(1.5), C: blob(1.2, 1, 1.05), E: blob(1.1, 1.05, 1) },
    rooms: {
      S: room('Das Gartentor', (x) => { arch(x, 9, 1.2); scenes(x, 2.4, play); line(x, 9, 1.2, ['fence', 'bush', null]); }),
      A: room('Die Bärenmulde', (x) => { x.mid().paint(5, G.grass, 1.4); scenes(x, 3, burrow, play); line(x, 10, 1.1, ['bones', 'rock', null]); }),
      B: room('Der Ascheacker', (x) => { row(x.mid(), 'fence', 3, -6, -6, 4, -7.4, 0.1); scenes(x, 2.6, burrow); line(x, 9, 1.1, ['charred_tree', 'fence', null]); }),
      C: room('Der Dachsbau', (x) => { x.mid().paint(6, G.grass, 1.4); scenes(x, 3, burrow, burrow, play); line(x, 12, 1.1, ['roots', 'rock', null]); }),
      K: room('Das Baumhaus', (x) => { hero(x, 'charred_tree', 1, { scale: 1.8 }); scenes(x, 2.2, set([G.grass, 2.4], ['crate', -1, -1.2, 0.3], ['lantern', 1.2, -0.8])); line(x, 7, 1, ['fence', 'bush', null]); }),
      D: room('Der Entenpfuhl', (x) => { x.mid().paint(3.6, G.shallow, 0.8); scenes(x, 2.6, set([G.grass, 2.8], ['reeds', -1.4, -1.6], ['reeds', 1.2, -1.9, 1], ['log', 2.8, -0.4, 1, 0.8, 0])); line(x, 9, 1.1, ['reeds', 'rock', null]); }),
      E: room('Der Koboldhügel', (x) => { x.mid().paint(7, G.grass, 1.4); hero(x, 'giant_skull', 2, { scale: 0.8 }); scenes(x, 3, play, A.vents); line(x, 12, 1.1, ['rock', 'fence', null, 'lava_vent']); }),
    },
    wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put('fence', side * (half + 0.3), 0, 1.57); else if (i % 5 === 1) s.put('bush', side * (half + 0.8), 0); },
    rims: [[SOLID.forest, ['bush', 'charred_tree', 'fern'], 0.5], [SOLID.cliff, ['rock'], 0.35], [SOLID.ruin, ['rubble', 'rock'], 0.3]], crumbs: ['rock'],
  },
};
