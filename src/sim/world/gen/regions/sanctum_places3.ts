/** Versunkenes Heiligtum, freie Aufträge: Blaue Kluft, Fährkai, Kanzel des Lügners, Muschelbank, Gezeitenrad, Landzunge. */
import { exact } from '../../../../core/exact';
import { TAU } from '../../../../core/math';
import { ground, off, things } from './wasser_kit';
import { sdCircle, sdEllipse } from '../canvas';
import { CAM, F, G, bits, fillAll, hall, hem, join, lay, mass, minus, oct, oval, rect, round, row, wreath, yard, yonder, type Bit, type Place, type Shape } from './sanctum_own';

const HALF = Math.PI / 2, FLAT = { collide: 0 } as const;

// ---------------------------------------------------------------- Die Blaue Kluft: eine Schlucht wie ein Blitz, daneben gähnt der Riss, überall Kristalle
const cleft = (name: string, form: Shape, soil: string, list: string, mark?: [number, number]) => yard(name, form, G.stone, soil, list, { rough: 1.2, mark, dress: (x) => hem(x, 0.9, 4, ['rock', 'crystal_blue', 'rock_large', null, 'rock'], { keep: 0.7, scale: 0.8, light: false }) });
const crystals: Place = {
  green: 0, way: { main: G.stone, inner: G.shallow, half: 3.6, rough: 1.2, edge: (s, _l, i, side, half) => { if ((i + side) % 3 === 0) s.put('crystal_blue', side * (half + 1), 0, 0, { inSolid: true, scale: 1.2 + (i % 2) * 0.8 }); } },
  land(c, p) { fillAll(c, () => F.cliff); for (const l of p.links) for (const q of l.pts) mass(c, sdCircle(q.x + 9, q.z - 9, 5), { x: q.x + 9, z: q.z - 9 }, 8, F.void, 1.6); },
  rooms: {
    S: cleft('Rand der Kluft', oval(12, 10, 0.7), 'Do -5 3 4 3|So 7.6 -2 2.6 2.6', '@camp -5 5.6|@arms 4.6 6|crystal_blue 8.6 2 0 1.6|lantern -1.6 6|@cargo -7.6 0'),
    A: cleft('Kammer der Zapfen', join(oval(14, 11, -0.5), oval(8, 8, 0, 3, -4)), 'Vo -8.4 -1 2.8 3.2|So 6.8 -3 3.4 2.4|Bc 0 0 3.6 3.2', '~crystal_blue 0 0 0 4|@gems -5.4 6|~crystal_blue -9.6 2.4 0 2.6|@gems 8 4|frozen_traveler 7 -.4 .3|~crystal_blue -8 -3 1 1.4', [1.4, 5]),
    B: cleft('Enge der Kluft', oval(10.6, 8.6, 0.6), 'So 0 5.6 3.4 1.8', 'frozen_traveler -4.4 5 .2|@gems 5 5|crystal_blue -7 1 1 1.4|rock_large 7 0 0 .8'),
    // Wer hier stehen blieb, steht noch immer. Alle blicken in dieselbe Richtung
    C: cleft('Kammer der Gefrorenen', join(oval(13, 11.4, 0.4), oval(8, 7, 0, -6, -3)), 'So 0 6 7 2.4|Vo 8.8 -1 2.8 3', 'frozen_traveler -3 6.4 0|frozen_traveler 0 7 .1|frozen_traveler 3 6.4 -.1|frozen_traveler 6 5.4 -.2|@gems -8 3.4|~crystal_blue 9.4 2 1 2.2|crystal_blue -8.8 -1.4 2 1.2', [-4, 3.4]),
    D: cleft('Tiefe der Kluft', oval(10.6, 8.8, -0.4), 'Vo -7 0 2.4 2.4|So 5.6 -2 2.6 2', '@gems 5.4 4.6|~crystal_blue -7.4 1.4 0 2|skull_pile 7.6 1|bones 3 6.4'),
    E: cleft('Herz der Kluft', join(round(13), oval(8, 7, 0, 5, 5)), 'Sr 0 0 9.4 6.6|T 0 -8 2 3', '~crystal_blue -5.6 7 0 3.2|~crystal_blue 5.4 7.4 1 2.8|~crystal_blue -9.6 1.4 1 2.2|~crystal_blue 9.6 1 2 2.2|~ice_spire 0 9 0 1.2|crystal_blue -8 -3 0 1.2|rock_large 9 -3.6', [0, 5]),
    F: cleft('Ausstieg der Kluft', oval(11, 10, 0.3), 'To 0 0 4', '~arch 0 8 0 1.4|brazier -4.4 5.6|brazier 4.4 5.6|rune_stone -7 2 .3 1.3|@gems 7.6 2'),
  },
  end(c) { for (const [x, z, s] of [[86, 28, 3.6], [28, 60, 3], [112, 70, 3.4], [58, 98, 2.8], [98, 112, 3.2], [140, 78, 3], [44, 16, 2.6]] as const) yonder(c, [['crystal_blue', x, z, x, s], ['crystal_blue', x + 3, z + 2, z, s * 0.6, { light: false }], ['rock_large', x - 3, z + 1, 0, 1.2]]); },
};

