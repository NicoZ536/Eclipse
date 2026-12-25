/** Räume der freien Aufträge im Nebelmeer. Grundrisse unter denselben Kennungen und Raumzeichen in gen/sections/mistsea. */
import { G, S, SOLID, blob, bowl, court, flats, floor, hero, lay, pool, rim, ridge, room, scenes, set, shore, square, type SeaLook } from './mistsea_kit';

// Höhlen
const drip = set([G.stone, 2.8], ['crystal_blue', -1.4, -1.8, 0.2], ['rock_large', 1.6, -2.4, 0.6, 0.9], ['coral', 0, -0.8], ['shells', 2.6, -0.4]);
const muscles = set([G.dirt, 3], ['giant_clam', -1.6, -1.6, 0.3], ['shells', 0.4, -1.2, 0, 1.4], ['sacks', 2, -1.8, 0.3], ['crate', 3, -0.6, 0.5, 0.8]);
const jailers = set([G.stone, 3], ['cage', -1.8, -1.8, 0.2], ['weapon_rack', 1.2, -2], ['barrel', 2.8, -1.2]);
// Flaschen
const bottles = set([G.sand, 3], ['urn', -1.2, -1.2], ['urn', -0.4, -1.8, 0, 0.8], ['urn', 0.6, -1.3, 0, 0.9], ['driftwood', 2.4, -1.4, 0.5], ['kelp', -2.4, -0.4]);
const reader = set([G.wood, 2.8], ['lectern', 0, -1.4], ['book_pile', 1.8, -1.6, 0.3], ['candles', -1.6, -1]);
// Schilf
const eelTraps = set([G.dirt, 3], ['net_rack', -1.6, -1.8, 0.1], ['barrel', 1.2, -1.6], ['reeds', 2.6, -1], ['reeds', -3, -0.6]);
const punt = set([G.shallow, 3], ['boat', 0, -1.4, 0.8], ['reeds', -2.8, -1.2], ['reeds', 2.8, -1.4], ['mooring', 2.2, 0]);
// Muscheln
const shellHill = set([G.sand, 3.2], ['giant_clam', 0, -2, 0.2, 1.2], ['shells', -2.2, -1, 0.4, 1.5], ['shells', 2.2, -1.2, 0.9, 1.3], ['bones', 0.4, -0.2, 0.4, 0.8]);
const potYard = set([G.sand, 3], ['fish_rack', -1.6, -1.8], ['crate', 1, -1.8, 0.2], ['crate', 1.6, -0.9, 0.6, 0.8], ['buoy', 3, -1.6]);
// Umzug
const packed = set([G.wood, 3], ['crate', -1.8, -1.8, 0.2], ['crate', -0.7, -2.1, -0.3], ['sacks', 0.8, -1.7, 0.3], ['barrel', 2.2, -1.6], ['cage', 3.2, -0.6, 0.4, 0.6]);
const garden = set([G.dirt, 3], ['fence', -1.8, -2], ['fence', 0, -2.1], ['fence', 1.8, -2], ['bush', -1, -1], ['barrel', 2.8, -0.6]);
// Falsche Lichter
const falseLight = set([G.stone, 2.6], ['lantern', -1.4, -1.6], ['lantern', 1.2, -1.8], ['driftwood', 0, -0.8, 0.4], ['bones', 2.6, -0.8]);
const wreckedBoat = set([G.dirt, 3], ['boat_wreck', 0, -1.8, 0.5], ['driftwood', -2.8, -0.8, 0.9], ['crate', 2.6, -1, 0.3]);
// Bernstein
const digSite = set([G.sand, 3], ['crystal_blue', -1.6, -1.8, 0.3, 0.7], ['crate', 0.4, -1.8, 0.2], ['weapon_rack', 2.2, -1.6, -0.3], ['sand_drift', -3, -0.6, 0.4]);
// Holzfrauen
const ladies = set([G.wood, 3.2], ['figurehead', -2, -1.8, 0.3], ['figurehead', 0.2, -2.4], ['candles', -0.8, -0.8], ['candles', 1.4, -0.9]);
const yard = set([G.wood, 3.2], ['boat', 0, -1.8, 1.4], ['woodpile', -3, -1.2, 0.4], ['crate', 3, -1.2, 0.2]);

