/** Räume der fünf Schritte des Nebelmeers und der Fahrt zu Runa. Grundrisse unter denselben Kennungen und Raumzeichen in gen/sections/mistsea. */
import { exact } from '../../../../core/exact';
import { G, S, SOLID, blob, bowl, court, flats, floor, hero, lay, pool, rim, ridge, room, row, scenes, set, shore, square, type RoomCtx, type SeaLook } from './mistsea_kit';

// Vor der Küste
const farewell = set([G.wood, 3], ['mooring', -2, -1], ['mooring', 2, -1.2], ['lantern', 0, -2], ['crate', 3.2, -1.8, 0.3], ['sacks', -3.2, -1.8, 0.4]);
const seabirds = set([G.stone, 2.6], ['sea_stack', -1.6, -2.2, 0, 0.9], ['bones', 0.6, -0.8, 0.4, 0.8], ['driftwood', 2.2, -1.6, 0.9]);
const aground = set([G.dirt, 3], ['boat', 0, -1.6, 1.2], ['driftwood', -3, -0.8, 0.5], ['barrel', 2.8, -1.4]);
const lampSpot = set([G.stone, 2.4], ['lantern', -1, -1.4], ['lantern', 1, -1.6], ['rock', 2.6, -1]);
// Heringsholm
const nets = set([G.wood, 3.2], ['net_rack', -2, -1.8, 0.15], ['net_rack', 1.8, -2, -0.2], ['barrel', 3.6, -0.6], ['buoy', -0.2, -0.6, 0.4, 0.8]);
const smoke = set([G.dirt, 3.4], ['smoke_hut', -1.6, -2.4, 0.1], ['fish_rack', 1.8, -1.8, -0.2], ['firewood', 3.4, -0.6, 0.6, 0.9]);
const village = set([G.wood, 3.6], ['stilt_hut', 0, -2.6], ['lantern', 3, -0.6], ['barrel', -3, -0.4]);
const watching = set([G.stone, 2.4], ['candles', -1, -1], ['candles', 1, -1], ['anchor', 0, -2, 0.3], ['shells', 0, 0.2]);
// Glocken
const bell = set([G.tile, 3], ['bell_frame', 0, -2], ['lantern', 2.8, -1], ['bell_rope', -2.6, -0.8]);
const strandedHull = set([G.dirt, 3.2], ['ship_rib', -1.8, -2.2, 0.2], ['ship_rib', -0.2, -2.6, 0.2, 0.9], ['ship_rib', 1.4, -2.4, 0.2, 0.8], ['driftwood', 3, -0.6, 0.8]);
const reefPile = set([G.stone, 2.8], ['sea_stack', 0, -2, 0.4, 1.2], ['rock', -2.4, -1], ['kelp', 1.8, -0.4], ['coral', 2.6, -1.8]);
// Wracks
const plankPile = set([G.dirt, 3], ['woodpile', -1.6, -1.8, 0.2], ['woodpile', 1.2, -2.2, -0.1], ['stump', 2.8, -0.6], ['weapon_rack', -3.4, -1, 0.5]);
const sawn = set([G.wood, 3.2], ['ship_stern', 0, -3, 0.15, 0.9], ['crate', 3.4, -0.6, 0.4], ['barrel', -3.4, -0.6]);
const keelRow = (s: Parameters<typeof plankPile>[0]) => { row(s, 'ship_rib', 3, -2.4, -2.2, 2.4, -2.2, Math.PI / 2, { scale: 0.95 }); s.put('driftwood', 0, -0.6, 0.3); };
// Feuerberg
const beaconSteps = set([G.tile, 3], ['brazier', 0, -1.6], ['rune_stone', -2, -1.8], ['rune_stone', 2, -1.8]);
const woodcut = set([G.dirt, 3], ['driftwood', -1.8, -1.6, 0.3, 1.1], ['driftwood', 0.6, -2, 1.2], ['stump', 2.4, -1.2], ['firewood', -3.2, -0.4, 0.6]);
// Flotte
const guardPost = set([G.wood, 3], ['banner', -1.6, -2], ['banner', 1.6, -2], ['lantern', 0, -1.4], ['barrel', 3, -0.8]);
const deck = (x: RoomCtx) => { x.mid().paint(x.room.r * 0.92, G.wood, 0.4); x.mid().paint(3, G.tile, 0.2); };

