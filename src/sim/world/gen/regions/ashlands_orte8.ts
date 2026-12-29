/** Handgesetzte Orte der Aschelande, achter Teil: die Aufträge der vereisten Türen. Vor der Tür selbst bleibt die hintere Wand frei. Aufbau: orte_kit.ts. */
import { G, SOLID, arch, band, blob, bowl, court, lake, rails, square, thaw, type Look } from './ashlands_kit';
import { amWeg, bogen, ort, type Piece } from './orte_kit';

const Q = Math.PI / 2;

/** Vor der Kettenschmiede. Werkshöfe hinter hohen Mauern, jeder lauter als der vorige; am Ende die Tür, hinter der die Schmiede eingeschlossen sind. Licht: Fackeln am Gleis, Glut in den Höfen. */
export const CHAINFORGE: Look = {
  base: SOLID.wall, floor: G.stone, swept: true, route: 'straight', way: { half: 3.6, ground: G.stone, rough: 0.2, trail: G.tile, track: 1.4 },
  land(c, _p, at) { lake(c, at(24, 118), 20, SOLID.lava, 2.4); lake(c, at(112, 34), 22, SOLID.cliff, 3); lake(c, at(30, 146), 14, SOLID.cliff, 2); },
  shape: { _: square(1, 0.92, 0.2), S: blob(1.2), B: court(1.05, 0.9), E: square(1, 1, 0.3), X: square(1.02, 0.92, 0.15) },
  rooms: {
    // Am Tor hängt noch der Dienstplan. Unter Feierabend steht nichts
    S: ort('Vor dem Werktor', {
      floor: [[G.dirt, -1, 1, 7, 5, 1.2, 0, 'rund'], [G.tile, 4, 2, 5, 1.6, 0.1, -0.5]],
      tall: [['chimney', -9.4, -4.4, 0.6, 0.95, 0], ['chain_link', 9.4, -3.6, -0.7, 1.4, 1020]],
      set: [['easel', -1.4, -7.4, 0.1, 1.3], ['barrel', 6.8, -5, 0, 1.1, 0], ['lantern', 0.8, -7.6, 0, 1.2, 0], ['crate', -8.6, 2, 0.4, 1, 3], ['anvil', -7, 4.6, 0.8, 1.3], ['fence', -2, 7.8, 0.1, 1, 0]],
      more(_s, x) { arch(x, 8.4, 1.5); },
    }),
    // Volle Loren, leeres Führerhaus. Das Gleis führt schnurgerade durch das Tor zur Schmiede
    A: ort('Der Gleishof', {
      mark: [-5.6, 3.6],
      floor: [[G.dirt, 1, -1, 9, 4, 0.6], [G.wood, 5, -5, 5, 2, 0.1]],
      riss: [[SOLID.lava, 7.4, 6, 3, 1.8, 0.35, 0, 'rund']],
      tall: [['crane', 4.4, -6, -0.2, 1.35, 1], ['house_ruin', 9.6, -4.6, -0.7, 0.75, 1]],
      set: [['chain_link', 1, -6.4, 0.2, 1.2, 1021], ['ore_cart', 10.4, 0.4, -0.4, 1, 0], ['crate', 6.8, -4.4, 0.2, 1.1, 2], ['crate', -9.6, 0, 0.3, 1.1, 3], ['barrel', -9.4, 5.6, 0, 1.1, 0], ['torch', 2.4, -4.4]],
    }),
    // Die Glieder hängen von der Decke, die es nicht mehr gibt. Jedes wiegt so viel wie ein Ochse
    B: ort('Die Kettenhalle', {
      floor: [[G.tile, 0, 0, 7, 8, 0.1], [G.wood, 7, 0, 2.6, 7, 0.1]],
      riss: [[SOLID.void, 5, 6, 3.4, 1.6, 0.35, 0, 'rund']],
      tall: [['chain_pillar', 4, -5.4, -0.3, 1.5], ['chain_link', 6.8, -3.6, -0.6, 1.6, 1020], ['chain_pillar', 9, -0.4, -1, 1.5], ['chain_link', -5.4, -6, 0.5, 1.6, 1020]],
      set: [['chain_link', 8, 3.4, -0.9, 1.2, 1021], ['chain_link', -6.4, 4.4, 0.8, 1.2, 1021], ['torch', 5.6, -5], ['anvil', -2.6, 6.6, 2.8, 1.3], ['crate', -8, 6, 0.3, 1, 3]],
    }),
    // Vier Sonnenglieder, noch rot. Man hat sie einfach liegen lassen, als die Türen zufielen
    C: ort('Das glühende Lager', {
      mark: [-3.4, -4.6],
      floor: [[G.ember, 0, 0, 8, 5.4, 1.2, 0, 'rund'], [G.tile, -3.4, -5, 4, 2.4, 0.1]],
      riss: [[SOLID.lava, -8.6, 4.6, 2.2, 2.6, 0.35, 0, 'rund']],
      tall: [['sun_link', 3.4, -6, -0.1, 1.25, 0], ['sun_link', 8, -5, -0.4, 1.25, 0], ['cold_forge', -9.4, -4.4, 0.8, 1.2, 1020]],
      set: [['bath_tub', -7.6, 0, 0.9, 1.2, 1020], ['barrel', 5.6, -3.4, 0, 1.2, 0], ['barrel', -9.4, 1, 0, 1.2, 0], ['weapon_rack', 0.4, -8.4, 0, 1.1, 1], ['crate', 10, 3, 0.2, 1, 3]],
    }),
    // Schwarz und glatt. Wer hier eine Fackel trägt, trägt sie nicht lange
    D: ort('Der Ölkeller', {
      floor: [[G.ash, -1, 3, 5, 3.2, 0.6, 0, 'rund'], [G.dirt, -3, -4, 5, 2.4, 0.4]],
      tall: [['cask', -5, -4.6, 0.6, 1.1, 0], ['cask', -7.6, -0.6, 1.1, 1.1, 0], ['pipes', 5.4, -4.4, -0.5, 1.4, 1020]],
      set: [['barrel', -2.4, -6.4, 0, 1.2, 0], ['barrel', -6.4, 3.4, 0, 1.2, 0], ['barrel', -5, 4.6, 0, 1.2, 0], ['barrel', -6.6, 5, 0, 1.2, 0], ['lantern', 7.4, -1.8, 0, 1.2, 0], ['crate', 2.4, 6.6, 0.3, 1, 3]],
    }),
    // Drei Fallhämmer in einer Reihe. Sie warten nur darauf, dass jemand das letzte Schloss öffnet
    E: ort('Der Hammerhof', {
      mark: [0.6, 5.4],
      floor: [[G.tile, 0, 0, 10, 8, 0.1], [G.ember, 0, -3.6, 8, 1.2, 0.6]],
      riss: [[SOLID.lava, -8, 7.6, 3, 1.4, 0.35, 0, 'rund'], [SOLID.lava, 8.6, 7.6, 3, 1.4, 0.35, 0, 'rund']],
      tall: [['drop_hammer', -2.2, -6.6, 0, 1.2, 1020], ['drop_hammer', 3, -6.8, 0, 1.2, 1020], ['gearwork', -11.4, 1, 1.3, 1.2, 1020]],
      set: [['barrel', 10.6, 2, 0, 1.2, 3], ['barrel', -10.4, 4, 0, 1.2, 3], ['brazier', -9.8, -2, 0, 1.2], ['brazier', 10.6, -0.4, 0, 1.2], ['weapon_rack', 4.4, 9, 2.9, 1.1, 1], ['anvil', 1.6, -4.4, 0, 1.2]],
    }),
    // Auf dem Tisch steht das Essen für die Schicht. Seit hundert Jahren kommt niemand heraus
    X: ort('Vor der Schmiede', {
      floor: [[G.tile, 0, -2, 7, 6, 0.1], [G.dirt, 6, 4, 5, 3, 0.8, 0, 'rund']],
      riss: [[SOLID.lava, 8.4, 6.6, 3, 1.6, 0.35, 0, 'rund']],
      tall: [['chain_pillar', -8.6, -4.4, 0.6, 1.4], ['chain_pillar', 8.6, -4.4, -0.6, 1.4], ['chimney', 11, -1, -0.8, 0.9, 1]],
      set: [['long_table', 8.6, 1.6, -1.1, 1], ['garden_bench', 6.6, 2.4, -1.1, 0.9], ['chain_link', -10, -0.6, 1.1, 1.2, 1021], ['brazier', -7, -3, 0, 1.2], ['brazier', 7, -3, 0, 1.2], ['anvil', -5.4, 7, 2.4, 1.3], ['barrel', 3, 8.4, 0, 1.1, 0]],
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    for (const [a, b] of [['S', 'A'], ['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'E'], ['E', 'X']] as const) { at(a, b, 0.3, ['torch', 3.4, 0], ['chain_pillar', -3.9, 0, 0, 1]); at(a, b, 0.75, ['torch', -3.4, 0], ['chain_pillar', 3.9, 0, 0, 1]); }
    at('A', 'B', 0.5, ['ore_cart', 4.2, 0, 0.1, 1, 1]); at('C', 'D', 0.5, ['barrel', 3.7, 0, 0, 1.2, 0], ['barrel', 3.7, 1.4, 0, 1.1, 0]); at('D', 'E', 0.5, ['chain_link', -4.2, 0, Q, 1.1, 1020]); at('E', 'X', 0.5, ['anvil', 3.6, 0, 0, 1.3], ['crate', -3.8, 0, 0.2, 1, 3]);
  },
  rims: [[SOLID.wall, ['crate', 'barrel'], 0.08], [SOLID.cliff, ['rock'], 0.3], [SOLID.ruin, ['rubble'], 0.2]], crumbs: ['rock'],
  finish(c, p) { rails(c, p.links.slice(0, 2).flatMap((l) => l.pts), 0.15); thaw(c); },
};

/** Auf dem Köhlerhang. Runde Meilerplätze in einem Hang ohne Baum; unten ist der Rauch so dicht, dass man die Feuer nur ahnt. Licht: die Glutlöcher der Meiler. */
export const KILN: Look = {
  base: SOLID.cliff, floor: G.ash, swept: true, route: 'organic', way: { half: 3.2, ground: G.dirt, rough: 1, trail: G.ash, track: 1.3 },
  land(c, _p, at) { lake(c, at(76, 110), 17, SOLID.forest, 3); lake(c, at(22, 40), 20, SOLID.forest, 3); lake(c, at(124, 116), 12, SOLID.void, 2); },
  shape: { _: bowl(SOLID.ruin, 2.4), S: blob(1.6), B: blob(1.4, 1.1, 0.95), D: blob(1.4, 1, 1.1), X: blob(0.8, 1.02, 0.94) },
  rooms: {
    // Gegen diesen Baum ist sie gelaufen. Die Beule sieht man noch, an beiden
    S: ort('Der Rußpfad', {
      floor: [[G.dirt, 1, 2, 7, 5, 1.4, 0, 'rund']],
      tall: [['charred_tree', 8.6, -4.4, 0.4, 1.8, 1]],
      set: [['lantern', 6, -6, 0, 1.2, 0], ['firewood', -8, 0.4, 1.1, 1.1, 1020], ['stump', -7.4, 3, 0, 1.3], ['log', 5, 7, 0.4, 0.9, 1], ['cart', 8.8, 1.4, -1, 1, 0], ['sacks', 8, 4, 0.4], ['stump', 2.4, -7.6, 0, 1.1]],
    }),
    // Rund um den Meiler liegt das Holz schon im Kreis, für den nächsten
    A: ort('Der erste Meiler', {
      mark: [3.8, -4],
      floor: [[G.ember, 3.4, -3, 4.4, 3, 1, 0, 'rund'], [G.dirt, -4, 3, 5, 4, 1.2, 0, 'rund']],
      riss: [[SOLID.water, -6.4, 4.6, 3, 1.8, 0.35, 0, 'rund']],
      tall: [['tent', 9.6, -1, -0.9, 1.2, 0]],
      set: [...bogen('firewood', 3, 9.4, 0.3, 1.1, 1.1, 0.8), ['woodpile', -7.4, -4, 0.6, 1.1], ['barrel', -9.6, 1.6, 0, 1.2, 0], ['stump', 8, 5, 0, 1.2], ['log', 5.4, 7.4, 0.3, 0.9, 1], ['weapon_rack', 10, 3, -1.4, 1, 2]],
    }),
    // Gestapelt nach Länge, Dicke und Laune des Köhlers
    B: ort('Der Holzplatz', {
      floor: [[G.dirt, 0, 0, 8, 6, 1.2, 0, 'rund'], [G.field, -4, -3, 4, 2.4, 0.8, 0, 'rund']],
      riss: [[SOLID.void, -7.6, 3.4, 2.2, 2.6, 0.35, 0, 'rund']],
      tall: [['woodpile', -1.8, -5.6, 0, 1.4], ['woodpile', -6, -4, 0.5, 1.4], ['charred_tree', 8.8, -1.6, 0.4, 1.6, 0]],
      set: [['log', 6.8, 2.4, -1.2, 1.1, 1], ['log', 8, 3.4, -1.2, 1.1, 1], ['log', -2.4, 6.6, 0.1, 1.1, 0], ['stump', -4, -1.8, 0, 1.4], ['firewood', -5, 5.6, 0.6, 1, 1020], ['weapon_rack', 1.4, -7, 0, 1, 2]],
    }),
    // Zu viel Luft, zu heiß, zu alt. Er spuckt, was er nicht mehr halten kann
    C: ort('Der spuckende Meiler', {
      mark: [0.4, -4.8],
      floor: [[G.ember, 0, -3, 7, 4, 1.2, 0, 'rund'], [G.dirt, 4, 5, 5, 3, 1, 0, 'rund']],
      riss: [[SOLID.lava, -8, 1, 2.2, 2, 0.35, 0, 'rund']],
      tall: [['chimney', -5.8, -6.2, 0.3, 1, 1], ['rock_large', 7.4, -5.4, 0.4, 1.4]],
      set: [['lava_vent', 4.8, -3.4, 0, 0.9, 0], ['obsidian', 9.4, -2.6, 0, 1.4], ['coal_heap', 9, 6, -0.5, 0.8, 0], ['rock', 4, 6.4, 0, 1.4], ['rock', -3.4, 6.8, 0, 1.2], ['charred_tree', -10.4, -3, 0.4, 1.4, 2], ['skull_pile', 6, 7.4]],
    }),
    // Der Wald, aus dem das Holz kam. Es ist nicht viel übrig
    D: ort('Der verkohlte Hain', {
      floor: [[G.dirt, 0, 0, 7, 6, 1.4, 0, 'rund'], [G.moss, -4, 5, 4, 2.6, 1, 0, 'rund']],
      riss: [[SOLID.water, -4.6, 6, 3.2, 1.6, 0.35, 0, 'rund']],
      tall: [['charred_tree', -3, -6, 0.2, 1.7, 0], ['charred_tree', 2.4, -7, 1.4, 1.5, 2], ['charred_tree', 7, -4.6, 2.4, 1.8, 1], ['tree_dead', 9.4, 0.4, 0.6, 1.3, 0]],
      set: [['stump', -0.4, -5.4, 0, 1.3], ['stump', 4.8, -4, 0, 1.2], ['log', 6.6, 3.4, -0.6, 1, 0], ['bones', 4.6, -6], ['mushroom_glow', -6.6, 3.4, 0, 1], ['reeds', -7.6, 5.6]],
    }),
    // Drei Blasebälge für einen Meiler. Irgendwer wollte, dass er nie ausgeht
    E: ort('Der letzte Meiler', {
      mark: [0.6, -4.8],
      floor: [[G.ember, 0.6, -2, 5.4, 4.4, 1, 0, 'rund'], [G.dirt, -6, 3, 4, 4, 1, 0, 'rund']],
      riss: [[SOLID.void, 0, 8.6, 5, 1.7, 0.35, 0, 'rund']],
      tall: [['tent', -9, -2.4, 0.9, 1.25, 1], ['prop_beam', 9.4, -1, -1, 1.4, 0]],
      set: [['firewood', -9.4, 2, 1.3, 1.1, 1020], ['firewood', -8.8, 4, 1.1, 1.1, 1020], ['barrel', 7.8, 6, 0, 1.2, 0], ['campfire', -7, 5.8, 0, 0.8, 1], ['weapon_rack', 9.8, 1.6, -1.4, 1, 2]],
    }),
    // Die Bank vor der Hütte hat zwei Plätze, einen großen und einen kleinen
    X: ort('Vor der Köhlerhütte', {
      floor: [[G.dirt, 0, -2, 8, 7, 1.2, 0, 'rund'], [G.moss, 6, 5, 4, 3, 1, 0, 'rund']],
      riss: [[SOLID.void, 8.6, 7, 3.8, 2.4, 0.35, 0, 'rund']],
      tall: [['woodpile', -9, -4, 0.7, 1.4], ['charred_tree', 10, -4, 0.5, 1.8, 1], ['swing', -10, 1.4, 1.1, 1.1, 0]],
      set: [['garden_bench', -6, -5.4, 0.4, 1.1], ['garden_bench', 6.4, -5.2, -0.4, 0.7], ['firewood', 8.4, -1.4, -0.8, 1.1, 1020], ['lantern', -4.4, -6.4, 0, 1.2, 0], ['stump', 7.4, 1.6, 0, 1.3], ['cart', -9, 5, 1.1, 1, 0], ['sacks', 9.4, 2.4, 0.4]],
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    for (const [a, b] of [['S', 'A'], ['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'E'], ['E', 'X']] as const) { at(a, b, 0.3, ['charred_tree', 3.9, 0, 0, 1.4, 0], ['stump', -3.6, 0, 0, 1.2]); at(a, b, 0.75, ['lantern', -3.4, 0, 0, 1.2, 0], ['log', 3.8, 0, 0.2, 0.9, 1]); }
  },
  rims: [[SOLID.cliff, ['rock', 'charred_tree'], 0.3], [SOLID.forest, ['charred_tree', 'stump', 'bush'], 0.45], [SOLID.ruin, ['rock', 'rubble'], 0.3], [SOLID.lava, ['obsidian'], 0.3]], finish: thaw,
};

/** Im alten Erzhafen. Kais an einem See aus Lava; überall liegen Stücke der Kette, die von hier aus über das Land gezogen wurde. Licht: der See selbst. */
export const LINKSHARBOUR: Look = {
  base: SOLID.cliff, floor: G.stone, swept: true, route: 'straight', way: { half: 3.8, ground: G.wood, rough: 0, trail: G.tile, track: 1.2 },
  land(c, _p, at) { for (const [x, z, r] of [[108, 24, 24], [92, 30, 14], [30, 84, 26], [150, 96, 20]] as const) lake(c, at(x, z), r, SOLID.lava, 2); },
  shape: { _: court(1.05, 0.9, 0.15), S: blob(1.2), C: square(1, 0.94, 0.1), X: square(1, 1, 0.3) },
  rooms: {
    // Die Poller sind geschwärzt. Hier legte an, was nicht schwimmen konnte, sondern glühen
    S: ort('Die Hafenmauer', {
      floor: [[G.wood, -2, -5, 7, 2, 0.1], [G.dirt, 1, 2, 6, 4, 1.2, 0, 'rund']],
      tall: [['mast', -8.4, -4, 0.5, 0.9, 0]],
      set: [['net_rack', -1.6, -7, 0, 1, 1020], ['anchor', 7.6, -4.4, -0.5, 1.5], ['mooring', 4, -7, 0, 1.2, 1020], ['mooring', -8.4, 2, 0, 1.2, 1020], ['crate', 8.4, -0.6, 0.2, 1.1, 3], ['barrel', 8.6, 1.4, 0, 1.1, 0], ['chain_link', -6, 6, 0.6, 1.1, 1021]],
    }),
    // Der Kran hob ein Glied nach dem anderen vom Kahn. Das letzte hängt nicht mehr
    A: ort('Der Verladekai', {
      mark: [-5, 1.6],
      floor: [[G.wood, 4, -1, 7, 8, 0.1], [G.ember, -5, 1.6, 3.4, 2.6, 0.8, 0, 'rund']],
      riss: [[SOLID.lava, 8.4, 4, 2.8, 4, 0.35, 0, 'rund']],
      tall: [['crane', 4.4, -5.8, -0.2, 1.5, 1], ['ship_stern', 9.8, -4, -0.8, 0.75, 1]],
      set: [['mooring', 4.8, 6, 0, 1.2, 1020], ['mooring', 5, 1, 0, 1.2, 1020], ['crate', 1.4, -7, 0.1, 1.2, 0], ['crate', 2.4, -6, 0.4, 1.1, 2], ['bath_tub', -9, -2.4, 0.8, 1.2, 1020], ['barrel', -9, 0, 0, 1.2, 0], ['chain_link', -8.4, 5.6, 0.8, 1.2, 1021]],
    }),
    // Die Rinne goss das Eisen direkt in die Formen. Sie tropft noch
    C: ort('Unter der Glutrinne', {
      mark: [5.6, -3.4],
      floor: [[G.ember, 0, -1, 9, 3, 1, 0.3, 'rund'], [G.tile, 5.6, -4, 4, 2.4, 0.1]],
      riss: [[SOLID.lava, -7, 0.6, 2, 4.6, 0.35, 0.4, 'rund']],
      tall: [['chimney', -3.6, -6.4, 0.2, 1.3, 0], ['pipes', 9.8, -4.6, -0.6, 1.5, 1020]],
      set: [['obsidian', -4, 5, 0, 1.4], ['blocks', -7, 7.4, 0.3, 1.2], ['blocks', -4.8, 7.8, 0.1, 1.2], ['anvil', 9.6, 0.4, -1.2, 1.4], ['weapon_rack', 10, 2.6, -1.4, 1.1, 1], ['barrel', 9.4, 5, 0, 1.2, 0]],
    }),
    // Drei Halden hinter Brettern, sauber getrennt: gute Kohle, schlechte Kohle, Karhaz’ Kohle
    B: ort('Der Kohlenspeicher', {
      floor: [[G.ash, 0, -1, 7, 6, 1, 0, 'rund'], [G.wood, 3, 5, 4, 1.8, 0.1]],
      riss: [[SOLID.lava, -5.6, 5.4, 2.6, 1.8, 0.35, 0, 'rund']],
      tall: [['coal_heap', 1.8, -6.4, 0, 1.25, 0], ['coal_heap', 7, 3.4, -0.9, 1.1, 1], ['prop_beam', -7.4, -1, 1.1, 1.3, 0]],
      set: [['ore_cart', 5, 6, 1.9, 1, 0], ['barrel', -2.4, -6, 0, 1.2, 0], ['lantern', -1.6, -5, 0, 1.2, 0], ['weapon_rack', 1, 7.4, 3, 1, 2]],
    }),
    // Drei Glieder quer über den Schienen. Der letzte Zug hat dahinter gewartet, bis der Heizer ging
    E: ort('Am Hafengleis', {
      mark: [0.8, -4.6],
      floor: [[G.dirt, 0, 0, 11, 3, 0.4, -0.1], [G.wood, 0, -6, 9, 1.8, 0.1]],
      riss: [[SOLID.lava, 0, 7.6, 5, 1.7, 0.35, 0, 'rund']],
      tall: [['crane', -5, -6, 0.2, 1.3, 1], ['tower_ruin', 7.6, -7, -0.4, 0.75, 1]],
      set: [['ore_cart', -9.4, -2.4, 0.3, 1, 0], ['crate', -2.4, -7.4, 0.2, 1.2, 0], ['mooring', 7, 5, 0, 1.2, 1020], ['lantern', 4.4, -5.4, 0, 1.2, 0], ['barrel', 10.4, -3, 0, 1.2, 0]],
    }),
    // Zwei Feuer, ein Tor, dahinter die offene Straße
    X: ort('Das Hafentor', {
      floor: [[G.tile, 1, 0, 7, 5, 0.1], [G.wood, -4, 0, 4, 2, 0.1]],
      riss: [[SOLID.lava, 5.6, 6.4, 3.6, 1.6, 0.35, 0, 'rund']],
      tall: [['gatehouse', 3.6, -7.4, -0.1, 0.8, 0]],
      set: [['fire_bowl', 8.4, -2, 0, 0.7, 0], ['brazier', -1, -5, 0, 1.3], ['anchor', -5.6, -5, 0.4, 1.5], ['chain_link', 8.4, 2.4, -0.9, 1.1, 1021], ['mooring', 1, 7, 0, 1.2, 1020], ['crate', -7.4, 4.6, 0.3, 1.1, 3], ['barrel', -6, 5.8, 0, 1.1, 0]],
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    for (const [a, b] of [['S', 'A'], ['A', 'C'], ['C', 'B'], ['B', 'E'], ['E', 'X']] as const) { at(a, b, 0.3, ['mooring', 3.9, 0, 0, 1.1, 1020], ['mooring', -3.9, 0, 0, 1.1, 1020]); at(a, b, 0.72, ['torch', 3.8, 0], ['chain_link', -4.4, 0, Q, 1, 1021]); }
    at('A', 'C', 0.5, ['crate', 4, 0, 0.2, 1.1, 0]); at('B', 'E', 0.5, ['ore_cart', 4.4, 0, 0.1, 1, 1]);
  },
  rims: [[SOLID.cliff, ['rock', 'rock_large'], 0.3], [SOLID.ruin, ['rubble'], 0.3], [SOLID.lava, ['obsidian'], 0.2]], crumbs: ['rock'],
  finish(c, p) { const k = p.byKey; rails(c, p.links.filter((l) => l.b === k.E || l.a === k.E).flatMap((l) => l.pts), 0.2); thaw(c); },
};

/** Im Garten der Köhlerkinder. Der einzige Ort der Aschelande, an dem noch Gras wächst; jeder Hügel war ein Spiel. Licht: Pilze, Laternen, die Glut des Kobolds. */
export const TOYS: Look = {
  base: SOLID.ruin, floor: G.dirt, swept: true, route: 'organic', way: { half: 2.9, ground: G.path, rough: 1, trail: G.dirt, track: 1.1 },
  land(c, p, at) { band(c, p, SOLID.forest, 5, 2); lake(c, at(76, 64), 18, SOLID.cliff, 3); lake(c, at(112, 78), 12, SOLID.lava, 2); lake(c, at(14, 18), 14, SOLID.cliff, 3); },
  shape: { _: blob(1.5), C: blob(1.2, 1, 1.05), E: blob(1.1, 1.05, 1) },
  rooms: {
    // Am Zaun sind Striche: So groß war Finn mit vier, mit fünf und mit sechs
    S: ort('Das Gartentor', {
      floor: [[G.grass, 1, 2, 7, 5, 1.4, 0, 'rund'], [G.path, -3, -3, 2.4, 5, 0.6, 0.7]],
      tall: [['swing', 8.4, -4.4, -0.6, 1.2, 0]],
      set: [['fence', 1.4, -7.4, 0, 1, 0], ['fence', 4.4, -7, -0.1, 1, 1], ['flower_bed', 4.4, -5.8, -0.1, 0.9], ['lantern', -0.6, -7.6, 0, 1.2, 0], ['stump', 8, 1.4, 0, 1.3], ['bush', -7.6, 2.6], ['bush', -6.4, 5], ['garden_bench', 6.6, 5.4, -2.2, 0.8]],
    }),
    // Eine Mulde, weich ausgelegt. Leider fanden das auch andere
    A: ort('Die Bärenmulde', {
      mark: [2.4, -4.4],
      floor: [[G.grass, 0, 0, 8, 6.4, 1.2, 0, 'rund'], [G.field, 2, -4, 4, 2.4, 0.8, 0, 'rund']],
      riss: [[SOLID.water, -3, 6.4, 3.2, 1.6, 0.35, 0, 'rund']],
      tall: [['rock_large', 7.4, -5.4, 0.4, 1.7], ['tree_twisted', 10, -1, 0.8, 0.9, 1]],
      set: [['roots', 5.4, -6.6, 0.4, 1.3], ['bones', 6, 2.4], ['bones', -5, -5, 1], ['mushroom_glow', 5, -4.2, 0, 1], ['reeds', -6.4, 5], ['log', 7.4, 6, 0.8, 0.9, 0], ['stump', -8.4, 2, 0, 1.2]],
    }),
    // Eine Vogelscheuche ohne Vögel, vier Reihen ohne Rüben
    B: ort('Der Ascheacker', {
      floor: [[G.field, 0, -1, 8, 5.4, 0.4, 0.1], [G.ash, 4, 5, 4, 2.4, 1, 0, 'rund']],
      tall: [['haystack', 5.6, -5.4, -0.4, 1.3], ['banner_torn', 0.6, -5, 0.2, 1.5]],
      set: [['fence', -5.4, -6, 0.3, 1, 0], ['fence', -2.4, -7, 0.1, 1, 1], ['fence', 2.4, -7.2, 0, 1, 0], ['cart', 7.6, -1.8, -0.9, 0.9, 0], ['sacks', 6, 5.4, 0.5], ['wheat', -3.4, -3.4], ['wheat', -1.4, -3], ['stump', 0.6, 6.8, 0, 1.2]],
    }),
    // Ein Hügel voller Löcher unter einem alten Baum. Nur in einem wohnt jemand aus Holz
    C: ort('Der Dachsbau', {
      mark: [-5.6, -3],
      floor: [[G.grass, 0, 0, 9, 8, 1.4, 0, 'rund'], [G.dirt, -2, -5, 6, 2.6, 1, 0, 'rund']],
      tall: [['tree_twisted', 0.2, -6.6, 0.2, 1.3, 0], ['rock_large', -11, 0, 0.4, 1.3]],
      set: [['roots', -2.4, -6, 0.4, 1.5], ['roots', 2.4, -6.8, 1.4, 1.4], ['dug_earth', 8.4, -0.4, -1, 1.4], ['dug_earth', 8, 4.4, -1.6, 1.3], ['dug_earth', -3, 7.4, 2.6, 1.3], ['bush', -9, 0.6, 0, 1.3], ['mushroom_glow', 2, -4.4, 0, 1.1], ['log', -8.4, 3.4, 0.9, 0.9, 0]],
    }),
    // Das Schild sagt: Zutritt nur für Köhler unter zehn
    K: ort('Das Baumhaus', {
      floor: [[G.grass, 0, 0, 6, 5, 1, 0, 'rund'], [G.wood, -3.6, -1.4, 2.4, 1.6, 0.2, 0.7]],
      tall: [['stilt_hut', -5.8, -2.6, 0.7, 0.75, 0]],
      set: [['lantern', 1.6, -4, 0, 1.2, 0], ['crate', 4.4, 0.6, 0.3, 1, 3], ['swing', 4.6, -3.4, -0.6, 1], ['bush', 5.4, 2.8], ['bush', -4.6, 4], ['fence', 0.8, 6.4, 0, 0.9, 0]],
    }),
    // Der Steg ist gerade lang genug für zwei Kinder und eine Ente
    D: ort('Der Entenpfuhl', {
      floor: [[G.grass, 0, 0, 7, 6, 1.2, 0, 'rund']],
      riss: [[SOLID.water, 5.6, -0.6, 3.2, 3.6, 0.35, 0, 'rund']],
      tall: [['tree_twisted', 1.8, -7, 0.3, 0.9, 1]],
      set: [['boat', 6, 0, 0.7, 0.8, 0], ['reeds', 4.4, -4.4], ['reeds', 7.4, -4], ['reeds', 8.6, 2], ['reeds', 5, 3.6], ['log', -6, 1.6, 1.1, 0.9, 0], ['garden_bench', -5.6, -3, 0.9, 0.9], ['mushroom_glow', 3.4, 5.4, 0, 1]],
    }),
    // Er hat sich einen Thron gebaut, aus dem größten Schädel, den er tragen konnte. Darum herum rennt er
    E: ort('Der Koboldhügel', {
      core: 3.6, mark: [0.4, 6],
      floor: [[G.grass, 0, 0, 12, 10, 1.4, 0, 'rund'], [G.dirt, 0, 0, 9.4, 8, 0.8, 0, 'rund'], [G.ember, 0, 0, 4.4, 3.8, 0.8, 0, 'rund']],
      tall: [['giant_skull', 0, -0.6, 0, 1, 0], ['charred_tree', -12, -3, 0.5, 1.7, 1], ['swing', 12, -3.4, -0.8, 1.2, 0]],
      set: [['skull_pile', 3.6, -11, 0, 1.2], ['lava_vent', -11.6, 3, 0, 0.9, 0], ['lava_vent', 12, 3, 0, 0.9, 1], ['fence', -4, -12, 0, 1, 1], ['bush', 11, 6, 0, 1.2], ['stump', -9.6, 7.4, 0, 1.2]],
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    for (const [a, b] of [['S', 'A'], ['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'E']] as const) { at(a, b, 0.3, ['fence', 3.2, 0, Q, 1, 0], ['fence', 3.2, 3, Q, 1, 1], ['bush', -3.4, 0.6]); at(a, b, 0.72, ['lantern', -3, 0, 0, 1.1, 0], ['stump', 3.2, 0, 0, 1.1]); }
    at('C', 'K', 0.5, ['mushroom_glow', 2.7, 0, 0, 1], ['bush', -2.9, 0]);
  },
  rims: [[SOLID.forest, ['bush', 'charred_tree', 'fern'], 0.45], [SOLID.cliff, ['rock'], 0.35], [SOLID.ruin, ['rubble', 'rock'], 0.3], [SOLID.lava, ['obsidian'], 0.3]], crumbs: ['rock'], finish: thaw,
};

