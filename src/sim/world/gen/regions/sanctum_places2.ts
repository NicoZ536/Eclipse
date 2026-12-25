/** Versunkenes Heiligtum, freie Aufträge: Perlengrotte, trockene Zisterne, gesunkenes Schiff, Pilgersteg, Bildergalerie, Unterkirche. */
import { exact } from '../../../../core/exact';
import { sdBox, sdCircle } from '../canvas';
import type { Stage } from '../stage';
import { CAM, F, G, between, bits, fillAll, hall, hem, hull, join, lay, line, linkOf, mass, minus, moat, oct, oval, rect, round, wreath, yonder, type Bit, type Place, type Shape } from './sanctum_own';

const HALF = Math.PI / 2, FLAT = { collide: 0 } as const;
/** Riesenmuschel: offene Schale mit leuchtendem Kern */
const clam = (x: number, z: number, s = 1): Bit[] => [['giant_clam', x, z, 0, 1.5 * s], ['shells', x + 1.7 * s, z + 0.9 * s, 0, 1, FLAT]];

// ---------------------------------------------------------------- Die Perlengrotte: Höhlen wie Nieren im Fels, überall offene Muscheln
const grotto = (name: string, form: Shape, mark: [number, number] | undefined, list: Bit[], pond: Shape) => hall(name, form, G.dirt, { rough: 1.6, mark, shape: (x) => lay(x, pond, G.shallow, 1.2), dress: (x) => { bits(x, list); hem(x, 0.9, 3.2, ['coral', 'rock', 'kelp', 'coral', 'shells', 'rock_large'], { keep: 0.8 }); } });
const pearls: Place = {
  green: 0.2, way: { main: G.dirt, half: 3, rough: 1.4, edge: (s, _l, i, side, half) => { if ((i + side) % 3 === 0) s.put(i % 2 ? 'crystal_blue' : 'coral', side * (half - 0.2), 0, 0, { inSolid: true, collide: 0, scale: 0.8 }); } },
  land(c) { fillAll(c, () => F.cliff); for (const [x, z, r] of [[62, 82, 13], [104, 126, 11], [16, 28, 12], [110, 20, 9]] as const) mass(c, sdCircle(x, z, r), { x, z }, r + 4, F.water, 3); },
  rooms: {
    S: grotto('Eingang der Perlengrotte', oval(10, 8.4, 0.3), undefined, [['boat', 5.4, -4, 0.8], ['lantern', -5, -4.6], ['net_rack', -6.6, 0.6, 0.6]], oval(6, 4, 0.4, 5, 4)),
    A: grotto('Gang der Seepocken', oval(10.5, 8, -0.4), undefined, [['anchor', -5, -4.4, 0.4], ['bones', 5, 2]], oval(5, 3, 0, -4, 4)),
    B: grotto('Erste Muschelkammer', join(oval(13, 9.6, 0.7), oval(8, 7, 0, -5, -5)), [2.6, -6.4], [...clam(8.6, -4.6), ...clam(-8, -5.6, 0.9), ...clam(-6, 7, 0.8)], oval(8, 5, 0.7, 5, 5)),
    C: grotto('Zweite Muschelkammer', join(oval(9.6, 13, 0.3), oval(8, 7, 0, 5, -5)), [6, -5.4], [...clam(-6.6, -7.4), ...clam(8.8, 3.4, 0.9), ['ship_rib', -6, 5, 0.6]], oval(5, 8, 0.3, -5, 5)),
    D: grotto('Kristallspalte', oval(10, 8, 0.8), undefined, [['crystal_blue', -4.8, -4.6, 0, 1.5], ['crystal_blue', 4.4, -5, 1, 1.1], ['mushroom_glow', 6, 2]], oval(3, 3, 0, -4, 4)),
    E: grotto('Kammer der Riesenmuschel', join(round(13), oval(9, 8, 0.4, 5, 7)), [-2, -5.6], [['giant_clam', -4.4, -9.4, 0, 2.7, { variant: 0 }], ...clam(8.6, -6.4), ...clam(-10, 1, 0.9), ['crystal_blue', -7.4, -7.6, 0, 1.3], ['crystal_blue', 2.6, -10.8, 1, 1.2], ['skull_pile', 6, 8]], oval(8, 6, 0.4, 4, 6)),
  },
  end(c) { yonder(c, [['giant_clam', 62, 82, 0, 3.4], ['coral', 55, 88, 0, 2, FLAT], ['coral', 70, 76, 1, 1.8, FLAT], ['ship_stern', 102, 124, 0, 1], ['sea_stack', 16, 26], ['mast', 110, 20]]); },
};

