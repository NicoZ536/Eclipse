/** Versunkenes Heiligtum, Abschnitte des Türen-Kapitels: Badeviertel, zugefrorener Hafen, Heizkeller, klingende Höhlen. Vor den Türen bleibt die hintere Wand frei. */
import { sdCircle, sdEllipse } from '../canvas';
import { F, G, bits, fillAll, hall, hem, join, lay, mass, oct, oval, rect, round, thaw, yonder, type Bit, type Place, type Shape } from './sanctum_own';

const FLAT = { collide: 0 } as const;
type Marks = [number, number] | undefined;

// ---------------------------------------------------------------- Badeviertel: gekachelte Becken, von Säulen gesäumt, dazwischen flaches warmes Wasser
const basin = (name: string, form: Shape, pool: Shape, mark: Marks, list: Bit[]) => hall(name, form, G.tile, { rim: { fill: F.wall, w: 2, gaps: 0.3 }, rough: 0.2, mark, shape: (x) => { lay(x, pool, G.shallow, 0.5); }, dress: (x) => { bits(x, list); hem(x, 0.9, 4, ['pillar', null, 'urn', 'pillar_broken', null], { keep: 0.8 }); } });
const bath: Place = {
  green: 0.3, way: { main: G.tile, inner: G.stone, half: 3.6, rough: 0.1, edge: (s, _l, i, side, half) => { if (i % 2 === 0) s.put('pillar', side * (half - 0.2), 0); else if (i % 5 === 1 && side > 0) s.put('pipes', half + 0.2, 0, 1.57); } },
  land(c) { fillAll(c, (x, z) => (c.noise(x, z, 13, 61) > 0.52 ? F.water : F.ruin)); mass(c, sdEllipse(92, 72, 20, 12), { x: 92, z: 72 }, 24, F.water, 1.4); },
  rooms: {
    S: hall('Der Umkleidehof', oct(10), G.tile, { rim: { fill: F.wall, w: 2 }, dress: (x) => { bits(x, [['garden_bench', -4, -7], ['garden_bench', 2, -7.6], ['urn', 6, -6], ['laundry', -7.4, 0, 0.5], ['lantern', 7.4, 1]]); } }),
    A: basin('Das Flutbecken', rect(14, 11.6, 0, 3), oval(9, 6), [-4, -6.6], [['statue', -10.6, -7, 0.2], ['statue', 7, -8.6], ['pipes', 11, -4, -0.6], ['bath_tub', 11.4, 3, 0.3]]),
    B: basin('Der Dampfgang', rect(9.6, 9, 0, 2), oval(4, 6), undefined, [['pipes', -6, -6.6], ['pipes', 5, -7], ['barrel', 8, 1]]),
    C: basin('Saal der tausend Rohre', join(round(12), rect(8, 13)), round(5), [4, -7.4], [['pipes', -8, -6, 0.6], ['pipes', -4, -10.4], ['pipes', 9.4, -3, -0.8], ['bath_tub', -9.6, 2], ['gearwork', 9.6, 4, -0.8], ['urn', -4, 11]]),
    D: basin('Das kalte Tauchbecken', rect(10, 10.6, 0.3, 3), oval(6, 4, 0.3), undefined, [['bath_tub', -6.6, -5, 0.4], ['statue_broken', 5, -8], ['rubble', 7.6, 4]]),
    E: basin('Die Heizstube', oct(13.4), oval(3, 8, 0.6, 7, 3), [-3, -7.4], [['bath_stove', -9.4, -6, 0.4], ['firewood', -10.6, -1, 0.4], ['firewood', 3.6, -10], ['pipes', 9, -7, -0.5], ['barrel', -8, 7]]),
    X: hall('Vor dem Badehaus', rect(13.6, 12, 0, 3), G.tile, { rim: { fill: F.wall, w: 2.6, all: true }, dress: (x) => { bits(x, [['garden_bench', -10, 6, 0.6], ['garden_bench', 9.6, 6, -0.6], ['laundry', 10.6, 0, -0.9], ['urn', -11.4, 1], ['bath_tub', 2, 9.4, 0.2]]); } }),
  },
  end(c) { yonder(c, [['pillar', 86, 70, 0, 1.4], ['pillar_broken', 98, 74, 0, 1.4], ['statue', 92, 66, 0, 1.5], ['pillar', 24, 28], ['pillar_broken', 20, 100, 0, 1.3], ['statue', 158, 112, 0, 1.3]]); thaw(c); },
};