const grey: SeaLook['crumbs'] = [[['shells', 'kelp', 'rock'], 0.2, [0.4, 0.8], [G.dirt, G.stone, G.shallow]]];
export const STORY: Record<string, SeaLook> = {
  // ------------------------------------------------------------ Lichter im Nebel: kahle Schären, auf jeder ein Boot, am Ende das bewohnte Dorf
  sea_pilot: {
    isle: 'holm', base: SOLID.water, floor: G.stone, way: { half: 3, ground: G.stone }, courses: [{ loot: 2 }, { rocks: 8, loot: 1 }, { rocks: 6.4, loot: 1 }, { rocks: 9, loot: 2 }],
    land(c, p) { shore(c, p, 'S', SOLID.forest, 5, 2); shore(c, p, 'AC', SOLID.cliff, 1.2); shore(c, p, 'E', SOLID.ruin, 1.2); shore(c, p, 'X', SOLID.forest, 2.4); },
    shape: { S: blob(1.2), A: blob(2), C: blob(1.4, 1.1, 0.9), E: blob(1.6), X: blob(1.4) },
    rooms: {
      S: room('Der letzte Steg der Küste', (x) => { scenes(x, 2.6, farewell); rim(x, 9, ['mooring', 'reeds', null, 'lantern']); }, lay(floor(6, G.wood, 0.4))),
      A: room('Die Möwenschäre', (x) => { hero(x, 'sea_stack', 1.5, { scale: 1.6 }); scenes(x, 2.8, seabirds, aground); rim(x, 11, ['rock', 'kelp', null, 'shells']); }, lay(floor(6, G.dirt))),
      C: room('Die lange Sandbank', (x) => { hero(x, 'mast', 0.6, { scale: 1.2 }); scenes(x, 2.8, aground, S.driftCross); rim(x, 11, ['driftwood', null, 'shells', 'kelp']); }, lay(floor(9, G.sand), pool(-3, 6, 5, 3))),
      E: room('Die Klippe der drei Laternen', (x) => { hero(x, 'sea_stack', 1.5, { scale: 1.8 }); scenes(x, 2.8, lampSpot, S.stacks); rim(x, 11, ['rock', null, 'rock_large', 'kelp']); }, lay(floor(6, G.tile, 0.6))),
      X: room('Der Hafen von Heringsholm', (x) => { hero(x, 'stilt_hut', 2.6, { scale: 1.05 }); scenes(x, 3, village, nets, S.kitchen); rim(x, 13, ['mooring', 'barrel', null, 'fish_rack']); }, lay(floor(12, G.grass), floor(8.6, G.wood, 0.5))),
    },
    rims: [[SOLID.cliff, ['rock', 'kelp'], 0.2], [SOLID.forest, ['reeds', 'bush'], 0.3]], crumbs: grey,
  },
  // ------------------------------------------------------------ Der Netzmeister: ein Dorf auf Pfählen, überall hängen Netze, die Wege sind Stege über dem Watt
  sea_net: {
    isle: 'holm', base: SOLID.water, floor: G.grass, way: { half: 3, ground: G.wood, rough: 0.1, trail: G.wood },
    land(c, p) { ridge(c, SOLID.forest, 1.6, [30, 96, 16], [88, 88, 15], [112, 48, 9]); shore(c, p, 'BC', SOLID.forest, 2); shore(c, p, 'K', SOLID.cliff, 2); },
    shape: { S: square(1, 1, 0.2), A: blob(1.4), B: blob(1.2), C: court(1, 1, 0.3), D: blob(1.6), E: square(1, 1, 0.3) },
    rooms: {
      S: room('Der Steg mit den Willkommenslaternen', (x) => { scenes(x, 2.6, farewell); rim(x, 9, ['mooring', 'lantern', null]); }, lay(floor(12, G.wood, 0))),
      A: room('Der Platz der leeren Reusen', (x) => { hero(x, 'stilt_hut', 2.6); scenes(x, 3, nets, S.drying); rim(x, 12, ['fish_rack', 'reeds', null, 'barrel']); }, lay(floor(6, G.dirt), pool(5, 6, 4.4, 3, 0.4))),
      B: room('Die Gasse der Räucheröfen', (x) => { hero(x, 'smoke_hut', 1.8); scenes(x, 2.8, smoke, smoke); rim(x, 11, ['firewood', 'fence', null, 'barrel']); }, lay(floor(7, G.path))),
      K: room('Ein Tisch für zwei Söhne', (x) => { scenes(x, 2.6, watching, S.kitchen); rim(x, 8, ['candles', null, 'fence']); }),
      C: room('Der Fischmarkt auf Pfählen', (x) => { hero(x, 'stilt_hut', 2.6, { scale: 1.1 }); scenes(x, 3, S.market, S.market); rim(x, 12, ['crate', 'mooring', null, 'barrel']); }, lay(floor(14, G.wood, 0.1), floor(3, G.path, 0.6))),
      D: room('Die Netze quer im Hafen', (x) => { scenes(x, 2.8, nets, S.slipway); rim(x, 11, ['net_rack', null, 'mooring', 'reeds']); }, lay(pool(0, 0, 9, 8), floor(4, G.wood, 0.3))),
      E: room('Sönkes Netzhof', (x) => { hero(x, 'net_rack', 1, { scale: 1.6 }); scenes(x, 3.2, nets, watching, S.boatShed); rim(x, 15, ['net_rack', 'mooring', null, 'driftwood', null]); }, lay(floor(14, G.dirt), pool(5, 5, 5, 4, 0.5), pool(-6, 4, 4, 3))),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('mooring', side * (half - 0.1), 0); else if (i % 3 === 1 && side > 0) s.put('lantern', half - 0.1, 0); },
    rims: [[SOLID.forest, ['reeds', 'bush', 'fence'], 0.3], [SOLID.water, ['reeds'], 0.12]], crumbs: [[['shells', 'reeds'], 0.2, [0.5, 0.9], [G.grass, G.dirt]]],
    finish(c, p) { flats(c, p, 'CD DE', 1.4); },
  },
  // ------------------------------------------------------------ Die Nebelglocken: zwei Felsen im Wasser, dann hinauf zum Turm
  sea_bells: {
    isle: 'reef', base: SOLID.water, floor: G.stone, way: { half: 3.2, ground: G.dirt, rough: 1 }, courses: [{ rocks: 7, loot: 1 }, { rocks: 6, loot: 2 }],
    land(c, p) { shore(c, p, 'S', SOLID.cliff, 3); shore(c, p, 'AC', SOLID.cliff, 1.4); shore(c, p, 'DEX', SOLID.cliff, 3.4, 2.2); ridge(c, SOLID.cliff, 2.2, [116, 84, 12], [160, 78, 10]); },
    shape: { A: bowl(SOLID.cliff, 1.6), E: bowl(SOLID.cliff, 3), X: blob(2) },
    rooms: {
      S: room('Der Anleger der Lotsen', (x) => { scenes(x, 2.6, S.bellBuoy); rim(x, 9, ['rock', 'kelp', null, 'mooring']); }, lay(floor(5, G.wood, 0.4))),
      A: room('Der Fels der kleinen Glocken', (x) => { hero(x, 'sea_stack', 1.5, { scale: 1.5 }); scenes(x, 2.8, reefPile, strandedHull); rim(x, 11, ['rock', null, 'kelp', 'rock_large']); }, lay(floor(6.4, G.tile, 0.4))),
      C: room('Die Höhle, die mitklingt', (x) => { hero(x, 'rock_large', 1.4, { scale: 1.8 }); scenes(x, 3, S.cave, strandedHull); rim(x, 12, ['rock_large', 'coral', null, 'crystal_blue']); }, lay(floor(7, G.dirt), pool(-5, 5, 4.4, 3.4))),
      D: room('Das Feld der gestrandeten Kiele', (x) => { scenes(x, 2.8, strandedHull, S.sternwreck); rim(x, 11, ['ship_rib', null, 'driftwood', 'rock']); }, lay(pool(0, 1, 9, 7))),
      E: room('Gesches Glockenturm', (x) => { hero(x, 'bell_tower', 2.4, { scale: 1.2 }); scenes(x, 3.4, bell, S.signalStones, reefPile); rim(x, 15, ['sea_stack', null, 'rock', null, 'lantern']); }, lay(floor(11, G.tile, 0.4))),
      X: room('Das Nordtor im Riff', (x) => { hero(x, 'arch_broken', 1, { scale: 1.5 }); scenes(x, 2.8, S.memorial); rim(x, 11, ['rock', 'candles', null, 'rock_large']); }, lay(floor(5.4, G.dirt))),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('rock', side * (half + 0.4), 0, i, { inSolid: true }); else if (i % 4 === 1 && side > 0) s.put('lantern', half + 0.2, 0); },
    rims: [[SOLID.cliff, ['rock', 'coral', 'kelp'], 0.24]], crumbs: grey, finish(c, p) { flats(c, p, 'CD', 3.6); },
  },
  // ------------------------------------------------------------ Holz für die Heimfahrt: ein flacher Priel, darin fährt das Boot mit; links und rechts zerlegte Schiffe
  sea_keel: {
    isle: 'wrecks', base: SOLID.water, floor: G.sand, way: { half: 3.8, ground: G.sand, rough: 0.8 },
    land(c, p) { shore(c, p, 'SABCDE', SOLID.ruin, 2.6, 2); shore(c, p, 'X', SOLID.cliff, 2.4); ridge(c, SOLID.ruin, 2, [100, 74, 20], [40, 60, 9]); },
    shape: { A: blob(1.4), C: court(1, 1, 0.4), E: blob(1.8), X: blob(1.4) },
    rooms: {
      S: room('Der Strand der Sägespäne', (x) => { scenes(x, 2.6, plankPile); rim(x, 9, ['driftwood', null, 'shells', 'stump']); }),
      A: room('Das schiefe Heck der „Guten Hoffnung“', (x) => { hero(x, 'ship_stern', 3, { scale: 1.05 }); scenes(x, 3, S.cargo, S.fallenMast); rim(x, 12, ['crate', 'barrel', null, 'driftwood']); }, lay(floor(10.4, G.wood, 0.3))),
      B: room('Die Gasse der Rippen', (x) => { scenes(x, 2.8, keelRow, keelRow); rim(x, 11, ['ship_rib', null, 'driftwood']); }, lay(floor(5, G.dirt))),
      C: room('Der Kran über der Kielgrube', (x) => { hero(x, 'crane', 1.4, { scale: 1.1 }); scenes(x, 3, plankPile, S.anchors); rim(x, 12, ['woodpile', 'mooring', null, 'chain_link']); }, lay(floor(8, G.dirt))),
      D: room('Der Friedhof der Masten', (x) => { hero(x, 'mast', 0.6, { scale: 1.3 }); scenes(x, 2.8, S.fallenMast, S.fallenMast); rim(x, 11, ['mast', null, 'kelp', 'driftwood']); }, lay(pool(3, -3, 5, 4))),
      E: room('Das Lager der Zimmerleute', (x) => { hero(x, 'sail_tent', 1.4, { scale: 1.2 }); scenes(x, 3, S.survivorCamp, plankPile); rim(x, 12, ['stump', 'crate', null, 'woodpile']); }, lay(floor(6, G.dirt))),
      X: room('Harms Abwrackplatz', (x) => { hero(x, 'ship_stern', 3, { scale: 1.1 }); scenes(x, 3.2, sawn, plankPile); rim(x, 14, ['woodpile', null, 'ship_rib', null, 'driftwood']); }, lay(floor(11, G.dirt))),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('driftwood', side * (half + 0.4), 0, i, { inSolid: true, scale: 0.9 }); else if (i % 3 === 1 && side > 0) s.put('ship_rib', half + 0.6, 0, 0.2, { inSolid: true, scale: 0.8 }); },
    rims: [[SOLID.ruin, ['driftwood', 'rock', 'shells'], 0.22]], crumbs: [[['shells', 'driftwood', 'kelp'], 0.24, [0.4, 0.8], [G.sand, G.shallow]]],
    finish(c, p) { flats(c, p, 'SA AB BC CD DE EX', 2.4); },
  },
  // ------------------------------------------------------------ Das dritte Feuer: aus der Bucht hinauf auf den Berg, oben die alte Feuerstelle
  sea_beacon: {
    isle: 'wrecks', base: SOLID.water, floor: G.dirt, way: { half: 3.2, ground: G.path, rough: 0.8, trail: G.tile },
    land(c, p) { shore(c, p, 'SA', SOLID.forest, 3, 2); shore(c, p, 'BCE', SOLID.cliff, 5, 2.4); ridge(c, SOLID.cliff, 2.2, [70, 96, 24], [54, 56, 12], [100, 66, 14]); },
    shape: { S: blob(1.8), A: blob(1.4), C: bowl(SOLID.cliff, 2.6), E: bowl(SOLID.cliff, 3) },
    rooms: {
      S: room('Die Bucht unter dem Berg', (x) => { scenes(x, 2.6, S.slipway); rim(x, 9, ['driftwood', 'reeds', null, 'rock']); }, lay(pool(4, 4, 4.4, 3.2))),
      A: room('Der Stapelplatz am Weg', (x) => { hero(x, 'sail_tent', 1.4); scenes(x, 3, woodcut, S.cargo); rim(x, 12, ['driftwood', 'stump', null, 'rock']); }),
      B: room('Der Wachtstein', (x) => { hero(x, 'monolith', 1.1, { scale: 1.4 }); scenes(x, 2.8, beaconSteps, S.memorial); rim(x, 11, ['rock', null, 'rock_large']); }, lay(floor(5, G.tile, 0.6))),
      K: room('Das Grab des letzten Feuerwärters', (x) => { scenes(x, 2.6, S.graves); rim(x, 8, ['candles', null, 'rock']); }),
      C: room('Die Mulde, in der der Nebel schläft', (x) => { hero(x, 'sea_stack', 1.5, { scale: 1.3 }); scenes(x, 3, woodcut, S.stacks); rim(x, 12, ['rock', 'reeds', null, 'driftwood']); }, lay(floor(7, G.stone))),
      E: room('Die Feuerstelle über dem Meer', (x) => { scenes(x, 3.4, beaconSteps, S.signalStones, woodcut); rim(x, 16, ['rune_stone', null, 'rock', null, 'lantern']); }, lay(floor(12, G.tile, 0.5), floor(4, G.stone, 0.4))),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('rune_stone', side * (half + 0.4), 0, 0, { inSolid: true, scale: 0.8 }); else if (i % 3 === 1 && side > 0) s.put('lantern', half + 0.2, 0); },
    rims: [[SOLID.cliff, ['rock', 'bush'], 0.24], [SOLID.forest, ['reeds', 'bush'], 0.3]], crumbs: [[['rock', 'shells'], 0.2, [0.3, 0.6], [G.dirt, G.stone]]],
  },
  // ------------------------------------------------------------ Kapitänin Runa: zwei Wachinseln der Flotte, dann das gestrandete Flaggschiff
  sea_runa: {
    isle: 'watch', base: SOLID.water, floor: G.dirt, way: { half: 3.4, ground: G.wood, rough: 0.2, trail: G.wood }, courses: [{ rocks: 9, loot: 2 }, { rocks: 7, loot: 1 }],
    land(c, p) { shore(c, p, 'S', SOLID.forest, 3); shore(c, p, 'AB', SOLID.cliff, 1.4); shore(c, p, 'CX', SOLID.cliff, 3.4, 2); ridge(c, SOLID.cliff, 2, [36, 66, 10]); },
    shape: { A: blob(1.8), B: square(1, 1, 0.3), X: (c, r) => c.carve((x, z) => { const u = x - r.x, v = z - r.z; return exact.hypot(u, v) - r.r; }, r, r.r + 2, G.wood, 0.3, r.id + 1) },
    rooms: {
      S: room('Der Steg der drei Feuer', (x) => { scenes(x, 2.6, farewell); rim(x, 9, ['mooring', 'lantern', null, 'reeds']); }, lay(floor(6, G.wood, 0.3))),
      A: room('Das erste Wachboot', (x) => { hero(x, 'ship_stern', 3, { scale: 0.9 }); scenes(x, 2.8, guardPost, S.powderStore); rim(x, 11, ['barrel', null, 'rock', 'banner']); }, lay(floor(6, G.wood, 0.4))),
      B: room('Das Quartier der toten Wache', (x) => { hero(x, 'mast', 0.6, { scale: 1.3 }); scenes(x, 2.8, S.crewHammocks, guardPost, S.powderStore); rim(x, 11, ['crate', null, 'barrel', 'mooring']); }, lay(floor(14, G.wood, 0))),
      C: room('Letztes Feuer vor der „Morgenstern“', (x) => { scenes(x, 2.4, S.graves, S.cargo); rim(x, 9, ['driftwood', 'rock', null]); }, lay(pool(1, 3, 6, 4))),
      X: { name: 'Deck der „Morgenstern“', shape: deck, dress: (x) => { const r = x.room.r; for (const [a, k] of [[Math.PI + 0.78, 'ship_stern'], [Math.PI - 0.5, 'mast'], [Math.PI + 1.9, 'mast']] as const) x.at(a, r - 1.4).put(k, 0, 0, 0, { tall: true, inSolid: true }); x.rim(22, r - 0.7, (s, i) => { s.put(i % 3 ? 'bridge_rail' : 'lantern', 0, 0, 0, { onLane: false }); }, 0.34); } },
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('bridge_rail', side * (half + 0.2), 0, Math.PI / 2, { inSolid: true }); else if (i % 4 === 1 && side > 0) s.put('lantern', half - 0.2, 0); },
    rims: [[SOLID.cliff, ['rock', 'driftwood'], 0.22]], crumbs: grey,
  },
};