// ---------------------------------------------------------------- Die trockene Zisterne: ein Schneckengang zwischen hohen Ringmauern, der auf den Brunnen in der Mitte zuläuft
const tank = (name: string, r: number, mark: [number, number] | undefined, list: Bit[], floor: number = G.stone) => hall(name, round(r), floor, { rough: 0.2, rim: { fill: F.wall, w: 2.6, gaps: 0, all: true }, mark, shape: (x) => { lay(x, round(r * 0.8), G.dirt, 1.6); lay(x, round(r * 0.42), G.tile, 0.3); }, dress: (x) => { bits(x, list); hem(x, 0.9, 4.6, ['pipes', 'urn', null, 'pillar_broken', 'bones', 'urn'], { keep: 0.7 }); } });
const water: Place = {
  green: 0.1, way: { main: G.dirt, inner: G.stone, half: 4, rough: 0.2, edge: (s, _l, i, side, half) => { if (i % 2) s.put(i % 4 === 1 ? 'candles' : 'urn', side * (half - 0.5), 0); } },
  land(c) { fillAll(c, (x, z) => { const d = exact.hypot(x - 64, z - 62), a = exact.atan2(z - 62, x - 64) / (Math.PI * 2), t = (((d / 15 + a) % 1) + 1) % 1; return d > 58 + c.noise(x, z, 9, 45) * 5 ? F.water : t < 0.22 ? F.wall : t < 0.3 ? F.ruin : F.wall; }); },
  rooms: {
    S: tank('Einstieg der Zisterne', 10, undefined, [['stairs', -3, -6.6, 0, 1, { collide: 1 }], ['lantern', 3.4, -7], ['bridge_rail', 6.6, -3, 1]]),
    A: tank('Oberer Ring', 10, undefined, [['pipes', 0, -7.6, 0, 1.2], ['barrel', 6, -4]]),
    B: tank('Becken der Schläfer', 12, [3.4, -6.4], [['bunk', -6, -7, 0.4], ['coffin', 8.8, -3, -0.6], ['bunk', -8.8, -2, 0.9], ['pipes', 7.8, -7.8, -0.5]]),
    C: tank('Mittlerer Ring', 10, undefined, [['gearwork', -1, -7.6, 0, 1], ['chain_pillar', 6, -5]]),
    D: tank('Becken mit dem Riss', 12, [-6, -4.4], [['rubble', 4, -8.6, 0, 1.4], ['rubble', 6.4, -7, 1, 1.2], ['rock_large', 8.8, -3.6, 0, 0.9], ['chain_pillar', -2, -9.4]]),
    E: tank('Grund der Zisterne', 14, [-4.4, -6.6], [['well', 3.4, -9, 0, 1.9], ['statue', -9.4, -7.4, 0.1, 1.5], ['statue', 9.6, -6.4, -0.2, 1.5], ['candles', 0, -10.4], ['pipes', -11.4, 0, 0.8], ['urn', 6, -6.8], ['urn', 6.8, -6]], G.tile),
  },
};