// ---------------------------------------------------------------- Der Fährkai: ein langer Bohlenweg am Strom, dahinter die Häuser der Fährleute, zuletzt das Floß im Wasser
const quay = (name: string, form: Shape, mark: [number, number] | undefined, soil: string, list: string) => yard(name, form, G.wood, soil, list, { rough: 0, mark, dress: (x) => { hem(x, 0.7, 5, ['barrel', 'mooring', null, 'lantern', 'crate'], { keep: 0.6 }); } });
const ferryman: Place = {
  green: 0.35, way: { main: G.wood, half: 5, side: G.moss, rough: 0, halves: { 'C-D': 2.6 } },
  land(c, p) { const way = p.links.filter((l) => l.kind === 'main' && l.b !== p.byKey.D).flatMap((l) => l.pts); fillAll(c, (x, z) => { let d = Infinity, side = 0; for (let i = 0; i < way.length; i += 3) { const q = way[i]!, e = exact.hypot(q.x - x, q.z - z); if (e < d) { d = e; side = x - q.x + (z - q.z); } } return x > 108 || side > 0 ? F.water : d < 10 ? F.ruin : c.noise(x, z, 14, 49) > 0.45 ? F.forest : F.ruin; }); },
  rooms: {
    S: quay('Stufen zum Fährkai', oct(11), undefined, 'P 0 6 5 3.4', '~arch 0 8.4 0 1.4|@fish -5.6 5|mooring 8.4 1|mooring 8 -2|@cargo 5.6 5|lantern -3 4.4'),
    A: quay('Fassplatz', rect(14, 11, 0.5), [-1, 5], 'Mo -8 4 3 2.4|B 8.4 -2.4 2.8 2.7', '~stilt_hut -8 7 .1 .9|cask 5 6.6 -.2|cask 8 5 -.4 .9|barrel 5 3.6|barrel 6.2 3.2|barrel 5.4 2.4|fish_rack -8 1 .5|cart -8 -2.6 .8|~boat 8.4 -2.4 1.4 .9'),
    B: quay('Wartehalle der Reisenden', rect(13, 10, 0.3), undefined, 'T 0 0 6 3|Bc 0 0 3.4 2.8', '~boat 0 0 .6 1.6|@camp -3 6.4|garden_bench 3 6 0|garden_bench 6 5 -.3|garden_bench -6.6 3 .5|bell_rope 8 2.4|@cargo 7 -2|laundry -7.4 0 .9'),
    // Eine Winde, eine Kette, ein Boot: Mehr brauchte der Fährmann nie
    C: quay('Anleger der Fähre', rect(13.4, 11.4, -0.3), [-1.6, 5], 'B 7.6 -1 3.4 3.4', '~smoke_hut -5 8.4 0 .9|gearwork 5.6 6 -.3 1.1|~boat 7.6 -1 .5 1.2|chain_link 8 3.8 .4 .8|mooring 3.6 1.4|@fish -6.6 3|firewood -8 0 .8'),
    D: hall('Das Floß des Fährmanns', rect(15, 13, 0, 1.6), G.wood, { rough: 0, mark: off(-1, 6.4), dress: (x) => { things(x, 'mast -6 5.4 0 1.2|lantern 5.4 7|lantern -9 1|skull_pile 8.4 2.4|chain_link -7.6 -2 .4|@cargo 6.6 -3|cage 8.8 -1'); for (const [a, b, c1, d] of [[-14, 12.4, 14, 12.4], [14.4, -11, 14.4, 11]] as const) row(x.c, { x: x.room.x + a, z: x.room.z + b }, { x: x.room.x + c1, z: x.room.z + d }, 3.4, ['bridge_rail'], { face: a < 0 ? 0 : HALF, onLane: true }); } }),
    G: yard('Haus der Fährleute', rect(9.4, 8.6, 0.4), G.moss, 'W 0 5 5 2.6|Do 0 -1 3 3', 'stilt_hut -1 7 0 .85|firewood 5.4 4|lantern 3.4 3|@fish -6 1.4|barrel 6.6 0|~reeds -6 -3', { rough: 0.4 }),
  },
  end(c) { yonder(c, [['stilt_hut', 66, 34, 0.2, 1], ['stilt_hut', 20, 66, 0.3, 1.1], ['smoke_hut', 60, 24], ['boat', 116, 82, 0.4, 1.3], ['boat', 78, 96, 1.4, 1.2], ['buoy', 104, 100, 0, 1.3], ['buoy', 58, 108], ['mooring', 118, 48], ['mooring', 150, 66], ['sea_stack', 140, 104], ['kelp', 90, 84, 0, 1.4, FLAT], ['jetty', 62, 96, 0.6]]); },
};