// ---------------------------------------------------------------- Zugefrorener Hafen: Eis bis zum Rand, darin festgefrorene Boote und Masten, Stege aus Bohlen
const floe = (name: string, form: Shape, mark: Marks, list: Bit[], wood?: Shape) => hall(name, form, G.ice, { rough: 1, mark, shape: (x) => { if (wood) lay(x, wood, G.wood, 0); }, dress: (x) => { bits(x, list); hem(x, 0.9, 4.2, ['ice_spire', 'mooring', null, 'snow_drift', 'rock'], { keep: 0.7, scale: 0.8 }); } });
const boathouse: Place = {
  green: 0.1, way: { main: G.wood, half: 3.2, rough: 0, edge: (s, _l, i, side, half) => { if (i % 2 === 0) s.put('mooring', side * (half + 0.1), 0); else if (i % 4 === 1 && side > 0) s.put('lantern', half - 0.4, 0); } },
  land(c) { fillAll(c, (x, z) => (x + z < 58 || c.noise(x, z, 16, 67) > 0.66 ? F.cliff : F.water)); },
  rooms: {
    S: floe('Die Fischertreppe', oval(10, 9), undefined, [['net_rack', -5, -5.6, 0.2], ['fish_rack', 3, -6.6], ['boat', -6.6, 2, 0.8], ['barrel', 6.6, -3]], rect(6, 6)),
    A: floe('Das Strudelloch', round(13), [-4, -7.4], [['boat_wreck', 8.4, -7, 0.6], ['mast', -9.6, -4, 0, 1.1], ['net_rack', 10.6, 2, -0.8], ['crate', -9, 5]], rect(4, 13, 0, 0, -9, 0)),
    B: floe('Der Räucherplatz', rect(10, 9.4, 0.4, 3), undefined, [['smoke_hut', -4, -6.6, 0.1, 0.9], ['fish_rack', 5, -5.6, -0.4], ['barrel', 8, 2]], rect(8, 5, 0.4)),
    C: floe('Zwischen den Booten', join(oval(13, 10.6, -0.4), round(8, -3, 5)), [3, -7], [['boat', -8.6, -4, 0.7, 1.2], ['boat_wreck', 9, -4.6, -0.5], ['ship_rib', -10.6, 2, 0.3, 0.8], ['mooring', 0, 10]], undefined),
    D: floe('Die Netzflicker', rect(10.6, 9.6, -0.3, 3), undefined, [['net_rack', -6, -5.6, 0.4], ['net_rack', 0, -7.6], ['stilt_hut', 6.6, -5, -0.4, 0.8], ['nets', -8, 2]], rect(9, 4, -0.3)),
    E: floe('An der Zugbrücke', oval(13, 12), [4, -7.6], [['gearwork', -4, -9.4, 0.1, 1.1], ['mast', 9.6, -5, 0, 1.2], ['chain_link', -9.6, -3, 0.6], ['boat', -9, 5, 1], ['anchor', 9.6, 5, -0.4]], rect(12, 4, -1.2)),
    X: hall('Vor dem Bootshaus', oct(13.6), G.ice, { rough: 0.6, rim: { fill: F.cliff, w: 2.6, all: true }, shape: (x) => { lay(x, rect(11, 4, 0, 0, 0, -6), G.wood, 0); }, dress: (x) => { bits(x, [['boat_wreck', 9.4, 5, -0.6, 1.1], ['net_rack', -10, 5, 0.8], ['mooring', 11.6, -1], ['barrel', -11, 0], ['snow_drift', 3, 10.4, 0.2]]); } }),
  },
  end(c) { yonder(c, [['boat_wreck', 96, 116, 0.5, 1.5], ['mast', 100, 112, 0, 1.6], ['boat', 122, 84, 1.2, 1.4], ['ice_spire', 72, 52, 0, 2.2], ['ice_spire', 78, 56, 1, 1.7], ['buoy', 128, 116, 0, 1.4], ['buoy', 84, 30], ['ship_stern', 118, 18, 0.6, 1.2], ['ice_spire', 160, 34, 0, 2]]); },
};

// ---------------------------------------------------------------- Heizkeller: niedrige runde Kammern, Rohre an jeder Wand, in der Mitte der zweite Badeofen
const vault = (name: string, form: Shape, mark: Marks, list: Bit[], pool?: Shape) => hall(name, form, G.stone, { rim: { fill: F.wall, w: 3, all: true }, rough: 0.1, mark, shape: (x) => { if (pool) lay(x, pool, G.shallow, 0.4); }, dress: (x) => { bits(x, list); hem(x, 0.8, 3.6, ['pipes', null, 'barrel', 'firewood', null], { keep: 0.75 }); } });
const stove: Place = {
  green: 0, way: { main: G.stone, inner: G.tile, half: 3.4, side: G.dirt, rough: 0, edge: (s, _l, i, side, half) => { if (i % 2 === 0) s.put('pipes', side * half, 0, 1.57); else if (i % 4 === 1 && side > 0) s.put('torch', half - 0.2, 0); } },
  land(c) { fillAll(c, () => F.cliff); mass(c, sdCircle(66, 82, 14), { x: 66, z: 82 }, 20, F.water, 1.6); },
  rooms: {
    S: vault('Die Kohlenrutsche', round(10), undefined, [['coal_heap', -5, -5.4, 0, 0.9], ['cart', 5.6, -5, -0.5, 0.9], ['lantern', -8, 2]]),
    A: vault('Kammer der Podeste', oct(12.6), [-3.6, -6.8], [['gearwork', 7, -8, -0.3], ['crate', 10, -2, 0.4], ['crate', 9.4, 3, 0.9]], oval(9, 6)),
    K: vault('Vergessene Vorratskammer', round(8.4), undefined, [['firewood', -3, -5], ['urn', 2, -6], ['crate', 5.4, -3]]),
    B: vault('Der heiße Gang', rect(8.6, 10, 0, 2), undefined, [['bath_stove', -4, -7.4, 0.1, 0.8], ['barrel', 6.6, -4]]),
    C: vault('Das Holzlager', rect(12.6, 11.6, 0, 3), [4, -7.4], [['woodpile', -6, -8.6, 0.1], ['woodpile', -10, -3, 1.2], ['log', 10, 2, 0.4, 0.9], ['barrel', 9.6, -5]], oval(4, 7, 0, 5, 3)),
    E: vault('Der große Badeofen', round(15), [0, -6.4], [['pipes', -9, -9.4, 0.6, 1.3], ['pipes', 9, -9.4, -0.6, 1.3], ['bath_tub', -12, 0, 0.6], ['bath_tub', 12, 1, -0.6], ['bath_tub', -9, 8, 0.4]]),
  },
  end(c) { yonder(c, [['pillar_broken', 62, 78, 0, 1.4], ['pipes', 70, 84, 0.4, 1.5]]); thaw(c); },
};

