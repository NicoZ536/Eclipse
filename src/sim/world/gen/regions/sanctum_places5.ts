/** Versunkenes Heiligtum, Nachschub: Kapellengarten, Saal der Wasserorgel, Pilgerherberge, Garten der Wunschbrunnen, Tempelküche, Salzgärten, Sternenkuppel, Alte Einfahrt. */
import { exact } from '../../../../core/exact';
import { TAU } from '../../../../core/math';
import { sdBox, sdCircle, sdEllipse } from '../canvas';
import type { RoomCtx } from '../stage';
import { F, G, between, bits, fillAll, hall, hem, join, lay, linkOf, mass, minus, moat, oct, oval, rect, round, row, steps, yonder, type Bit, type Place, type Shape } from './sanctum_own';

const HALF = Math.PI / 2, FLAT = { collide: 0 } as const;

// ---------------------------------------------------------------- Der Kapellengarten: ein Rundgang wie ein Herz durch verwilderte Beete, in der Mitte der Teich mit der kleinen Kapelle
const bower = (name: string, form: Shape, mark: [number, number] | undefined, list: Bit[], path: Shape = round(5)) => hall(name, form, G.moss, { rough: 0.9, mark, shape: (x) => { lay(x, path, G.tile, 0.5); }, dress: (x) => { bits(x, list); hem(x, 1, 2.6, ['flower_bed', 'bush', 'flower_bed', null, 'fern', 'urn'], { keep: 0.8 }); } });
const wedding: Place = {
  green: 0.35, way: { main: G.moss, inner: G.tile, half: 3.8, rough: 0.7, edge: (s, _l, i, side, half) => { s.put(i % 3 === 0 ? 'lantern' : 'flower_bed', side * (half - 0.2), 0, 0, { inSolid: true }); } },
  land(c, p) { fillAll(c, (x, z) => (c.noise(x, z, 13, 61) > 0.36 ? F.forest : F.ruin)); mass(c, sdEllipse(74, 91, 21, 17), { x: 74, z: 91 }, 28, F.water, 1.6); mass(c, sdCircle(74, 20, 12), { x: 74, z: 20 }, 16, F.water, 3); moat(c, p, 1.5, F.forest); },
  rooms: {
    S: bower('Gartenpforte', oct(10), undefined, [['arch', -4.6, -5.4, 0, 1.3], ['lantern', 3.6, -7], ['cart', 7, -2, -0.6, 0.9]]),
    A: bower('Laubengang der Gäste', oval(12, 10.4, 0.5), undefined, [['garden_bench', -5.4, -5.6, 0.3], ['garden_bench', 1.4, -8, 0], ['urn', 6, -5.6]]),
    B: bower('Rosenrondell', round(12.6), [-4.6, -6.2], [['statue', 3.4, -9, 0, 1.3], ['garden_bench', 8.6, -5, -0.5], ['garden_bench', -9.6, 0.4, 0.8]], minus(round(8.6), round(5.4))),
    C: bower('Baum der Versprechen', round(10.6), undefined, [['apple_tree', -4.4, -4.6, 0, 1.3], ['garden_bench', 3.4, -6.2, -0.1], ['sundial', 6.4, -1]]),
    D: bower('Festtafel im Garten', join(round(11.6), rect(9, 6, 0, 0, 0, -5)), [6.4, -5.6], [['long_table', -4.6, -7, 0], ['garden_bench', -4.6, -9.6, 0], ['garden_bench', -8.8, -3.4, 0.7], ['barrel', 1.2, -9.4], ['barrel', 2.4, -10]], oval(8, 5.4)),
    E: bower('Garten des Küsters', join(round(12), oval(8, 7, 0, 4, -4)), [-4.6, -6.4], [['gravestone', 3.6, -9.4], ['gravestone', 6, -8.4], ['gravestone', 8.4, -7], ['bell_frame', 10.4, -1.6, -0.6, 0.9], ['lantern', 0.4, -9.8]]),
    F: hall('Der Traualtar', join(round(13), rect(8, 6, 0, 0, 0, -8)), G.moss, { rough: 0.5, shape: (x) => { lay(x, round(9.6), G.tile, 0.3); lay(x, minus(round(7.6), round(6.2)), G.moss, 0.2); lay(x, rect(3, 6, 0, 0, 0, -9), G.tile, 0.1); }, dress: (x) => { bits(x, [['altar', 0, -11.4, 0, 1.4], ['arch', 0, -9, 0, 1.6], ['candles', -2.6, -11.6], ['candles', 2.6, -11.6], ['garden_bench', -8.4, -5, 0.6], ['garden_bench', 7, -6.4, -0.5]]); hem(x, 1, 2.6, ['flower_bed', 'lantern', 'flower_bed', 'bush'], { keep: 0.8 }); } }),
  },
  end(c) { yonder(c, [['house_ruin', 74, 86, 0, 1.2], ['bell_tower', 80, 92, 0, 0.7], ['statue', 63, 95, 0.2, 1.3], ['coral', 84, 101, 0, 1.4, FLAT], ['reeds', 62, 86], ['reeds', 88, 86], ['tree_giant', 22, 24, 0, 1.1], ['tree_giant', 128, 24, 0, 1.1], ['tree_giant', 120, 112, 0, 1.2], ['tree_giant', 20, 124, 0, 1]]); },
};