// ---------------------------------------------------------------- Die Kanzel des Lügners: ein Halbrund aus Bänken, danach die Gruft, in der er sich versteckt
const pews = (r0: number, rows: number): Bit[] => { const out: Bit[] = []; for (let k = 0; k < rows; k++) { const r = r0 + k * 2.6, n = Math.round(r * 0.9); for (let i = 0; i <= n; i++) { const a = CAM - 1.15 + (2.3 * i) / n; if (Math.abs(a - CAM) < 0.18) continue; out.push(['garden_bench', exact.sin(a) * r, exact.cos(a) * r, a - CAM + Math.PI, 0.95]); } } return out; };
const vault = (name: string, form: Shape, mark: [number, number] | undefined, soil: string, list: string) => yard(name, form, G.stone, soil, list, { rough: 0.2, rim: { fill: F.wall, w: 2.8, gaps: 0.05, all: true }, mark, dress: (x) => { hem(x, 1, 4.6, ['pillar_broken', 'candles', 'urn', 'vines', null], { keep: 0.65 }); } });
const liar: Place = {
  green: 0.3, way: { main: G.stone, inner: G.tile, half: 3.8, side: G.moss, rough: 0.3 },
  land(c) { fillAll(c, (x, z) => { const d = exact.hypot(x - 80, z - 106); return d < 27 && x + z > 170 ? F.ruin : x > 70 && z > 60 ? F.water : F.wall; }); mass(c, sdEllipse(104, 74, 22, 9, 0.4), { x: 104, z: 74 }, 30, F.water, 2); },
  rooms: {
    S: vault('Pforte der Gläubigen', oct(11), undefined, 'T 0 0 3 9|Mo -7.4 0 2.4 3.4', '@kings 0 7|banner -5.4 4.6|banner 5.4 4.6|@green -7 1|table 7 1.4 -.6|urn 8 -.6'),
    A: hall('Kanzel über den Bänken', round(16.5), G.stone, { rough: 0.2, rim: { fill: F.wall, w: 2, gaps: 0.3 }, mark: off(-1, 6), shape: (x) => { for (const r of [15, 12.4, 9.8]) lay(x, minus(round(r), round(r - 1.1)), G.moss, 0); lay(x, round(6.6), G.tile, 0.2); ground(x, 'C 0 7.6 5 2'); },
      dress: (x) => { things(x, 'stairs 2.6 8.4 0 1.2|lectern -4.4 6 0 1.5|banner -6.4 7|banner 6.4 7|brazier -7.6 4|brazier 7.6 4|statue -9.4 1 .3 1.5|statue 9.4 1 -.3 1.5'); bits(x, [ ...pews(8.6, 3)]); } }),
    B: vault('Gang der Beichte', rect(12, 10), undefined, 'To 0 0 4|C 0 6.4 6 1.4', 'candle_wall 0 7.4|bookshelf -4 7|bookshelf 4 7|garden_bench -6.4 2 .8|garden_bench 6.4 2 -.8|urn -7 -2|candles 6.8 -2'),
    // Drei Masken, drei Gesichter, dieselbe Lüge
    C: vault('Kammer der Drei Masken', rect(13, 12.4, 0, 4), [0, 4.4], 'To 0 0 5|Bo 8 -2 2.8 2.7|Bo -8 -2 2.8 2.7', 'statue -5.4 6.4 .1 1.6|statue 0 8 0 1.7|statue 5.4 6.4 -.1 1.6|table 8 3 -.5|candles -2.6 6.6|candles 2.6 6.6|~coral -8 -2'),
    D: vault('Gruft des falschen Priesters', join(round(14), rect(9, 6, 0, 0, 7, 0)), [-2, 4.6], 'To 0 0 5|C 0 6.6 6 2|Vo 8.8 -1 2.8 3|Bc 0 2.1 3.4 3', '~statue 0 2.1 0 2.4|@altar 2.6 7.4|coffin -5.4 6 .3|coffin -8 3.4 .6|coffin -8.8 0 .9|statue_broken 7 5.4 -.2 1.4|@cargo -7 -4|~chain_pillar 9 2.6 0 1.1|skull_pile 6.6 3'),
    G: vault('Opferstock', round(9.4), undefined, 'To 0 0 3.4|Bo 6.2 0 2.7 2.7', 'table -1 5.8 .1|urn -3 6|urn 1.4 6.4|urn -4 5.4|crate -6 2 .3|~coral 6.2 0'),
  },
};