// ---------------------------------------------------------------- Das gesunkene Schiff: vom Strand über die Planke ins Heck, quer durch den Rumpf und am Bug wieder hinaus
const HALFSHIP = 11.5, SHIP = { x: 60, z: 77 }, deck = (z0: number, z1: number, cz: number): Shape => (o) => { const f = hull(45, HALFSHIP, Math.PI)(SHIP), lo = z0 + o.z - cz, hi = z1 + o.z - cz; return (x, z) => Math.max(f(x, z), lo - z, z - hi); };
const cargo = (name: string, z0: number, z1: number, cz: number, mark: [number, number] | undefined, list: Bit[]) => hall(name, deck(z0, z1, cz), G.wood, { rough: 0, mark, shape: (x) => { x.c.paint(sdBox(SHIP.x, SHIP.z, 2.2, 40), x.room, 60, G.dirt, 0.2); }, dress: (x) => { bits(x, list); hem(x, 1.1, 2.4, ['barrel', 'crate', null, 'driftwood', 'kelp', 'sacks'], { keep: 0.6 }); } });
const beach = (name: string, form: Shape, mark: [number, number] | undefined, list: Bit[]) => hall(name, form, G.dirt, { rough: 1.3, mark, dress: (x) => { bits(x, list); hem(x, 1, 3.4, ['driftwood', 'reeds', 'shells', 'rock', 'reeds', 'kelp'], { keep: 0.7 }); } });
const fishers: Place = {
  green: 0.4, way: { main: G.wood, half: 3, rough: 0, halves: { 'B-C': 9, 'C-D': 9, 'S-A': 4.4 } },
  land(c) { fillAll(c, (x, z) => (Math.min(c.w - x, c.h - z) < 8 + c.noise(x, z, 15, 46) * 12 ? F.cliff : F.water)); },
  rooms: {
    S: beach('Strand der Fischer', oval(11, 9, 0.6), undefined, [['boat', -4, -5.4, 1.1], ['net_rack', 4.4, -6.2, -0.3], ['fish_rack', 7.4, -3, -0.5]]),
    A: beach('Lager am Strand', oval(12.6, 11, 0.3), [-1.6, -6.6], [['sail_tent', 6.6, -6.4, -0.2], ['campfire', 6.6, 2.8], ['barrel', -7.6, -4.4], ['barrel', -8.4, -3], ['crate', -7, -6], ['weapon_rack', 9.6, -1.4, -0.6]]),
    B: cargo('Laderaum', 90, 122, 102, [-6.4, -4], [['ship_stern', 0, 16.4, Math.PI * 0.75, 1.5, { inSolid: true, tall: true }], ['mast', 6, -6, 0, 1.15, { variant: 2 }], ['crate', -9, 3, 0.2], ['crate', -8, 4.4, 0.7, 0.9], ['barrel', 9.4, -1], ['barrel', 10, 0.4], ['chain_link', 4.6, 9, 0.5], ['net_rack', 8.4, 6.4, -0.8]]),
    C: cargo('Mitteldeck', 66, 90, 78, undefined, [['mast', -4.6, -4.6, 0.3, 1.2, { variant: 0 }], ['table', 7, -5, 0.4], ['barrel', -11, 3], ['anchor', 10.4, 3, 0.4], ['lantern', -10.4, -4]]),
    D: cargo('Vorderdeck', 34, 66, 54, [5.4, -4.4], [['mast', -5.4, -6, 0, 1, { variant: 1 }], ['crate', -7.6, 2, 0.5], ['gearwork', -8.4, -2, 0.6, 0.8], ['barrel', 9.4, 2], ['skull_pile', -4, 7]]),
    E: beach('Riff vor dem Bug', oval(11, 8.6, 0.2), undefined, [['boat', 5.6, -3.4, 0.9], ['figurehead', -5, -5, 0, 1.4], ['lantern', 0.6, -6.4], ['buoy', 8.4, 2]]),
  },
  end(c) { // Spanten auf beiden Seiten, im hinteren Bild hoch, vorn abgebrochen
    for (let i = 0; i < 18; i++) { const z = 114 - i * 4.4, a = (SHIP.z - z) / 45, w = HALFSHIP * Math.sqrt(Math.max(0, a > 0 ? 1 - a * a * Math.sqrt(Math.sqrt(a)) : 1 - 0.28 * a * a)); if (w < 4) continue; for (const k of [-1, 1]) yonder(c, [['ship_rib', SHIP.x + k * (w + 0.5), z, (k < 0 ? 0 : Math.PI) - CAM, 1.7, { tall: true, variant: i % 3 }], ['bridge_rail', SHIP.x + k * (w - 0.2), z - 2.2, HALF - CAM, 1.2]]); }
    yonder(c, [['figurehead', 60, 29, Math.PI - CAM, 2], ['driftwood', 84, 72, 0.6, 1.4], ['driftwood', 36, 60, 1.6, 1.4], ['buoy', 30, 92, 0, 1.3], ['sea_stack', 22, 34, 0, 1.4], ['sea_stack', 104, 40, 0, 1.2], ['barrel', 88, 90], ['mast', 26, 116, 0.4], ['sea_stack', 118, 66]]);
  },
};