// ---------------------------------------------------------------- Der Saal der Wasserorgel: Kammer hinter Kammer, jede höher und breiter; an der Rückwand wachsen die Pfeifen mit
/** Reihe aus Orgelpfeifen: niedrig, hoch, niedrig wie an einem Prospekt */
const pipework = (x: RoomCtx, half: number, back: number, size: number) => { const n = Math.max(5, Math.round((half * 2) / 2.2)); for (let i = 0; i < n; i++) { const t = (i / (n - 1)) * 2 - 1, k = 1 - Math.abs(t); if (x.exits.some((e) => exact.cos(e - Math.PI) > 0.93) && Math.abs(t) < 0.45) continue; bits(x, [['pillar', t * (half - 1.4), -back + 1.1, 0, size * (0.62 + 0.5 * k)]]); } };
const chest = (name: string, hw: number, hd: number, size: number, mark: [number, number] | undefined, list: Bit[]) => hall(name, rect(hw, hd, 0, 2), G.tile, { rough: 0, rim: { fill: F.wall, w: 2.6, gaps: 0.02, all: true }, mark,
  shape: (x) => { lay(x, rect(hw, 2.2, 0, 0, 0, hd - 2.4), G.shallow, 0.1); lay(x, rect(hw - 2.4, hd - 5.4), G.wood, 0); lay(x, rect(hw, 2.4), G.tile, 0); }, dress: (x) => { pipework(x, hw, hd, size); bits(x, list); } });
const organ: Place = {
  green: 0, way: { main: G.tile, half: 4.2, side: G.wood, rough: 0 },
  land(c) { fillAll(c, (x, z) => { const d = Math.abs(z - 56), n = c.noise(x, z, 8, 62); return d < 14 + x * 0.09 ? F.wall : d < 21 + x * 0.1 + n * 3 ? F.water : n > 0.5 ? F.cliff : F.ruin; }); },
  rooms: {
    S: hall('Windfang der Orgel', oct(10), G.stone, { rough: 0, rim: { fill: F.wall, w: 2, gaps: 0.2 }, dress: (x) => { bits(x, [['pipes', -4.6, -6, 0.2], ['lantern', 2, -7.6], ['lectern', 5.6, -5, -0.3]]); hem(x, 1, 5, ['vines', 'urn', null, 'pillar_broken']); } }),
    A: chest('Kammer der hohen Töne', 11.6, 9.4, 0.8, [-2.4, -4.4], [['bellows', 8.6, -4.4, -0.5], ['lantern', -9.4, -3], ['crate', 9.4, 6, 0.3]]),
    B: chest('Kammer des Wasserrads', 12, 11.4, 1.05, [4.6, -5.2], [['gearwork', -8, -6, 0.3, 1.2], ['pipes', 9.6, -6.4, -0.4], ['barrel', -10, 5], ['lantern', -4, -7]]),
    C: chest('Kammer der tiefen Töne', 13, 13.4, 1.35, [-5, -6.4], [['pipes', 8.4, -8.6, -0.3, 1.2], ['pipes', 11, -4, -0.8], ['chain_pillar', -11, -6], ['lantern', 3, -9]]),
    D: chest('Spieltisch der Orgel', 11.6, 14.6, 1.55, undefined, [['long_table', 0, -8.6, 0], ['garden_bench', 0, -5.6, Math.PI], ['candles', -3.4, -8.4], ['candles', 3.4, -8.4], ['book_pile', 5.4, -7.6]]),
    E: chest('Der große Prospekt', 13, 16.4, 1.9, undefined, [['statue', -9.6, -10, 0.1, 1.5], ['statue', 9.6, -10, -0.1, 1.5], ['brazier', -6, -9], ['brazier', 6, -9]]),
    G: hall('Bank der Balgtreter', rect(8.4, 7.4), G.wood, { rough: 0, rim: { fill: F.wall, w: 2, gaps: 0.05 }, dress: (x) => bits(x, [['bellows', -5, -4.6, 0.3], ['bellows', 5, -4.6, -0.3], ['garden_bench', 0.6, 5.4, Math.PI], ['barrel', 6.4, 3]]) }),
    H: hall('Notenkammer', rect(8.4, 7.4), G.wood, { rough: 0, rim: { fill: F.wall, w: 2, gaps: 0.05 }, dress: (x) => bits(x, [['bookshelf', -4.6, -5.8, 0], ['bookshelf', 0, -5.8, 0], ['lectern', 5, -4, -0.3], ['book_pile', -6, 2.4], ['candles', 6.4, 1]]) }),
  },
  end(c) { for (let i = 0; i < 9; i++) { const x = 20 + i * 17; for (const k of [-1, 1]) yonder(c, [[i % 3 ? 'pillar' : 'pillar_broken', x, 56 + k * (19 + x * 0.09), 0, 0.9 + i * 0.12]]); } yonder(c, [['gearwork', 52, 80, 0, 1.6], ['gearwork', 112, 88, 0, 1.6], ['coral', 96, 26, 0, 1.5, FLAT], ['coral', 40, 34, 0, 1.3, FLAT]]); },
};