const beach: SeaLook['crumbs'] = [[['shells', 'driftwood', 'kelp'], 0.22, [0.4, 0.8], [G.sand, G.dirt, G.shallow]]];
const lamps = (every: number): SeaLook['wayside'] => (s, _l, i, side, half) => { if (i % every === 0) s.put('lantern', side * (half + 0.2), 0); else if (i % 3 === 1) s.put(s.rng.pick(['rock', 'driftwood', 'reeds']), side * (half + 0.4), 0, i, { inSolid: true, scale: 0.8 }); };

export const FREE: Record<string, SeaLook> = {
  // ------------------------------------------------------------ Onnos Neffen: Felskammern, durch die das Meer hinein- und hinausläuft
  sea_nephews: {
    isle: 'reef', base: SOLID.water, floor: G.stone, way: { half: 3, ground: G.stone, rough: 0.8 },
    land(c, p) { shore(c, p, 'SABCEX', SOLID.cliff, 5, 2.4); ridge(c, SOLID.cliff, 2.4, [40, 72, 16], [96, 104, 12]); },
    shape: { A: bowl(SOLID.cliff, 3), B: blob(2.2), C: bowl(SOLID.cliff, 3), E: blob(1.6) },
    rooms: {
      S: room('Der Eingang der Brandungshöhle', (x) => { hero(x, 'arch_broken', 1, { scale: 1.3 }); scenes(x, 2.6, drip); rim(x, 9, ['rock', 'kelp', null, 'rock_large']); }),
      A: room('Die Kammer mit dem Deckenloch', (x) => { hero(x, 'crane', 1.4); scenes(x, 3, jailers, drip); rim(x, 12, ['rock_large', 'coral', null, 'rock']); }, lay(floor(7, G.dirt), pool(-4, 5, 4, 3))),
      B: room('Die blaue Kammer', (x) => { hero(x, 'crystal_blue', 0.5, { scale: 2 }); scenes(x, 2.8, drip, muscles); rim(x, 11, ['crystal_blue', null, 'rock_large', 'coral']); }, lay(pool(0, 0, 8, 7))),
      C: room('Der Vorratskeller der Ertrunkenen', (x) => { hero(x, 'rock_large', 1.4, { scale: 1.8 }); scenes(x, 3, jailers, S.cargo); rim(x, 12, ['barrel', 'rock', null, 'crate']); }, lay(floor(7, G.dirt))),
      E: room('Die Muschelkammer', (x) => { hero(x, 'giant_clam', 1, { scale: 1.6 }); scenes(x, 3, muscles, muscles); rim(x, 12, ['shells', 'coral', null, 'rock_large']); }, lay(pool(4, -4, 4.4, 3.4))),
      X: room('Der Ausgang zum Strand', (x) => { scenes(x, 3, S.survivorCamp, S.slipway); rim(x, 13, ['rock', 'driftwood', null, 'kelp']); }, lay(floor(9, G.sand))),
    },
    wayside: lamps(4), rims: [[SOLID.cliff, ['rock', 'coral'], 0.26]], crumbs: beach, finish(c, p) { flats(c, p, 'AB BC', 3.4); },
  },
  // ------------------------------------------------------------ Flaschenpost: drei flache Inseln, an denen alles angespült wird
  sea_bottles: {
    isle: 'holm', base: SOLID.water, floor: G.sand, way: { half: 3, ground: G.sand }, courses: [{ loot: 3 }, { rocks: 8, loot: 3 }, { rocks: 9, loot: 3 }],
    land(c, p) { shore(c, p, 'S', SOLID.forest, 3); shore(c, p, 'A', SOLID.forest, 1); shore(c, p, 'C', SOLID.ruin, 1.2); shore(c, p, 'EK', SOLID.forest, 1.6); },
    shape: { A: blob(1.4, 1.1, 0.92), C: blob(1.8), E: blob(1.4) },
    rooms: {
      S: room('Ysoldes Schreibtisch am Steg', (x) => { scenes(x, 2.6, reader); rim(x, 9, ['mooring', null, 'lantern', 'reeds']); }, lay(floor(6, G.wood, 0.4))),
      A: room('Der Strand der hundert Flaschen', (x) => { hero(x, 'mast', 0.6, { scale: 1.1 }); scenes(x, 2.8, bottles, bottles); rim(x, 11, ['shells', 'driftwood', null, 'kelp']); }, lay(pool(5, 4, 4, 3))),
      C: room('Das Deck der halben „Nordlicht“', (x) => { hero(x, 'ship_stern', 3, { scale: 0.95 }); scenes(x, 2.8, S.cargo); rim(x, 11, ['crate', null, 'barrel', 'mooring']); }, lay(floor(10.4, G.wood, 0.2))),
      E: room('Die Insel der Möwennester', (x) => { hero(x, 'sea_stack', 1.5, { scale: 1.6 }); scenes(x, 3, S.nests, bottles, S.driftCross); rim(x, 13, ['rock', 'bones', null, 'driftwood']); }, lay(floor(8, G.grass), pool(-6, 5, 4, 3))),
      K: room('Die Hütte des Briefeschreibers', (x) => { hero(x, 'stilt_hut', 2.6, { scale: 0.8 }); scenes(x, 2.4, reader); rim(x, 8, ['fence', null, 'barrel']); }),
    },
    wayside: lamps(3), rims: [[SOLID.forest, ['reeds', 'bush'], 0.3]], crumbs: beach, finish(c, p) { flats(c, p, 'EK', 3); },
  },
  // ------------------------------------------------------------ Einmal nicht nur Hering: mannshohes Schilf, dazwischen Holzstege
  sea_dill: {
    isle: 'holm', base: SOLID.water, floor: G.grass, way: { half: 3, ground: G.dirt, rough: 1, trail: G.wood },
    land(c, p) { shore(c, p, 'SABCEX', SOLID.forest, 4, 2.6); ridge(c, SOLID.forest, 2.4, [70, 108, 15], [30, 100, 9]); },
    shape: { A: blob(1.8), C: blob(2), E: blob(1.6) },
    rooms: {
      S: room('Der Wäscheplatz am Schilf', (x) => { scenes(x, 2.6, punt); rim(x, 9, ['reeds', 'reeds', null, 'fence']); }),
      A: room('Das erste Dillbeet', (x) => { hero(x, 'smoke_hut', 1.8, { scale: 0.9 }); scenes(x, 3, garden, eelTraps); rim(x, 13, ['reeds', 'bush', null, 'reeds']); }, lay(floor(5, G.dirt))),
      B: room('Der überflutete Steg', (x) => { scenes(x, 2.8, punt, eelTraps); rim(x, 11, ['reeds', null, 'mooring', 'reeds']); }, lay(pool(0, 0, 8, 7), floor(3.4, G.wood, 0.2))),
      C: room('Die Aalreusen im Schilf', (x) => { scenes(x, 3, eelTraps, punt, eelTraps); rim(x, 13, ['reeds', 'reeds', null, 'driftwood']); }, lay(pool(4, 4, 5, 4))),
      E: room('Das verwilderte Kräuterfeld', (x) => { hero(x, 'stilt_hut', 2.6, { scale: 0.95 }); scenes(x, 3, garden, garden); rim(x, 12, ['fence', 'bush', null, 'reeds']); }, lay(floor(7, G.dirt))),
      X: room('Onnos Sommerküche', (x) => { hero(x, 'hearth', 1.2, { scale: 1.2 }); scenes(x, 3, S.kitchen, S.smokehouse); rim(x, 12, ['barrel', 'firewood', null, 'reeds']); }, lay(floor(7, G.wood, 0.3))),
    },
    wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put('reeds', side * (half + 0.5), 0, 0, { inSolid: true, scale: 1.2 }); else if (i % 5 === 1 && side > 0) s.put('lantern', half, 0); },
    rims: [[SOLID.forest, ['reeds', 'reeds', 'bush'], 0.55], [SOLID.water, ['reeds'], 0.3]], crumbs: [[['reeds', 'shells'], 0.2, [0.5, 0.9], [G.grass, G.dirt]]], finish(c, p) { flats(c, p, 'BC', 3); },
  },
  // ------------------------------------------------------------ Der alte Zwicker: weites Watt, nur die Muschelhügel bleiben immer trocken
  sea_crab: {
    isle: 'reef', base: SOLID.water, floor: G.shallow, way: { half: 3.6, ground: G.shallow, rough: 1.2 },
    land(c, p) { shore(c, p, 'SK', SOLID.forest, 2); shore(c, p, 'E', SOLID.cliff, 2.6, 2); ridge(c, SOLID.cliff, 2, [70, 78, 8], [132, 66, 7]); },
    shape: { A: blob(1.4, 1.1, 1), C: blob(1.4, 1.1, 1), D: blob(2), E: blob(1.6) },
    rooms: {
      S: room('Der Reusenschuppen', (x) => { scenes(x, 2.6, potYard); rim(x, 9, ['mooring', 'reeds', null, 'fish_rack']); }, lay(floor(12, G.sand))),
      A: room('Der große Muschelhügel', (x) => { hero(x, 'giant_clam', 1, { scale: 1.7 }); scenes(x, 3, shellHill, potYard); rim(x, 12, ['shells', 'driftwood', null, 'kelp']); }, lay(floor(8, G.sand, 1.6))),
      K: room('Die leer gefressenen Körbe', (x) => { scenes(x, 2.6, potYard); rim(x, 8, ['bones', null, 'crate']); }, lay(floor(10, G.sand))),
      C: room('Das Feld der Blaslöcher', (x) => { hero(x, 'sea_stack', 1.5, { scale: 1.3 }); scenes(x, 3, S.tidepool, shellHill); rim(x, 12, ['rock', 'coral', null, 'kelp']); }, lay(floor(7, G.stone, 1.4))),
      D: room('Die Rinne der Krebse', (x) => { scenes(x, 2.8, S.stacks, S.driftCross); rim(x, 11, ['rock', null, 'coral', 'kelp']); }, lay(floor(4, G.sand))),
      E: room('Zwickers Vorratskammer', (x) => { hero(x, 'boat_wreck', 1.4, { scale: 1.4 }); scenes(x, 3.2, shellHill, wreckedBoat, potYard); rim(x, 15, ['bones', null, 'shells', null, 'rock']); }, lay(floor(11, G.sand, 1.4))),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('kelp', side * (half + 0.2), 0, i, { collide: 0 }); else if (i % 3 === 1) s.put('shells', side * (half - 0.4), 0, i, { collide: 0 }); },
    rims: [[SOLID.water, ['kelp', 'rock'], 0.12], [SOLID.cliff, ['rock', 'coral'], 0.24]], crumbs: beach,
  },
  // ------------------------------------------------------------ Umzug mit Hühnern: drei Höfe auf Inseln, vorbei an den Wachlaternen, Ziel ist die Küste
  sea_families: {
    isle: 'holm', base: SOLID.water, floor: G.grass, way: { half: 3, ground: G.path }, courses: [{ rocks: 9, loot: 1 }, { rocks: 7.4, loot: 2 }, { rocks: 8, loot: 2 }, { rocks: 9, loot: 1 }],
    land(c, p) { for (const k of 'SACE') shore(c, p, k, SOLID.forest, 1.4); shore(c, p, 'X', SOLID.forest, 5, 2.2); },
    shape: { A: blob(1.4), C: square(1, 1, 0.4), E: blob(1.6), X: blob(1.4) },
    rooms: {
      S: room('Swantjes Bootsschuppen', (x) => { hero(x, 'stilt_hut', 2.6, { scale: 0.75 }); scenes(x, 2.4, yard); rim(x, 9, ['mooring', 'crate', null]); }, lay(floor(6, G.wood, 0.3))),
      A: room('Der Hof mit den gepackten Kisten', (x) => { hero(x, 'stilt_hut', 2.6, { scale: 0.9 }); scenes(x, 2.8, packed, garden); rim(x, 11, ['fence', 'bush', null, 'barrel']); }, lay(floor(6, G.path))),
      C: room('Der Hühnerhof', (x) => { hero(x, 'smoke_hut', 1.8, { scale: 0.9 }); scenes(x, 2.8, garden, packed); rim(x, 11, ['fence', 'fence', null, 'reeds']); }, lay(floor(7, G.dirt))),
      E: room('Großmutters Haus', (x) => { hero(x, 'stilt_hut', 2.6, { scale: 1 }); scenes(x, 2.8, garden, S.kitchen); rim(x, 11, ['bush', 'fence', null, 'lantern']); }, lay(floor(5, G.wood, 0.4), pool(6, 3, 4, 3))),
      X: room('Die alte Landungsstelle', (x) => { hero(x, 'gatehouse', 2.2, { scale: 0.8 }); scenes(x, 3, S.slipway, packed, S.memorial); rim(x, 13, ['mooring', 'reeds', null, 'rock']); }, lay(floor(9, G.sand), floor(5, G.wood, 0.5), pool(-6, 5, 5, 4))),
    },
    rims: [[SOLID.forest, ['reeds', 'bush'], 0.34]], crumbs: [[['shells', 'reeds'], 0.2, [0.5, 0.9], [G.grass, G.sand]]],
  },
  // ------------------------------------------------------------ Falsche Laternen: Riffe voller Wracks, auf jedem ein Licht, das lügt
  sea_lures: {
    isle: 'reef', base: SOLID.water, floor: G.stone, way: { half: 3.2, ground: G.sand }, courses: [{ rocks: 6, loot: 1 }, { rocks: 5.6, loot: 1 }, { rocks: 6, loot: 2 }],
    land(c, p) { shore(c, p, 'S', SOLID.forest, 2.4); shore(c, p, 'AC', SOLID.cliff, 1.4); shore(c, p, 'E', SOLID.ruin, 3, 2); shore(c, p, 'X', SOLID.forest, 4, 2); ridge(c, SOLID.forest, 2, [102, 32, 10]); },
    shape: { A: blob(2), C: bowl(SOLID.cliff, 1.6), E: blob(1.6) },
    rooms: {
      S: room('Der Steg mit dem echten Licht', (x) => { scenes(x, 2.6, falseLight); rim(x, 9, ['mooring', null, 'lantern']); }, lay(floor(6, G.wood, 0.4))),
      A: room('Das Riff der vier Laternen', (x) => { hero(x, 'boat_wreck', 1.4, { scale: 1.2 }); scenes(x, 2.8, wreckedBoat, S.stacks); rim(x, 11, ['rock', 'bones', null, 'driftwood']); }, lay(floor(6, G.dirt))),
      C: room('Wo der Nebel wohnt', (x) => { hero(x, 'sea_stack', 1.5, { scale: 1.8 }); scenes(x, 2.8, falseLight, S.cave); rim(x, 11, ['rock_large', null, 'kelp', 'rock']); }, lay(floor(7, G.tile, 0.6))),
      E: room('Das Lager der Irrlichtfischer', (x) => { hero(x, 'sail_tent', 1.4, { scale: 1.3 }); scenes(x, 3, falseLight, wreckedBoat, S.survivorCamp); rim(x, 13, ['lantern', null, 'bones', 'driftwood']); }, lay(floor(8, G.sand), pool(5, 5, 4, 3))),
      X: room('Das Haus mit dem Licht im Fenster', (x) => { hero(x, 'stilt_hut', 2.6, { scale: 1.1 }); scenes(x, 3, garden, S.kitchen); rim(x, 12, ['fence', 'reeds', null, 'barrel']); }, lay(floor(7, G.grass))),
    },
    wayside: lamps(3), rims: [[SOLID.cliff, ['rock', 'kelp'], 0.24], [SOLID.forest, ['reeds', 'bush'], 0.4], [SOLID.ruin, ['driftwood', 'rock'], 0.22]], crumbs: beach,
  },
  // ------------------------------------------------------------ Schon ausgepreist: heller Strand, im Sand glüht es
  sea_amber: {
    isle: 'wrecks', base: SOLID.water, floor: G.sand, way: { half: 3.6, ground: G.sand, rough: 1 },
    land(c, p) { shore(c, p, 'SABCEX', SOLID.forest, 2.6, 2); ridge(c, SOLID.forest, 2.2, [76, 76, 14], [88, 10, 7]); },
    shape: { A: blob(1.4), C: blob(1.8), E: blob(1.4), X: court(1, 1, 0.4) },
    rooms: {
      S: room('Corvins Preisschilder', (x) => { scenes(x, 2.6, S.market); rim(x, 9, ['crate', null, 'barrel', 'lantern']); }),
      A: room('Die erste Fundstelle', (x) => { hero(x, 'sail_tent', 1.4); scenes(x, 3, digSite, digSite); rim(x, 12, ['driftwood', 'reeds', null, 'shells']); }, lay(pool(-4, 6, 5, 3))),
      B: room('Das ausgewaschene Ufer', (x) => { scenes(x, 2.8, digSite, S.driftCross); rim(x, 11, ['shells', null, 'kelp', 'driftwood']); }, lay(pool(0, 2, 8, 6))),
      C: room('Der Fassplatz der Schmuggler', (x) => { hero(x, 'boat_wreck', 1.4, { scale: 1.2 }); scenes(x, 3, S.cargo, S.powderStore); rim(x, 12, ['barrel', 'crate', null, 'reeds']); }, lay(floor(6, G.dirt))),
      E: room('Das Nest im Bernstein', (x) => { hero(x, 'sea_stack', 1.5, { scale: 1.4 }); scenes(x, 3, digSite, muscles); rim(x, 12, ['rock', 'shells', null, 'coral']); }, lay(pool(5, 4, 4, 3.4))),
      X: room('Der alte Verladesteg', (x) => { hero(x, 'crane', 1.4, { scale: 1.1 }); scenes(x, 3.2, S.cargo, S.slipway); rim(x, 14, ['mooring', null, 'crate', null, 'barrel']); }, lay(floor(10, G.wood, 0.3))),
    },
    wayside: lamps(4), rims: [[SOLID.forest, ['reeds', 'bush', 'driftwood'], 0.34]], crumbs: beach, finish(c, p) { flats(c, p, 'SA AB BC CE EX', 2.4); },
  },
  // ------------------------------------------------------------ Nacht über dem Riff: ein Rundweg um ein Loch, in dem das Meer schwarz ist
  sea_dark: {
    isle: 'reef', base: SOLID.water, floor: G.stone, way: { half: 3.2, ground: G.stone, rough: 0.9 },
    land(c, p) { shore(c, p, 'SABCDE', SOLID.cliff, 3, 2.2); ridge(c, SOLID.cliff, 2, [70, 78, 26]); ridge(c, SOLID.void, 1.2, [74, 78, 17]); },
    shape: { A: blob(1.8), C: bowl(SOLID.cliff, 2.4), E: blob(1.6) },
    rooms: {
      S: room('Der Platz vor dem Loch', (x) => { scenes(x, 2.6, S.memorial); rim(x, 9, ['rock', 'candles', null]); }),
      A: room('Die Brut im Korallengarten', (x) => { hero(x, 'coral', 0.6, { scale: 2 }); scenes(x, 2.8, S.tidepool, drip); rim(x, 11, ['coral', 'rock', null, 'kelp']); }, lay(pool(-4, 4, 4, 3))),
      B: room('Der Steg am Abgrund', (x) => { scenes(x, 2.8, S.ropes, S.stacks); rim(x, 11, ['rock', null, 'mooring']); }, lay(floor(5, G.wood, 0.3))),
      C: room('Der Kessel ohne Sterne', (x) => { hero(x, 'monolith', 1.1, { scale: 1.5 }); scenes(x, 3, falseLight, S.cave); rim(x, 12, ['rock_large', null, 'rock', 'candles']); }, lay(floor(7, G.tile, 0.6))),
      D: room('Die nassen Stufen', (x) => { scenes(x, 2.8, S.signalStones, drip); rim(x, 11, ['rock', 'crystal_blue', null]); }, lay(pool(2, -2, 5, 4))),
      E: { ...room('Der Rand, der abbricht', (x) => { hero(x, 'sea_stack', 1.5, { scale: 1.7 }); scenes(x, 3, S.stacks, S.driftCross); rim(x, 13, ['rock_large', null, 'rock', 'kelp']); }, lay(floor(7, G.dirt))), /* der letzte Riss mitten im Raum: So bleibt der Heimweg kurz */ mark: [0, -2] },
    },
    wayside: lamps(4), rims: [[SOLID.cliff, ['rock', 'coral'], 0.24]], crumbs: beach, finish(c, p) { flats(c, p, 'AB CD', 2.8); },
  },
  // ------------------------------------------------------------ Elskes Herzen: ein stiller Strand, an dem Holzfrauen aufs Meer schauen
  sea_hearts: {
    isle: 'wrecks', base: SOLID.water, floor: G.sand, way: { half: 3.2, ground: G.wood, rough: 0.6 },
    land(c, p) { shore(c, p, 'SABCEK', SOLID.ruin, 2.8, 2); ridge(c, SOLID.forest, 2, [72, 66, 14], [128, 72, 12]); },
    shape: { A: blob(1.4), C: blob(1.6), E: square(1, 1, 0.4) },
    rooms: {
      S: room('Elskes erster Bauplatz', (x) => { scenes(x, 2.6, yard); rim(x, 9, ['stump', null, 'driftwood', 'woodpile']); }),
      A: room('Das kippende Deck der „Annegret“', (x) => { hero(x, 'ship_stern', 3, { scale: 1 }); scenes(x, 3, S.cargo, ladies); rim(x, 12, ['barrel', 'crate', null, 'driftwood']); }, lay(floor(10.6, G.wood, 0.3))),
      B: room('Der Strand der Holzfrauen', (x) => { hero(x, 'figurehead', 0.8, { scale: 1.5 }); scenes(x, 2.8, ladies, ladies); rim(x, 11, ['driftwood', null, 'shells', 'candles']); }, lay(pool(3, 4, 5, 3.4))),
      K: room('Das Bett im Boot', (x) => { scenes(x, 2.4, yard); rim(x, 8, ['shells', null, 'lantern']); }),
      C: room('Die Reihe der fünf Gesichter', (x) => { hero(x, 'mast', 0.6, { scale: 1.2 }); scenes(x, 3, S.fallenMast, S.memorial); rim(x, 12, ['driftwood', 'rock', null, 'shells']); }, lay(floor(6, G.dirt))),
      E: room('Die alte Werft', (x) => { hero(x, 'crane', 1.4, { scale: 1.2 }); scenes(x, 3.2, yard, S.boatShed, S.breakers); rim(x, 14, ['woodpile', null, 'mooring', 'stump']); }, lay(floor(10, G.wood, 0.3))),
    },
    wayside: lamps(3), rims: [[SOLID.ruin, ['driftwood', 'rock'], 0.22], [SOLID.forest, ['reeds', 'bush'], 0.3]], crumbs: beach, finish(c, p) { flats(c, p, 'BC', 3); },
  },
};