// ---------------------------------------------------------------- Der Pilgersteg: schmale Bohlen über weites Wasser, von Gebetsinsel zu Gebetsinsel
const shrineIsle = (name: string, r: number, mark: [number, number] | undefined, list: Bit[], big = false) => hall(name, oct(r), big ? G.tile : G.wood, { rough: 0, mark, shape: (x) => { if (big) { lay(x, minus(oct(r), oct(r - 1.6)), G.stone, 0); lay(x, minus(oct(r * 0.6), oct(r * 0.6 - 0.8)), G.shallow, 0); } }, dress: (x) => { bits(x, list); hem(x, 0.7, 3.6, ['candles', 'bridge_rail', 'urn', null], { keep: 0.7, rot: CAM }); } });
const pilgrims: Place = {
  green: 0, way: { main: G.wood, half: 2.4, rough: 0, edge: (s: Stage, _l, i, side, half) => { s.put(i % 2 ? 'mooring' : 'lantern', side * (half + 0.1), 0, 0, { inSolid: true, collide: 0 }); } },
  land(c) { fillAll(c, () => F.water); },
  rooms: {
    S: shrineIsle('Anfang des Pilgerstegs', 10, undefined, [['arch', -5.6, -5.6, 0, 1.3], ['bell_rope', 3, -7]], true),
    A: shrineIsle('Insel der Ersten Bitte', 11.5, [-3.4, -6.4], [['statue', 4.4, -8.4, 0, 1.4], ['altar', 7, -4.8, -0.3], ['banner', -7.6, -5]], true),
    B: shrineIsle('Rastplatz der Pilger', 8.5, undefined, [['garden_bench', -4.4, -4.6, 0.2], ['garden_bench', 4, -5.4, -0.2], ['barrel', 6, 1]]),
    C: shrineIsle('Insel der Zweiten Bitte', 11.5, [5.6, -5.4], [['statue', -5.4, -7.6, 0, 1.4], ['altar', -7.8, -3.6, 0.4], ['banner', 1, -9]], true),
    D: shrineIsle('Rastplatz im Wind', 8.5, undefined, [['garden_bench', -4.8, -4, 0.3], ['sail_tent', 3.8, -4.8, -0.2, 0.8]]),
    E: shrineIsle('Insel der Dritten Bitte', 11.5, [-6, -5], [['statue_giant', 5.4, -9.8, 0, 0.9, { inSolid: true }], ['candle_wall', 1, -8.4], ['altar', 8.4, -3, -0.5]], true),
    F: shrineIsle('Ende des Pilgerstegs', 10, undefined, [['sun_gate', -4.6, -5.6, 0, 1], ['brazier', 5.6, -4.6], ['brazier', -7.8, 1]], true),
  },
  end(c) { yonder(c, [['statue_giant', 28, 40, 0.3, 1.3], ['statue_giant', 104, 90, -0.2, 1.2], ['coral', 34, 44, 0, 1.6, FLAT], ['coral', 98, 94, 0, 1.6, FLAT], ['pillar', 72, 118], ['pillar_broken', 80, 114], ['pillar', 88, 118], ['arch', 126, 112, 0.4, 1.4], ['pillar_broken', 20, 78], ['pillar', 14, 70], ['arch_broken', 52, 24, 0.2, 1.4], ['buoy', 132, 84, 0, 1.2]]); },
};