// ---------------------------------------------------------------- Klingende Höhlen: rund gewaschene Hallen, hohe Zapfen, Muscheln an den Wänden
/** `pools`: Tümpel als [x, z, Breite, Tiefe, Drehung] im Raum; jede Halle hat ihren eigenen Wasserstand */
const cave = (name: string, form: Shape, mark: Marks, pools: [number, number, number, number, number?][], list: Bit[]) => hall(name, form, G.sand, { rough: 1.4, mark, shape: (x) => { for (const [px, pz, w, d, turn] of pools) lay(x, oval(w, d, turn ?? 0, px, pz), G.shallow, 1.2); }, dress: (x) => { bits(x, list); hem(x, 1, 3.6, ['rock', 'shells', 'coral', null, 'rock_large', 'reeds'], { keep: 0.7, scale: 0.85 }); } });
const couriers: Place = {
  green: 0.2, way: { main: G.sand, inner: G.stone, half: 3.2, rough: 1.2, edge: (s, _l, i, side, half) => { if ((i + side) % 3 === 0) s.put('shells', side * (half + 0.6), 0, 0, { inSolid: true }); else if (i % 4 === 2) s.put('rock', side * (half + 0.4), 0); } },
  land(c) { fillAll(c, () => F.cliff); mass(c, sdEllipse(76, 68, 24, 15, 0.3), { x: 76, z: 68 }, 30, F.void, 2); },
  rooms: {
    S: cave('Eingang der Höhlen', oval(10, 9), undefined, [], [['tent', -4.6, -5, 0.3, 0.9], ['lantern', 3, -6], ['crate', 6.4, -3.6]]),
    A: cave('Halle am Strudel', oval(14, 11.6, 0.2), [-5, -6.6], [[1, 1, 7.4, 5, 0.5]], [['giant_clam', 6, -8, -0.2], ['obelisk', -10.6, -3, 0, 1.1], ['obelisk', 11, -1, 0, 0.9], ['coral', 9, 6]]),
    B: cave('Das Echoloch', oval(9.4, 10, -0.4), undefined, [[4.4, 3.4, 3, 3.6, 0.3]], [['obelisk', -5, -6, 0, 0.9], ['bones', 4, -5]]),
    C: cave('Halle der langen Zapfen', join(oval(12, 13), round(7, 6, -5)), [3.4, -8], [[-6, 5.6, 4, 2.6, 0.4], [6.4, 3, 2.2, 3, 0], [-1, -3, 1.8, 1.4, 0]], [['drop_hammer', -7.6, -7, 0.4, 1], ['obelisk', -10.4, 1, 0, 1.2], ['obelisk', 11, -6, 0, 1], ['kelp', 8, 7, 0, 1, FLAT]]),
    E: cave('Die singende Grotte', round(13), [-3, -7.4], [[0, 6.4, 9.4, 3.2, 0]], [['bell_frame', 5.6, -9.4, 0, 0.8], ['giant_clam', -9.6, -4, 0.5], ['coral', 10.6, 0, 0, 1.3], ['obelisk', -8, 8, 0, 0.7]]),
    X: cave('Der helle Ausgang', oval(12.6, 10.6), undefined, [[-6.6, 4.6, 3, 2, 0.6]], [['arch_broken', 0, -9, 0, 1.2], ['brazier', -6, -7], ['brazier', 6, -7], ['sail_tent', 9, 2, -0.6, 0.9]]),
  },
  end(c) { yonder(c, [['obelisk', 72, 66, 0, 1.8], ['obelisk', 84, 72, 0, 1.4], ['crystal_blue', 78, 62, 0, 2]]); thaw(c); },
};

export const DOOR_PLACES: Record<string, Place> = { q_doors_bath: bath, q_doors_boathouse: boathouse, q_doors_stove: stove, q_doors_couriers: couriers };