// ---------------------------------------------------------------- Die Muschelbank: eine einzige weite Bucht mit Prielen und Sandbänken, kaum ein Weg, nur Fläche
const sands = (name: string, form: Shape, mark: [number, number] | undefined, soil: string, list: string) => yard(name, form, G.dirt, soil, list, { rough: 2.4, mark, dress: (x) => { hem(x, 1.2, 4, ['shells', 'reeds', 'driftwood', 'rock', 'kelp', 'coral'], { keep: 0.75 }); } });
const shell: Place = {
  green: 0.45, way: { main: G.dirt, side: G.shallow, half: 11, rough: 2.4, halves: { 'S-A': 7, 'B-C': 7 } },
  land(c) { fillAll(c, (x, z) => (c.noise(x, z, 20, 50) > 0.68 ? F.cliff : F.water)); },
  rooms: {
    S: sands('Rand der Muschelbank', oval(12.4, 11, 0.4), undefined, 'So 7 -1 4 3|So -6 5 3 1.6', 'boat 7 -.6 .8|anchor -5 1 .4|@fish -4 7|driftwood 4 5.4 .4|shells -7 -2|@clams 6 5'),
    // Unter den Rippen eines alten Riesen haben sich die Muscheln eingerichtet
    A: sands('Mulde des Muschelriesen', oval(17, 14.4, 0.4), [-1, 6.4], 'So -9.4 -2 3.4 3.6|So 7 -4 5 3', 'giant_ribs 7 6 .3 1.7|@clams -6.6 6|@clams 8 0|~kelp -9.4 -2 0 1.4|skull_pile 4 8|giant_clam 6 -4 0 1.2|shells -5 -5'),
    B: sands('Priel der Krebse', oval(18, 15.4, -0.3), [2, 6], 'So 10 1 3.4 3|So -9 0 3 4|Bc 0 2.7 4.4 3.6', '~giant_clam 0 2.7 0 2.4|@clams -6 7|@clams 7 6.4|sea_stack -10.4 4 0 1.1|ship_rib 10 5 .5|ship_rib 12 3.6 .5 .9|giant_clam -9 -1 .4 1.3|~kelp 10 1 0 1.4|driftwood -4 -6'),
    C: sands('Rinne am Riff', oval(17, 15.4, 0.2), [-3, 5.6], 'So -10 5 3.6 3.4|So 10.6 2 3.2 4|So 0 -7 6 2.4', '@clams 3 7.6|~sea_stack -10 6 0 1.3|~coral 10 5 0 2|~mast 10.6 0 .4 1|@reef -7 3|giant_clam 7 2 -.3 1.4|shells -5 -4'),
    G: sands('Sandbank der Möwen', oval(10.4, 9, 0.3), undefined, 'So 0 5.4 3.4 2', '@ruin -5 4|bones 3 6|rock_large 6.4 2|driftwood -5.4 -2|shells 2 -5'),
    H: sands('Sandbank der Austern', oval(10.4, 9, -0.3), undefined, 'So -4 4 3.4 2.4', '@clams -4 4.6|fish_rack 4.4 5 -.3|barrel 6.4 3|@reef 6.4 -1'),
  },
  end(c) { yonder(c, [['giant_ribs', 26, 40, 0.6, 2.2], ['sea_stack', 80, 24, 0, 1.6], ['sea_stack', 74, 108, 0, 1.4], ['sea_stack', 132, 96, 0, 1.6], ['ship_stern', 120, 106, 0.4, 1.1], ['coral', 30, 112, 0, 2, FLAT], ['coral', 146, 22, 0, 2, FLAT]]); },
};