// ---------------------------------------------------------------- Die Bildergalerie: lange Gänge im rechten Winkel, an der hinteren Wand Bild neben Bild
const gallery = (name: string, hw: number, hd: number, mark: [number, number] | undefined, list: Bit[]) => hall(name, rect(hw, hd), G.tile, { rough: 0, rim: { fill: F.wall, w: 2.6, gaps: 0, all: true }, mark, shape: (x) => { lay(x, rect(hw - 1.6, hd - 1.6), G.wood, 0); lay(x, rect(hw - 5, hd - 5), G.tile, 0); }, dress: (x) => { line(x, -hw + 3, -hd + 0.9, hw - 3, -hd + 1.1, 3.3, ['easel', 'chalk_wall', 'easel', 'candles'], { scale: 1.5 }); line(x, -hw + 0.9, -hd + 4, -hw + 0.9, hd - 3, 3.6, ['easel', 'chalk_wall', 'easel'], { face: HALF, scale: 1.5 }); bits(x, list); } });
const painters: Place = {
  green: 0, way: { main: G.wood, inner: G.tile, half: 5, rough: 0 },
  land(c) { fillAll(c, (x, z) => (Math.min(x, z, c.w - x, c.h - z) < 5 + c.noise(x, z, 8, 47) * 5 ? F.water : F.wall)); for (const [x, z, w, d] of [[53, 70, 16, 24], [106, 26, 9, 9], [60, 112, 24, 4]] as const) mass(c, sdBox(x, z, w, d), { x, z }, 40, F.ruin, 1); },
  rooms: {
    S: gallery('Eingang der Galerie', 9, 10, undefined, [['statue', 6, -6.6, 0, 1.2], ['lantern', -6.4, 4]]),
    A: gallery('Saal der Seestücke', 10, 14, [4.6, -7], [['easel', -5, -9.4, 0.1, 1.2], ['easel', 7.4, 1.6, -0.6, 1.2], ['table', -6, 5, 0.6], ['crate', 7.4, 8]]),
    B: gallery('Saal der Stifter', 15, 9, undefined, [['statue', -4, -5.6, 0, 1.3], ['statue', 4.4, -5.6, 0, 1.3], ['garden_bench', 9.4, -2, -0.4]]),
    C: gallery('Saal der Ritter', 10, 14, [-4.8, -5.6], [['statue', 6.6, -9.4, -0.1, 1.5], ['weapon_rack', 7.6, -4, -0.6], ['banner', 1, -11.8], ['easel', -6.6, 4, 0.6, 1.2]]),
    D: gallery('Saal der Letzten Sonne', 14, 11, [4.4, -5.8], [['easel', -5, -7.4, 0.1, 1.3], ['easel', -8.8, -4.4, 0.3, 1.3], ['table', 9.6, -6, -0.3], ['crate', 10.8, 3], ['sundial', -9.6, 4.4]]),
    E: gallery('Ausgang der Galerie', 10, 11, undefined, [['statue_broken', -5, -7.4, 0.1, 1.3], ['brazier', 6.6, -7], ['brazier', -7.4, 5]]),
  },
  end(c, p) { // Bilder und Läufer auch in den Gängen
    for (const [a, b] of [['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'E'], ['S', 'A']] as const) { const way = between(c, linkOf(p, a, b)); for (let i = 1; i < way.length - 1; i += 3) { const u = way[i - 1]!, v = way[i + 1]!, rot = exact.atan2(v.x - u.x, v.z - u.z), nx = exact.cos(rot), nz = -exact.sin(rot), k = nx + nz < 0 ? 1 : -1; c.prop(i % 2 ? 'easel' : 'chalk_wall', way[i]!.x + nx * 4 * k, way[i]!.z + nz * 4 * k, { rot: exact.atan2(-nx * k, -nz * k), scale: 1.45 }); } }
  },
};

// ---------------------------------------------------------------- Die Unterkirche: ein Kleeblatt aus drei runden Grabkapellen um den Beinhauskern
const apsis = (name: string, r: number, mark: [number, number], list: Bit[], turn: number) => hall(name, round(r), G.stone, { rough: 0.2, rim: { fill: F.wall, w: 3.2, gaps: 0.02, all: true }, mark, shape: (x) => { lay(x, minus(round(r - 1), round(r - 3.4)), G.shallow, 0.4); lay(x, round(r * 0.46), G.corrupted, 0.8); }, dress: (x) => { bits(x, list); wreath(x, r - 1.9, 14, ['coffin', 'candles', 'coffin', 'pillar'], { off: turn, gap: 0.45, inward: true }); } });
const altars: Place = {
  green: 0.2, way: { main: G.stone, inner: G.tile, half: 3.6, side: G.stone, rough: 0.2, edge: (s, _l, i, side, half) => { s.put(i % 2 ? 'candles' : 'gravestone', side * (half - 0.4), 0, -side * HALF); } },
  land(c, p) { fillAll(c, (x, z) => (c.noise(x, z, 16, 48) > 0.5 ? F.cliff : F.ruin)); moat(c, p, 5, F.wall); },
  rooms: {
    S: hall('Treppe zur Unterkirche', oct(10), G.stone, { rough: 0, rim: { fill: F.wall, w: 2, gaps: 0.2 }, dress: (x) => { bits(x, [['stairs', -4.6, -5.4, 0, 1.2, { collide: 1.2 }], ['lantern', 3, -7.4], ['gravestone', 6.6, -4], ['gravestone', 7.4, -1.6]]); hem(x, 1, 4, ['vines', 'urn', 'pillar_broken']); } }),
    A: hall('Beinhaus', rect(11, 9.4), G.stone, { rough: 0.1, rim: { fill: F.wall, w: 2.4, gaps: 0.05, all: true }, shape: (x) => lay(x, rect(3.4, 10), G.tile, 0.2), dress: (x) => bits(x, [['skull_pile', -8.6, -6.4, 0, 1.3], ['skull_pile', -6, -7.6, 0, 1.2], ['skull_pile', 8.4, -6.8, 0, 1.3], ['bones', 6, -7], ['coffin', -9, 1, HALF], ['coffin', 9, 2, HALF], ['candles', -4.4, -7.6], ['candles', 5, -8]]) }),
    B: apsis('Kapelle der Brut', 14, [-3.4, -7], [['statue', 4.4, -9.4, 0, 1.5], ['coral', -8.6, -5, 0, 1.6]], 0.2),
    C: apsis('Kapelle der Schlafenden', 15, [4.4, -7], [['statue_giant', -4.6, -13.4, 0, 1, { inSolid: true }], ['coral', 9.6, -5.4, 0, 1.6]], 0.5),
    D: apsis('Kapelle des Strudels', 14, [-6.4, -4.8], [['statue', 1, -10, 0, 1.5], ['coral', -2.4, -9.4, 0, 1.5], ['anchor', 8, -5.6, -0.4]], 0.35),
    E: hall('Ausgang am Wasser', oct(10), G.shallow, { rough: 0.2, rim: { fill: F.wall, w: 1.8, gaps: 0.4 }, shape: (x) => lay(x, round(5), G.stone, 0.6), dress: (x) => { bits(x, [['boat', 5.6, -3, 1], ['brazier', -4.6, -6], ['banner_torn', 1, -7.6]]); hem(x, 1, 3.6, ['reeds', 'coral', 'pillar_broken']); } }),
    G: hall('Kammer der Totengräber', round(8.5), G.moss, { rough: 0.3, rim: { fill: F.wall, w: 2.4, gaps: 0, all: true }, dress: (x) => { bits(x, [['weapon_rack', -4.6, -4.4, 0.4], ['coffin', 4.4, -4.8, -0.3]]); hem(x, 1, 3.6, ['skull_pile', 'urn', 'candles', 'bones']); } }),
  },
};
export const FREE1: Record<string, Place> = { q_sanctum_pearls: pearls, q_sanctum_water: water, q_sanctum_fishers: fishers, q_sanctum_pilgrims: pilgrims, q_sanctum_painters: painters, q_sanctum_altars: altars };