// ---------------------------------------------------------------- Die Pilgerherberge: ein langer Flur mit Kammern, dahinter Waschküche und Trockenplatz
const beds = (x: RoomCtx, hw: number, hd: number, n: number) => { for (let i = 0; i < n; i++) bits(x, [['bunk', -hw + 2.6 + (i * (hw * 2 - 5.2)) / Math.max(1, n - 1), -hd + 2, 0]]); };
const lodge = (name: string, hw: number, hd: number, mark: [number, number] | undefined, bunks: number, list: Bit[], rug: Shape = rect(hw - 5, hd - 5)) => hall(name, rect(hw, hd), G.wood, { rough: 0, rim: { fill: F.wall, w: 2.2, gaps: 0.05 }, mark, shape: (x) => lay(x, rug, G.tile, 0), dress: (x) => { if (bunks) beds(x, hw, hd, bunks); bits(x, list); hem(x, 1, 6, ['crate', null, 'urn', 'lantern', null], { keep: 0.6 }); } });
const blankets: Place = {
  green: 0.3, way: { main: G.wood, half: 4.4, side: G.wood, rough: 0, halves: { 'D-E': 5 } },
  land(c, p) { fillAll(c, (x, z) => { const n = c.noise(x, z, 12, 63); return z < 50 + n * 8 && x < 112 ? (n > 0.5 ? F.forest : F.water) : z > 128 - n * 6 || x < 5 + n * 5 ? F.water : F.ruin; }); moat(c, p, 3, F.wall); mass(c, sdBox(136, 36, 19, 18), { x: 136, z: 36 }, 32, F.ruin, 1.5); },
  rooms: {
    S: hall('Vorhof der Herberge', oct(10), G.stone, { rough: 0.2, rim: { fill: F.wall, w: 1.8, gaps: 0.4 }, dress: (x) => { bits(x, [['well', -5, -4.6, 0, 1], ['lantern', 2.4, -7.4], ['garden_bench', 5.6, -5.6, -0.3]]); hem(x, 1, 4.6, ['reeds', 'urn', null, 'vines']); } }),
    A: lodge('Stube des Herbergsvaters', 13, 10.4, [-5.4, -5], 0, [['hearth', 3.4, -8, 0], ['table', 9, -5.4, -0.4], ['long_table', -9, 5, HALF], ['sacks', -10.4, -7, 0.4], ['weapon_rack', 10.6, 4, -HALF]]),
    B: lodge('Flur der müden Füße', 10.6, 9, undefined, 0, [['garden_bench', -4, -7.2, 0], ['garden_bench', 4, -7.2, 0], ['laundry', 8, 4, HALF]]),
    C: lodge('Schlafsaal der Pilger', 13, 11.6, [5.4, -4.4], 5, [['bunk', -10.4, 5, HALF], ['bunk', 10.4, 6, -HALF], ['candles', -6.4, -5.6]]),
    D: lodge('Waschküche', 12, 11.4, [-5, -4.6], 0, [['bath_tub', 3.4, -8.4, 0], ['bath_tub', 7.4, -7.4, -0.3], ['pipes', -1.4, -9.8, 0], ['bath_stove', -9.6, -7.4, 0.4], ['barrel', 9.8, 2], ['barrel', 9.4, 4]], oval(6, 4, 0, 5, 4)),
    E: hall('Trockenplatz', join(rect(14, 12.4, 0, 3), rect(8, 14)), G.moss, { rough: 0.6, shape: (x) => lay(x, round(7.6), G.stone, 1.2), dress: (x) => { bits(x, [['cloth_line', -8, -9.4, 0.1, 1.1], ['cloth_line', 0, -11.4, 0, 1.1], ['cloth_line', 8, -9, -0.1, 1.1], ['laundry', -11.4, 0, HALF], ['laundry', 11.4, 2, -HALF], ['bath_tub', -10.6, 6.4, 0.6]]); hem(x, 1, 3.6, ['fern', 'reeds', null, 'bush', 'urn'], { keep: 0.6 }); } }),
    G: lodge('Kammer der Wanderer', 8.6, 8, undefined, 3, [['table', 5, 3.4, -0.5]]), H: lodge('Kammer der Familien', 8.6, 8, undefined, 3, [['child_bed', 5.6, 2.6, -0.6]]), K: lodge('Kammer der Schnarcher', 8, 7.6, undefined, 2, [['crate', -5.6, 3, 0.3]]),
  },
  end(c) { yonder(c, [['cloth_line', 30, 128, 0, 1.2], ['tree_giant', 26, 34, 0, 1.1], ['statue_giant', 62, 30, 0.1, 1.1], ['boat', 96, 34, 0.4, 1.2], ['chimney', 52, 92, 0, 0.9], ['house_ruin', 70, 128], ['house_ruin', 124, 130]]); },
};