// ---------------------------------------------------------------- Das Gezeitenrad: ein großer steinerner Reif im seichten Wasser, durch dessen Speichen und Nabe der Weg führt
const WHEEL = { x: 78, z: 74 };
const visit: Place = {
  green: 0.3, way: { main: G.tile, side: G.stone, half: 3.4, rough: 0, edge: (s, _l, i, side, half) => { s.put(i % 2 ? 'rune_stone' : 'candles', side * (half + 0.4), 0, -side * HALF, { inSolid: true, scale: 0.9 }); } },
  land(c) { fillAll(c, (x, z) => (Math.min(x, z, c.w - x, c.h - z) < 4 + c.noise(x, z, 12, 51) * 7 ? F.cliff : F.water)); },
  rooms: {
    S: hall('Ufer am Gezeitenrad', oct(10), G.moss, { rough: 0.4, dress: (x) => { ground(x, 'Po 0 0 4|So -7 -1 2.6 2|Do 4 5 3.4 1.8'); things(x, '@camp -4 5|table 4 5 -.2|book_pile 5.8 4.4|lectern 2.4 5.6|@reef 7 1|statue_broken -7 2 .3 1.3|@cargo -6 -3'); hem(x, 1, 3.6, ['reeds', 'fern', 'rock', 'vines']); } }),
    A: hall('Stunde der Ebbe', round(12), G.stone, { rough: 0.1, mark: off(-1.4, 5), shape: (x) => { lay(x, minus(round(12), round(10.6)), G.tile, 0); ground(x, 'Pr 0 0 8.4 6.2|To 0 0 4|Bo 7.4 -1 2.7 3'); }, dress: (x) => { things(x, 'obelisk 4 6.6 0 1.5|lectern -6 5 .3|book_pile -7.4 4|@reef -7 -1|~kelp 7.4 -1'); wreath(x, 10.4, 12, ['rune_stone', null], { scale: 1.2 }); } }),
    B: hall('Nabe des Gezeitenrads', round(13), G.tile, { rough: 0, mark: off(3, 4.4), shape: (x) => { ground(x, 'Sr 0 0 12.2 10.4|Sr 0 0 8.2 6.4|T 0 0 2 12|Tx 0 0 13 2|Tx 0 0 2 13'); }, dress: (x) => { things(x, 'monolith -3 6.6 0 1.6|crystal_blue -6 5.4 0 1.3|chain_pillar 6.4 5.6|chain_pillar -8.4 2|crystal_blue 8.4 1.4 1 1.2'); wreath(x, 11.4, 16, ['rune_stone', 'candles'], { scale: 1.1 }); } }),
    C: hall('Stunde der Flut', round(12), G.shallow, { rough: 0.1, mark: off(-1, 5), shape: (x) => { lay(x, minus(round(12), round(10.6)), G.tile, 0); ground(x, 'Po 0 0 5.6|T 0 -8 1.6 4'); }, dress: (x) => { things(x, 'obelisk 5 6.6 0 1.6|@reef -6.4 5|coral 8 1 0 1.5|coral -8.4 0 1 1.2|~giant_clam 7 -3 0 1.2'); wreath(x, 10.4, 12, ['rune_stone', null], { scale: 1.2, off: 0.2 }); } }),
    D: hall('Stunde der Heimkehr', round(11), G.stone, { rough: 0.1, core: 3.4, shape: (x) => { lay(x, minus(round(11), round(9.8)), G.tile, 0); ground(x, 'To 0 0 4.4|Mo -6.6 0 2 3|Bc 0 2.1 3.4 3'); }, dress: (x) => { things(x, '~arch_broken 0 2.1 0 1.5|arch 0 7 0 1.4|brazier -4 5.4|brazier 4 5.4|garden_bench -7 1 .8|sundial 6 2'); wreath(x, 9.4, 10, ['rune_stone', null]); } }),
    G: hall('Stunde der Stille', round(8.5), G.stone, { rough: 0.1, shape: (x) => { lay(x, minus(round(8.5), round(7.4)), G.tile, 0); ground(x, 'Mo 0 0 5 4'); }, dress: (x) => { things(x, 'statue -3 5.4 0 1.4|garden_bench 3 5 -.2|candles -5 2'); wreath(x, 7, 9, ['rune_stone', 'urn']); } }),
  },
  end(c) { // der Reif selbst, vom Wasser überspült
    for (let i = 0; i < 44; i++) { const a = (i / 44) * TAU, r = 46, x = WHEEL.x + exact.sin(a) * r, z = WHEEL.z + exact.cos(a) * r; if (!c.solid[c.idx(x, z)]) continue; yonder(c, [[i % 4 === 0 ? 'pillar' : i % 4 === 2 ? 'pillar_broken' : 'rune_stone', x, z, 0, i % 4 ? 1.1 : 1.4]]); }
    for (const a of [0.8, 2.4, 3.9, 5.5]) for (let r = 18; r < 44; r += 6) yonder(c, [['pillar_broken', WHEEL.x + exact.sin(a) * r, WHEEL.z + exact.cos(a) * r, 0, 1]]);
  },
};