// ---------------------------------------------------------------- Der Garten der Wunschbrunnen: runde Terrassen in einer Schlangenlinie, jede mit ihrem Brunnen, dazwischen Stufen und Rinnen
const basin = (name: string, r: number, mark: [number, number] | undefined, list: Bit[]) => hall(name, round(r), G.stone, { rough: 0.15, mark, rim: { fill: F.ruin, w: 1.4, gaps: 0.45 }, shape: (x) => { lay(x, minus(round(r - 1.2), round(r - 3)), G.shallow, 0.1); lay(x, round(r * 0.5), G.tile, 0.1); }, dress: (x) => { bits(x, list); hem(x, 0.8, 3.8, ['flower_bed', 'urn', 'reeds', null, 'candles', 'fern'], { keep: 0.7 }); } });
const wells: Place = {
  green: 0.4, way: { main: G.stone, inner: G.tile, half: 3.6, rough: 0.2, edge: (s, _l, i, side, half) => { s.put(i % 2 ? 'flower_bed' : 'candles', side * (half - 0.2), 0, 0, { inSolid: true }); } },
  land(c, p) { fillAll(c, (x, z) => (c.noise(x, z, 15, 64) > 0.56 ? F.cliff : c.noise(x, z, 9, 65) > 0.55 ? F.forest : F.water)); moat(c, p, 2.4, F.water); },
  rooms: {
    S: basin('Tor zum Brunnengarten', 10, undefined, [['arch', -4.8, -5.4, 0, 1.3], ['rune_stone', 3.4, -7, 0, 1.2]]),
    A: basin('Terrasse der Wartenden', 10.4, undefined, [['garden_bench', -5, -5.4, 0.3], ['garden_bench', 1, -7.4, 0], ['garden_bench', 6, -4.4, -0.6]]),
    B: basin('Brunnen der Gesundheit', 12.6, [-4.4, -6], [['statue', 4, -9.6, 0, 1.4], ['banner_torn', -9.6, -3.4], ['candles', -1, -9.8]]),
    C: basin('Terrasse der Vergesslichen', 10.4, undefined, [['statue_broken', -5, -6, 0.2, 1.3], ['sundial', 5.4, -4.6]]),
    D: basin('Überlaufender Brunnen', 12.6, [5.2, -5.6], [['statue', -5.4, -8.6, 0, 1.4], ['pillar_broken', 0.4, -10.4, 0, 1.2], ['coral', -9.8, -2, 0, 1.3]]),
    E: basin('Brunnen der Heimkehr', 12.6, [-5, -5.6], [['statue', 4.4, -9.2, 0, 1.5], ['garden_bench', 9.6, -3.6, -0.8], ['lantern', 0, -10.4]]),
    F: basin('Gartentor', 11.4, undefined, [['arch', -5.4, -5.8, 0, 1.4], ['brazier', 1, -8.4], ['brazier', -8.8, -0.6], ['cart', 7.4, -4, -0.6, 0.9]]),
  },
  end(c, p) {
    for (const [a, b] of [['S', 'A'], ['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'E'], ['E', 'F']] as const) steps(c, between(c, linkOf(p, a, b)), 2.6, G.stone, G.tile, 1.5);
    yonder(c, [['well', 20, 70, 0, 2], ['well', 120, 48, 0, 1.8], ['statue_giant', 22, 96, 0.1, 1.2], ['statue_giant', 122, 108, -0.1, 1.2], ['arch_broken', 74, 48, 0.2, 1.4], ['pillar', 30, 58], ['pillar_broken', 118, 62], ['tree_giant', 20, 20, 0, 1]]);
  },
};

// ---------------------------------------------------------------- Die Tempelküche: vier große Räume dicht an dicht um den Lichthof, überall Öfen, Tische und Vorräte
const galley = (name: string, hw: number, hd: number, mark: [number, number] | undefined, list: Bit[], mat: Shape, edge: Parameters<typeof hem>[3] = ['sacks', null, 'barrel', 'urn', null, 'crate']) => hall(name, rect(hw, hd, 0, 1.4), G.tile, { rough: 0, rim: { fill: F.wall, w: 2.8, gaps: 0.02, all: true }, mark, shape: (x) => { lay(x, mat, G.wood, 0); }, dress: (x) => { bits(x, list); hem(x, 1.1, 3.4, edge, { keep: 0.65 }); } });
const cook: Place = {
  green: 0.15, way: { main: G.tile, half: 4, side: G.wood, rough: 0 },
  land(c, p) { fillAll(c, (x, z) => (Math.min(x, z, c.w - x, c.h - z) < 6 + c.noise(x, z, 9, 66) * 6 ? F.water : F.ruin)); moat(c, p, 4.4, F.wall); mass(c, sdBox(60, 49.4, 7, 5), { x: 60, z: 49.4 }, 14, F.forest, 0.4); },
  rooms: {
    S: hall('Lieferanteneingang', oct(10), G.stone, { rough: 0.2, rim: { fill: F.wall, w: 2, gaps: 0.3 }, dress: (x) => { bits(x, [['cart', -5.4, -4.6, 0.6], ['lantern', 2, -7.4], ['sacks', 5.6, -5.4, 0.3]]); hem(x, 1, 4.6, ['barrel', 'crate', null, 'reeds']); } }),
    A: galley('Speisesaal der Priester', 14, 11.4, [-4, -6.8], [['long_table', -8, -2.6, HALF], ['long_table', 8, -2.6, HALF], ['garden_bench', -11, -2.6, HALF], ['garden_bench', 11, -2.6, -HALF], ['banner', -3.6, -10], ['banner', 3.6, -10]], rect(4, 11)),
    B: galley('Spülküche', 11.6, 9.6, undefined, [['bath_tub', -5, -7, 0.1], ['bath_tub', -1, -7.4, 0], ['pipes', 4, -8.2, 0], ['table', 8.4, -4, -0.6]], oval(6, 4, 0.2)),
    C: galley('Backstube', 13, 12.6, [4.4, -7.4], [['hearth', -5.4, -10.4, 0, 1.2], ['hearth', -1, -10.6, 0, 1.2], ['flour_sacks', -10.4, -4.4, 0.7], ['flour_sacks', -10.4, -1.4, 0.8], ['long_table', 9.6, -2, HALF], ['firewood', -9.6, 6.4, 0.6]], rect(8, 7)),
    D: galley('Die große Küche', 16, 14.4, [-6, -8.4], [['hearth', 0, -12.4, 0, 1.3], ['hearth', 5, -12.2, 0, 1.3], ['long_table', -11.4, 3, HALF], ['long_table', 11.4, 1, HALF], ['bath_stove', 9.6, -10.6, -0.3, 1.2]], minus(round(10.4), round(7.4)), ['barrel', 'sacks', null, 'table', 'urn', null]),
    G: galley('Vorratskeller', 8.4, 7.4, undefined, [['barrel', -4.4, -5], ['barrel', -2.8, -5.6], ['flour_sacks', 3.4, -4.8, -0.2]], rect(4, 4)),
    H: galley('Kammer der Kellnerin', 8.4, 7.4, undefined, [['bunk', -4, -5.2, 0.1], ['table', 4, -4.6, -0.3]], rect(4, 4)),
  },
  end(c) { yonder(c, [['apple_tree', 60, 49, 0, 1.1], ['chimney', 60, 92, 0, 1.2], ['chimney', 102, 50, 0, 1], ['statue_giant', 106, 112, 0, 1.1], ['fish_rack', 64, 108], ['fish_rack', 74, 112], ['haystack', 16, 46]]); },
};

// ---------------------------------------------------------------- Die Salzgärten: flache weiße Becken wie auf einem Schachbrett, durch niedrige Dämme getrennt
/** Salzbecken: weiße Kruste in Feldern, dazwischen Dämme aus Bohlen */
const pan = (name: string, hw: number, hd: number, mark: [number, number] | undefined, list: Bit[], wet: Shape) => hall(name, rect(hw, hd), G.wood, { rough: 0.1, mark,
  shape: (x) => { for (const a of [-1, 1]) for (const b of [-1, 1]) lay(x, rect((hw - 2.4) / 2, (hd - 2.4) / 2, 0, 0, (a * hw) / 2, (b * hd) / 2), G.ash, 0.3); x.c.each(wet(x.room), x.room, x.room.r * 1.7, 0.8, (i) => { if (!x.c.solid[i] && x.c.ground[i] === G.ash) x.c.ground[i] = G.shallow; }); },
  dress: (x) => { bits(x, list); hem(x, 0.8, 4.4, ['barrel', 'mooring', null, 'sacks', 'crate', null], { keep: 0.6 }); } });
const salt: Place = {
  green: 0.1, way: { main: G.wood, half: 4.2, side: G.wood, rough: 0, edge: (s, _l, i, side, half) => { if (i % 2) s.put('mooring', side * (half + 0.2), 0, 0, { inSolid: true, collide: 0 }); } },
  land(c) { fillAll(c, (x, z) => (Math.min(x, z, c.w - x, c.h - z) < 4 + c.noise(x, z, 11, 67) * 7 ? F.cliff : F.water)); },
  rooms: {
    S: pan('Rand der Salzgärten', 10, 9.4, undefined, [['stilt_hut', -4.6, -6.6, 0.1, 0.85, { inSolid: true }], ['cart', 5, -5, -0.4, 0.9]], oval(3, 3, 0, 5, 5)),
    A: pan('Becken des Salzsieders', 13.6, 12, [-4.4, -5.6], [['smoke_hut', 6.4, -9.6, 0, 0.9, { inSolid: true }], ['barrel', 10.4, -5], ['firewood', -9.6, -7, 0.4]], oval(7, 4, 0.3, 5, 5)),
    B: pan('Becken der Ernte', 12.6, 12, undefined, [['cart', -7.4, -6, 0.6, 0.9], ['sacks', 6.4, -8.6, 0.2], ['sacks', 8.4, -7.6, -0.3]], oval(4, 5, 0, -5, 5)),
    C: pan('Becken der heißen Sole', 13.6, 12, [5, -5.4], [['pipes', -4, -10, 0], ['pipes', -8.4, -9.4, 0.2], ['rock_large', 10.8, -7]], oval(9, 6, 0, -3, 4)),
    D: hall('Die große Salzpfanne', rect(16.4, 15.4, 0, 4), G.wood, { rough: 0.1, mark: [0, -1], shape: (x) => { lay(x, minus(round(13), round(8.4)), G.ash, 0.3); lay(x, round(3.4), G.tile, 0.2); }, dress: (x) => { bits(x, [['smoke_hut', -9, -11.6, 0, 1, { inSolid: true }], ['firewood', 0, -12.4, 0], ['sacks', 6, -11.6, 0], ['sacks', 8.2, -10.8, -0.3], ['barrel', -12.4, 3], ['barrel', -12.2, 4.6], ['cart', 12, -4, -0.8, 0.9]]); hem(x, 0.9, 4.6, ['mooring', 'crate', null, 'lantern'], { keep: 0.6 }); } }),
    G: pan('Becken der Möwen', 9, 8.4, undefined, [['net_rack', -4.6, -5.4, 0.2], ['driftwood', 4, -5]], oval(4, 3, 0, 3, 3)), H: pan('Becken der Kristalle', 9, 8.4, undefined, [['crystal_blue', -4, -5, 0, 1.2], ['crystal_blue', 4.6, -4, 1, 0.9]], oval(4, 3, 0, -3, 3)),
  },
  end(c) { // leere Becken im Wasser, damit das Schachbrett weitergeht
    for (const [x, z] of [[20, 100], [58, 102]] as const) { for (const k of [-1, 1]) { row(c, { x: x - 11, z: z + k * 10 }, { x: x + 11, z: z + k * 10 }, 3.6, ['mooring'], { inSolid: true, collide: 0 }); row(c, { x: x + k * 12, z: z - 8 }, { x: x + k * 12, z: z + 8 }, 3.6, ['mooring'], { inSolid: true, collide: 0 }); } yonder(c, [['boat', x, z, 0.4, 1.1]]); }
    yonder(c, [['sea_stack', 122, 40, 0, 1.2], ['stilt_hut', 122, 70, 0, 0.9], ['buoy', 40, 82, 0, 1.2]]);
  },
};

// ---------------------------------------------------------------- Die Sternenkuppel: ein Umgang um den großen Himmelsglobus, die Wände voller gemalter Sterne
const DOME = { x: 66, z: 60 };
const vaulted = (name: string, r: number, mark: [number, number] | undefined, list: Bit[]) => hall(name, round(r), G.tile, { rough: 0.1, mark, rim: { fill: F.wall, w: 3, gaps: 0.05 }, shape: (x) => { lay(x, round(r - 1.6), G.corrupted, 0); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; lay(x, rect(0.75, r * 0.3, a, 0, exact.sin(a) * r * 0.36, exact.cos(a) * r * 0.36), G.tile, 0); } lay(x, round(r * 0.24), G.tile, 0); }, dress: (x) => { bits(x, list); hem(x, 1.1, 4.6, ['candles', 'pillar', null, 'rune_stone', 'pillar_broken'], { keep: 0.65 }); } });
const stars: Place = {
  green: 0, way: { main: G.tile, inner: G.stone, half: 3.8, rough: 0, edge: (s, _l, i, side, half) => { if (i % 2) s.put(i % 4 === 1 ? 'pillar' : 'candles', side * (half - 0.1), 0, 0, { inSolid: true }); } },
  land(c, p) { fillAll(c, (x, z) => (exact.hypot(x - DOME.x, z - DOME.z) < 56 ? F.wall : c.noise(x, z, 14, 68) > 0.5 ? F.water : F.ruin)); mass(c, sdCircle(DOME.x, DOME.z, 24), DOME, 30, F.void, 0.6); moat(c, p, 2, F.wall); mass(c, sdCircle(DOME.x, DOME.z, 17), DOME, 24, F.void, 0.4); },
  rooms: {
    S: vaulted('Tür zur Sternenkuppel', 10, undefined, [['drafting_table', -5, -5, 0.4], ['book_pile', -2, -7], ['lantern', 3.4, -6.8]]),
    A: vaulted('Saal der Sternscheiben', 12.4, [-3.4, -7], [['obelisk', 5.4, -8, 0, 1.2], ['drafting_table', 9.6, -3, -0.6]]),
    B: vaulted('Nische des Nordsterns', 9.4, undefined, [['statue', -3.6, -5.8, 0, 1.3], ['lectern', 3.4, -5.6, -0.2]]),
    C: vaulted('Saal der Glaskugeln', 12.4, [4.6, -6], [['statue', -5.6, -8, 0, 1.4], ['bookshelf', -9.6, -3.4, 0.7]]),
    D: vaulted('Nische des Abendsterns', 9.4, undefined, [['statue_broken', 4, -5.4, -0.1, 1.3], ['crate', -4.6, -4.8, 0.3]]),
    E: vaulted('Saal der fallenden Sterne', 12.4, [-4.6, -6], [['rubble', 4.4, -8.6, 0, 1.2], ['rubble', 9, -4, 1], ['prop_beam', 6.8, -6.6, -0.2]]),
  },
  end(c) { // der Himmelsglobus über dem Schacht: Ringe aus Glaskugeln und Lichtern
    yonder(c, [['monolith', DOME.x, DOME.z, 0, 2], ['glass_orbs', DOME.x + 5, DOME.z + 4, 0, 1.6], ['glass_orbs', DOME.x - 6, DOME.z + 2, 1, 1.3], ['glass_orbs', DOME.x + 1, DOME.z - 7, 2, 1.4]]); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; yonder(c, [[i % 2 ? 'crystal_blue' : 'sundial', DOME.x + exact.sin(a) * 12.4, DOME.z + exact.cos(a) * 12.4, 0, i % 2 ? 1 : 1.5, { light: i % 5 === 1 ? undefined : false }]]); }
  },
};
// ---------------------------------------------------------------- Die alte Einfahrt: Felsinseln im offenen Wasser, durch Stege verbunden, auf jeder ein Leuchtfeuer
const skerry = (name: string, form: Shape, mark: [number, number] | undefined, list: Bit[], deck?: Shape) => hall(name, form, G.stone, { rough: 1.1, mark, rim: { fill: F.cliff, w: 1.8, gaps: 0.55 }, shape: (x) => { lay(x, oval(6.4, 4.4, 0.4, -3, 4), G.dirt, 1); if (deck) lay(x, deck, G.wood, 0.1); }, dress: (x) => { bits(x, list); hem(x, 0.9, 3.4, ['rock', 'reeds', 'mooring', null, 'driftwood', null], { keep: 0.65 }); } });
const seamarks: Place = {
  green: 0.15, way: { main: G.wood, half: 3.4, side: G.wood, rough: 0, edge: (s, _l, i, side, half) => { if (i % 2) s.put(i % 4 === 1 ? 'lantern' : 'mooring', side * (half + 0.1), 0, 0, { inSolid: true, ...FLAT }); } },
  land(c) { fillAll(c, (x, z) => (c.noise(x, z, 9, 69) > 0.68 ? F.cliff : F.water)); },
  rooms: {
    S: skerry('Landeplatz des Lotsen', round(10), undefined, [['boat', -5, -5.4, 0.4, 1.1], ['net_rack', 2.4, -7.2, 0], ['barrel', 6, -4.6]], rect(4, 6, 0, 0, 0, 3)),
    A: skerry('Klippe des ersten Feuers', oval(13, 11.4, 0.4), [-4.4, -5], [['stilt_hut', 4.4, -9.4, 0, 0.9, { inSolid: true }], ['firewood', -9.4, -4, 0.6], ['fish_rack', 9.4, -2.4, -0.6]], round(4.4, 4.4, 5)),
    B: skerry('Riff der gestrandeten Boote', round(10), undefined, [['boat_wreck', -4, -5.6, 0.3], ['crate', 3, -6.6, 0.3], ['crate', 5.6, -4.4, 0.8, 0.8]]),
    C: skerry('Untiefe des zweiten Feuers', join(round(12.6), oval(8, 7, 0, 5, 4)), [5, -6], [['ship_rib', -6, -8.6, 0.2], ['ship_rib', -9.4, -4.6, 0.5], ['mast', 0, -10.4, 0, 0.9], ['shells', -7, 4, 0, 1.2, FLAT]], round(4.4, -5, 6)),
    E: skerry('Lager des Strandräubers', oval(14, 12.6, -0.2), [-4.6, -6.4], [['sail_tent', 5.4, -8.4, -0.2, 1.1], ['sacks', 9.8, -4.6, 0.3], ['barrel', 11, -1.6], ['anchor', -10.4, -2, 0.4], ['crate', 1.2, -10.4, 0.2]], round(4.4, 4.6, 6.4)),
    F: skerry('Anleger der Heimkehrer', rect(12, 11, 0, 4), undefined, [['bell_frame', -6, -7.4, 0.2, 1], ['garden_bench', 0.4, -8.6, 0], ['lantern', 5, -7.6], ['cart', 8, -3, -0.5, 0.9]], rect(12, 4, 0, 0, 0, 4)),
    G: skerry('Hütte der Netzflicker', round(8.6), undefined, [['net_rack', -4.4, -4.6, 0.2], ['table', 2.4, -5.4, -0.2], ['candles', 4.6, -3]]),
  },
  end(c) { yonder(c, [['sea_stack', 44, 88, 0, 1.3], ['sea_stack', 104, 104, 0, 1.4], ['sea_stack', 92, 22, 0, 1.2], ['sea_stack', 18, 28, 0, 1.5], ['buoy', 106, 46, 0, 1.2], ['buoy', 48, 72, 0, 1.1], ['boat', 146, 52, 0.5, 1.3], ['bell_tower', 142, 104, 0, 0.8]]); },
};
export const FREE4: Record<string, Place> = { q_sanctum_wedding: wedding, q_sanctum_organ: organ, q_sanctum_blankets: blankets, q_sanctum_wells: wells, q_sanctum_cook: cook, q_sanctum_salt: salt, q_sanctum_stars: stars, q_sanctum_seamarks: seamarks };