// ---------------------------------------------------------------- Die Landzunge: ein schmaler Haken aus Sand im offenen Wasser, an der Spitze die große Feuerschale
const spit = (name: string, form: Shape, mark: [number, number] | undefined, soil: string, list: string) => yard(name, form, G.dirt, soil, list, { rough: 1.4, mark, dress: (x) => { hem(x, 1, 3.6, ['reeds', 'driftwood', 'rock', 'reeds', 'shells'], { keep: 0.8 }); } });
const boat: Place = {
  green: 0.5, way: { main: G.dirt, half: 3.6, rough: 1.2, edge: (s, _l, i, side, half) => { if ((i + side) % 2) s.put('reeds', side * (half + 0.4), 0, 0, { inSolid: true }); } },
  land(c) { fillAll(c, (x, z) => (x < 7 + c.noise(x, z, 12, 52) * 9 ? F.cliff : F.water)); },
  rooms: {
    S: spit('Ansatz der Landzunge', oval(11.6, 10, 0.5), undefined, 'Mo 0 0 6 5|W -4 6 3.4 1.8', 'stilt_hut -4 7.4 .1 .85|@fish 4 5.6|boat 7 1 .5|lantern -.6 5|woodpile -7.4 1.4 .8'),
    A: spit('Lagerplatz im Schilf', oval(12.6, 10.4, 0.1), [1.4, 5], 'Mo 0 -1 7 5|So -8 -2 2.6 2', 'smoke_hut -4 7 .1 .9|firewood 5 5.4 -.3|firewood 7 4 -.5|@camp 6 1.4|~reeds -8 -2|fish_rack -7 3 .5'),
    B: spit('Schmale Stelle', oval(10.4, 8, 0), undefined, 'So 0 5 4 1.6|Mo 0 -1 4 3', 'ship_rib -4.4 5 .3|ship_rib -2.6 6 .3 .9|buoy 5.4 4|driftwood 6 0 .6|@reef -7 0'),
    // Das Heck steckt im Sand, im Fenster brennt noch Licht
    C: spit('Wrack am Haken', oval(10.4, 12.4, 0.2), [-2, 4.4], 'So 5 3 4 3|Mo -5 -2 3 3', '~ship_stern 4.4 7.6 -.1 .9|@cargo -5.6 4.6|firewood 7 1 -.7|barrel 7.6 -1|driftwood -6 0 .8|lantern -3 6.4'),
    D: hall('Feuerplatz an der Spitze', round(16), G.dirt, { rough: 1, mark: [0, -1], shape: (x) => { lay(x, round(12.4), G.stone, 0.8); lay(x, minus(round(9.4), round(8)), G.moss, 0.3); lay(x, round(3.6), G.tile, 0.2); }, dress: (x) => { things(x, 'mast -7 7 .2 1.1|garden_bench -7.6 3 .5|garden_bench 7.6 3 -.5|firewood 5 8 -.1|@cargo -9 -1|mooring 11 -5|mooring 8.6 -8'); wreath(x, 11.6, 14, ['rock_large', 'rune_stone', null], { scale: 0.8, gap: 0.45 }); hem(x, 1, 4, ['reeds', 'rock', 'driftwood'], { keep: 0.6 }); } }),
  },
  end(c) { yonder(c, [['jetty', 122, 104, HALF - CAM, 1.2], ['jetty', 122, 108.6, HALF - CAM, 1.2], ['boat', 130, 106, 0.6, 1.4], ['buoy', 60, 70, 0, 1.4], ['buoy', 82, 60], ['sea_stack', 30, 92, 0, 1.5], ['sea_stack', 48, 112, 0, 1.2], ['buoy', 136, 26], ['pillar', 40, 64], ['pillar_broken', 46, 68], ['arch_broken', 62, 96, 0.3, 1.4]]); },
};
export const FREE2: Record<string, Place> = { q_sanctum_crystals: crystals, q_sanctum_ferryman: ferryman, q_sanctum_liar: liar, q_sanctum_shell: shell, q_sanctum_visit: visit, q_sanctum_boat: boat };
