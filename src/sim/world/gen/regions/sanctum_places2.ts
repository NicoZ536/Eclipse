/** Versunkenes Heiligtum, freie Aufträge: Perlengrotte, trockene Zisterne, gesunkenes Schiff, Pilgersteg, Bildergalerie, Unterkirche. */
import { exact } from '../../../../core/exact';
import { sdBox, sdCircle } from '../canvas';
import type { Stage } from '../stage';
import { coreOf, ground, off, things } from './wasser_kit';
import { CAM, F, G, between, fillAll, hall, hem, hull, join, lay, line, linkOf, mass, moat, oct, oval, rect, round, wreath, yard, yonder, type Place, type Shape } from './sanctum_own';

const HALF = Math.PI / 2, FLAT = { collide: 0 } as const;
// ---------------------------------------------------------------- Die Perlengrotte: Höhlen wie Nieren im Fels, überall offene Muscheln
const grotto = (name: string, form: Shape, soil: string, list: string, mark?: [number, number]) => yard(name, form, G.dirt, soil, list, { rough: 1.6, mark, dress: (x) => hem(x, 0.9, 4, ['coral', 'rock', 'kelp', 'shells', 'rock_large'], { keep: 0.7 }) });
const pearls: Place = {
  green: 0.2, way: { main: G.dirt, half: 3, rough: 1.4, edge: (s, _l, i, side, half) => { if ((i + side) % 3 === 0) s.put(i % 2 ? 'crystal_blue' : 'coral', side * (half - 0.2), 0, 0, { inSolid: true, collide: 0, scale: 0.8 }); } },
  land(c) { fillAll(c, () => F.cliff); for (const [x, z, r] of [[62, 82, 13], [104, 126, 11], [16, 28, 12], [110, 20, 9]] as const) mass(c, sdCircle(x, z, r), { x, z }, r + 4, F.water, 3); },
  rooms: {
    S: grotto('Eingang der Perlengrotte', oval(11.5, 9.6, 0.3), 'So 8 1 3.4 3.6|Wo -6 2 3 3', '@fish -5.4 5.4|boat 8 1.6 .4|lantern -3 2.4|@reef 4 7|anchor -8.4 -2 .4'),
    A: grotto('Gang der Seepocken', oval(11.4, 9, -0.4), 'Po 0 0 2.6|Bc 0 0 3 2.8', '~anchor 0 0 .4 2.4|@reef -4 5.4|anchor 5.6 4.4 .4|driftwood 6.6 -2 .8|shells -6 -2|mushroom_glow 3 6.2'),
    // Jede Muschel hier ist so groß wie ein Bett, und alle stehen offen
    B: grotto('Erste Muschelkammer', join(oval(13, 10, 0.7), oval(8, 7, 0, -5, -5)), 'Bo 8.4 0 3 3.2|So -6 -2 3.6 2.6|Po 0 0 3.4', '@clams -5.4 6|@clams 5.4 6.6|giant_clam -8.6 -.6 .5 1.4|~kelp 8.4 0 0 1.3|crystal_blue -9.4 4 0 1.4|crystal_blue 1.6 8.4 1 1.2', [1.6, 4.8]),
    C: grotto('Zweite Muschelkammer', join(oval(10, 13, 0.3), oval(8, 7, 0, 5, -5)), 'Bo -8 -1 3 3.6|So 5.6 -4 3.6 2.4|Po 0 0 3.4', '@clams 5.4 5.4|ship_rib -5.4 6 .4|ship_rib -3 7 .4 .9|giant_clam 8.4 .4 -.5 1.3|~kelp -8 -1 0 1.4|crystal_blue -8.8 4.4 0 1.5|shells 6 -4', [0.6, 5]),
    D: grotto('Kristallspalte', oval(11, 9, 0.8), 'So 0 6.6 3 1.6|Co -6.4 -1 2.4 2.4', '@gems -5.4 4.4|@gems 6 3.4|mushroom_glow 4 -4.6|crystal_blue -7.4 -1.4 0 1.2|rock_large 8 -2 0 .8'),
    // Die größte Muschel von allen liegt auf ihrem eigenen Sockel im Wasser
    E: grotto('Kammer der Riesenmuschel', join(round(13.6), oval(9, 8, 0.4, 5, 7)), 'Bo 0 8.4 6.4 2.6|To 0 0 4|So -8.4 -3 3 3.4|So 8.8 -2 2.6 3', '~giant_clam 0 8.2 0 2.7|@gems -8 4.4|@gems 8.4 4.6|giant_clam -8.6 -2.8 .5 1.4|giant_clam 9 -2 -.5 1.3|skull_pile 6 -6|coral -4.6 5.4|coral 4.4 5.2 1', [-3.4, 4]),
  },
  end(c) { yonder(c, [['giant_clam', 62, 82, 0, 3.4], ['coral', 55, 88, 0, 2, FLAT], ['coral', 70, 76, 1, 1.8, FLAT], ['ship_stern', 102, 124, 0, 1], ['sea_stack', 16, 26], ['mast', 110, 20]]); },
};

// ---------------------------------------------------------------- Die trockene Zisterne: ein Schneckengang zwischen hohen Ringmauern, der auf den Brunnen in der Mitte zuläuft
const tank = (name: string, r: number, soil: string, list: string, mark?: [number, number], floor: number = G.stone) => yard(name, round(r), floor, soil, list, { rough: 0.2, rim: { fill: F.wall, w: 2.6, gaps: 0, all: true }, mark, dress: (x) => hem(x, 0.9, 5, ['pipes', 'urn', null, 'pillar_broken', 'bones'], { keep: 0.6 }) });
const water: Place = {
  green: 0.1, way: { main: G.dirt, inner: G.stone, half: 4, rough: 0.2, edge: (s, _l, i, side, half) => { if (i % 2) s.put(i % 4 === 1 ? 'candles' : 'urn', side * (half - 0.5), 0); } },
  land(c) { fillAll(c, (x, z) => { const d = exact.hypot(x - 64, z - 62), a = exact.atan2(z - 62, x - 64) / (Math.PI * 2), t = (((d / 15 + a) % 1) + 1) % 1; return d > 58 + c.noise(x, z, 9, 45) * 5 ? F.water : t < 0.22 ? F.wall : t < 0.3 ? F.ruin : F.wall; }); },
  rooms: {
    S: tank('Einstieg der Zisterne', 11, 'Do 0 0 7 6|To 0 0 3.4', 'stairs -4 6 0 1.1|lantern -1 7|@pumps 5 5.6|bridge_rail -7.4 2 .8|urn 7.6 -1|urn 8.2 0'),
    A: tank('Oberer Ring', 11, 'Do 0 0 8 6|To 0 0 3.6|So 6.6 -3 1.8 1.4|Bc 0 0 3.4 3', '~gearwork 0 0 .2 1.3|@pumps -2 7|barrel 6.4 4|urn 7.4 3|chain_pillar -7.6 2|rubble 7 0 .4'),
    // Der Schlamm ist noch feucht. Wer hier schlief, wollte als Erster am Wasser sein
    B: tank('Becken der Schläfer', 12.4, 'Do 0 0 10 8|To 0 0 4|W -6 5 4 2.4|So 7.4 -3 2.4 2', '@beds -5.4 5.4|bunk -8.8 .6 .9|coffin 8.4 2.4 -.6|@pumps 5.6 7|candles -3.4 2.8|urn 7 -3', [1.2, 5]),
    C: tank('Mittlerer Ring', 11, 'Do 0 0 8 6|To 0 0 3.6', 'gearwork -3 7.2 0 1.15|pipes 1 7.8|chain_pillar 6 5|chain_link 7.4 1 .4 .8|urn -7.4 1|rubble -7 -2'),
    // Hier ist das Wasser hinausgelaufen: Der Riss geht bis in die Tiefe
    D: tank('Becken mit dem Riss', 12.4, 'Do 0 0 10 8|To 0 0 4|Vo 8 1 2.6 3.6', '@ruin 3.4 7.4|~rubble 9.8 4 0 1.2|~chain_pillar 8 5.2 0 1.1|rock_large -8.6 1 0 .9|chain_pillar -4 7.4|bones -7 -3', [-3.4, 4.6]),
    // Der Brunnen am Grund ist das Letzte, was noch Wasser hat
    E: tank('Grund der Zisterne', 14, 'Do 0 0 11 9|To 0 0 5|Bo 0 7.4 4 2.7', '~well 0 7.2 0 1.7|statue -5.6 7 0 1.5|statue 5.6 7 0 1.5|@pumps -9 3|urn 8.4 3.4|urn 9.2 2.6|urn 9 4.4|candles -4.4 4.6|candles 4.4 4.6|skull_pile 9 -2', [-3.6, 2.6], G.stone),
  },
};

// ---------------------------------------------------------------- Das gesunkene Schiff: vom Strand über die Planke ins Heck, quer durch den Rumpf und am Bug wieder hinaus
const HALFSHIP = 11.5, SHIP = { x: 60, z: 77 }, deck = (z0: number, z1: number, cz: number): Shape => (o) => { const f = hull(45, HALFSHIP, Math.PI)(SHIP), lo = z0 + o.z - cz, hi = z1 + o.z - cz; return (x, z) => Math.max(f(x, z), lo - z, z - hi); };
const cargo = (name: string, z0: number, z1: number, cz: number, mark: [number, number] | undefined, soil: string, list: string, stern = false) => hall(name, deck(z0, z1, cz), G.wood, { ...coreOf(soil), rough: 0, mark: mark && off(...mark), shape: (x) => { ground(x, soil); if (stern) x.c.prop('ship_stern', x.room.x, x.room.z + 16.4, { rot: CAM + Math.PI * 0.75, scale: 1.5, inSolid: true, tall: true }); }, dress: (x) => { things(x, list); hem(x, 1.1, 3, ['barrel', 'crate', null, 'driftwood', 'kelp', 'sacks'], { keep: 0.6 }); } });
const beach = (name: string, form: Shape, mark: [number, number] | undefined, soil: string, list: string) => yard(name, form, G.dirt, soil, list, { rough: 1.3, mark, dress: (x) => { hem(x, 1, 3.4, ['driftwood', 'reeds', 'shells', 'rock', 'reeds', 'kelp'], { keep: 0.7 }); } });
const fishers: Place = {
  green: 0.4, way: { main: G.wood, half: 3, rough: 0, halves: { 'B-C': 9, 'C-D': 9, 'S-A': 4.4 } },
  land(c) { fillAll(c, (x, z) => (Math.min(c.w - x, c.h - z) < 8 + c.noise(x, z, 15, 46) * 12 ? F.cliff : F.water)); },
  rooms: {
    S: beach('Strand der Fischer', oval(12, 10, 0.6), undefined, 'S -8 -2 2.6 4', '@fish -3 6|boat -7.6 -1 .4 1.1|@cargo 6 4|lantern 4 6.4|fish_rack 8.4 0 -.5'),
    A: beach('Lager am Strand', oval(13, 11.6, 0.3), [1.4, 5.6], 'Wo -6.4 5 3.6 2.4|So 9 -2 2.4 3', '@camp -6 5.4|@cargo 5.6 6|weapon_rack 8.8 2 -.6|campfire -6 1|driftwood 9 -2 .6|crate -9.6 2 .3'),
    // Durch das Loch im Boden sieht man das Meer; darum herum stapelt sich die Ladung
    B: cargo('Laderaum', 90, 122, 102, [-2, 5], 'Bo 6.6 1.4 2.8 2.7|D -5 -4 3 2', '@cargo -6.6 3|mast 3 6 0 1.15|@cargo 4 -5|chain_link -6 -1.6 .5|cask 7 6 -.4|~driftwood 6.4 1.4 .6|net_rack -4 7.4 .2', true),
    C: cargo('Mitteldeck', 66, 90, 78, undefined, 'S -5.6 -2.4 2.6 1.6', 'mast -3.4 5.4 .3 1.2|table 6 4.4 -.4|barrel 7.6 3|anchor 7 -1.6 .4|lantern -6 3|@cargo -6 .4|bunk 2 7 0'),
    D: cargo('Vorderdeck', 34, 66, 54, [2.6, 5], 'Bo -6.4 -1 2.8 2.7', 'mast -3 6.6 0 1|gearwork 6 6.4 -.3 .9|@cargo 7 1|~driftwood -6.4 -1 .4|skull_pile 6 -5|chain_link -6.4 3 .5 .8'),
    E: beach('Riff vor dem Bug', oval(11.6, 9.4, 0.2), undefined, 'So 7.4 0 3 3|Po 0 0 3', 'figurehead -3.6 5.4 0 1.4|boat 7.4 .4 .5|@reef 3.4 6.6|lantern -.4 6.4|buoy 8 -3.4|shells -7 -1'),
  },
  end(c) { // Spanten auf beiden Seiten, im hinteren Bild hoch, vorn abgebrochen
    for (let i = 0; i < 18; i++) { const z = 114 - i * 4.4, a = (SHIP.z - z) / 45, w = HALFSHIP * Math.sqrt(Math.max(0, a > 0 ? 1 - a * a * Math.sqrt(Math.sqrt(a)) : 1 - 0.28 * a * a)); if (w < 4) continue; for (const k of [-1, 1]) yonder(c, [['ship_rib', SHIP.x + k * (w + 0.5), z, (k < 0 ? 0 : Math.PI) - CAM, 1.7, { tall: true, variant: i % 3 }], ['bridge_rail', SHIP.x + k * (w - 0.2), z - 2.2, HALF - CAM, 1.2]]); }
    yonder(c, [['figurehead', 60, 29, Math.PI - CAM, 2], ['driftwood', 84, 72, 0.6, 1.4], ['driftwood', 36, 60, 1.6, 1.4], ['buoy', 30, 92, 0, 1.3], ['sea_stack', 22, 34, 0, 1.4], ['sea_stack', 104, 40, 0, 1.2], ['barrel', 88, 90], ['mast', 26, 116, 0.4], ['sea_stack', 118, 66]]);
  },
};

// ---------------------------------------------------------------- Der Pilgersteg: schmale Bohlen über weites Wasser, von Gebetsinsel zu Gebetsinsel
const shrineIsle = (name: string, r: number, soil: string, list: string, mark?: [number, number], big = false) => yard(name, oct(r), big ? G.stone : G.wood, soil, list, { rough: 0, mark, dress: (x) => hem(x, 0.7, 4.4, ['candles', 'bridge_rail', 'urn', null], { keep: 0.6, rot: CAM }) });
const pilgrims: Place = {
  green: 0, way: { main: G.wood, half: 2.4, rough: 0, edge: (s: Stage, _l, i, side, half) => { s.put(i % 2 ? 'mooring' : 'lantern', side * (half + 0.1), 0, 0, { inSolid: true, collide: 0 }); } },
  land(c) { fillAll(c, () => F.water); },
  rooms: {
    S: shrineIsle('Anfang des Pilgerstegs', 11, 'To 0 0 6.4|Bo -7.6 -.6 2.7 2.7', 'arch 0 7.4 0 1.35|bell_rope 4.4 6|~coral -7.6 -.6|@cargo 6.4 3|garden_bench -5.4 4.6 .5', undefined, true),
    A: shrineIsle('Insel der Ersten Bitte', 12.5, 'Tr 0 0 9 7|To 0 0 4|Bo 8 .6 2.7 2.8|Bo -8 .6 2.7 2.8', '@altar 5 6.6|statue -5 7.4 0 1.5|~statue 8 1 0 1.2|~statue -8 1 0 1.2|banner -8 5|lantern -4.6 4', [0.6, 5.4], true),
    B: shrineIsle('Rastplatz der Pilger', 9, 'T 0 0 3 3', 'garden_bench -4.6 4.4 .3|garden_bench 4.6 4.4 -.3|@camp 0 7|barrel 6.6 1|sacks -6.6 .6 .4'),
    C: shrineIsle('Insel der Zweiten Bitte', 12.5, 'Mr 0 0 10 7|To 0 0 4|B 0 8.4 4 2.7', '~statue 0 8.6 0 1.6|@green -7 4.6|@altar 7.4 4|candles -3.6 5.4|candles 3.6 5.4|flower_bed -8.4 0 .8|flower_bed 8.4 -.4 -.8', [3.2, 4.4], true),
    D: shrineIsle('Rastplatz im Wind', 9, 'T 0 0 3 3', '@camp -2 6|garden_bench 5 4 -.4|laundry 5 1 -.9|barrel -6.4 1'),
    E: shrineIsle('Insel der Dritten Bitte', 12.5, 'To 0 0 5|Sr 0 0 9.4 7.2|P 0 -8 3 3|P 0 8 6 2.4', '~statue_giant 0 11 0 1|candle_wall -4 7.4|candle_wall 4 7.4|@altar 8 3|statue_broken -8.6 1.6 .3 1.3', [-1.4, 5], true),
    F: shrineIsle('Ende des Pilgerstegs', 11, 'To 0 0 6.4|Bo 7.6 -.4 2.7 2.7|Bc 0 0 3 2.8', '~statue_giant 0 0 0 .8|sun_gate 0 7 0 1|brazier -4.4 5.4|brazier 4.4 5.4|~coral 7.6 -.4|statue -7.6 1.4 .3 1.2|urn -6 -4', undefined, true),
  },
  end(c) { yonder(c, [['statue_giant', 28, 40, 0.3, 1.3], ['statue_giant', 104, 90, -0.2, 1.2], ['coral', 34, 44, 0, 1.6, FLAT], ['coral', 98, 94, 0, 1.6, FLAT], ['pillar', 72, 118], ['pillar_broken', 80, 114], ['pillar', 88, 118], ['arch', 126, 112, 0.4, 1.4], ['pillar_broken', 20, 78], ['pillar', 14, 70], ['arch_broken', 52, 24, 0.2, 1.4], ['buoy', 132, 84, 0, 1.2]]); },
};

// ---------------------------------------------------------------- Die Bildergalerie: lange Gänge im rechten Winkel, an der hinteren Wand Bild neben Bild
const gallery = (name: string, hw: number, hd: number, mark: [number, number] | undefined, soil: string, list: string) => hall(name, rect(hw, hd), G.tile, { ...coreOf(soil), rough: 0, rim: { fill: F.wall, w: 2.6, gaps: 0, all: true }, mark: mark && off(...mark), shape: (x) => { lay(x, rect(hw - 1.6, hd - 1.6), G.wood, 0); lay(x, rect(hw - 5, hd - 5), G.tile, 0); ground(x, soil); }, dress: (x) => { line(x, -hw + 3, -hd + 0.9, hw - 3, -hd + 1.1, 3.3, ['easel', 'chalk_wall', 'easel', 'candles'], { scale: 1.5 }); line(x, -hw + 0.9, -hd + 4, -hw + 0.9, hd - 3, 3.6, ['easel', 'chalk_wall', 'easel'], { face: HALF, scale: 1.5 }); things(x, list); } });
const painters: Place = {
  green: 0, way: { main: G.wood, inner: G.tile, half: 5, rough: 0 },
  land(c) { fillAll(c, (x, z) => (Math.min(x, z, c.w - x, c.h - z) < 5 + c.noise(x, z, 8, 47) * 5 ? F.water : F.wall)); for (const [x, z, w, d] of [[53, 70, 16, 24], [106, 26, 9, 9], [60, 112, 24, 4]] as const) mass(c, sdBox(x, z, w, d), { x, z }, 40, F.ruin, 1); },
  rooms: {
    S: gallery('Eingang der Galerie', 10, 11, undefined, 'M -6.4 0 1.8 2.6', '@kings 0 6.4|bush -6.4 0|garden_bench 6.6 1 -.8|lantern 4.6 -4'),
    // Lauter Bilder vom Meer, und mitten im Saal steht es wirklich
    A: gallery('Saal der Seestücke', 11, 14, [1.4, 5], 'Bo -7.4 1.4 2.8 3', '@paint 5.6 6.4|easel -4.6 5.4 .3 1.4|~coral -7.4 1.6|table 7.6 .4 -.7|crate 7.6 -2.4|garden_bench -4.4 -3.4 .7'),
    B: gallery('Saal der Stifter', 15, 10, undefined, 'M -8 2 2.4 1.8|M 8 2 2.4 1.8', '@kings 0 7|statue -8 2.4 .2 1.4|statue 8 2.4 -.2 1.4|garden_bench -5 -4 2.8|garden_bench 5 -4 -2.8'),
    // Rüstungen neben den Bildern ihrer Träger
    C: gallery('Saal der Ritter', 11, 14, [-1.6, 5], 'C 7.4 1 2 2.6', '@arms 4.4 7|statue 7.4 2.4 -.3 1.6|statue -7.4 2.4 .3 1.6|weapon_rack 7.6 -1.4 -.8|easel -6 6 .3 1.4|banner -4.4 7.4'),
    D: gallery('Saal der Letzten Sonne', 14, 12, [2, 5], 'To 0 0 4', 'sundial 0 8 0 1.6|@paint -7 5.6|@paint 7.6 5.4|table 9.4 .6 -.6|crate -9 1 .4|garden_bench -7.4 -2.4 .9'),
    E: gallery('Ausgang der Galerie', 11, 12, undefined, 'Bo 7.4 .4 2.7 2.7|Bc 0 1.9 3 2.8', '~statue_broken 0 1.9 .3 2.4|@ruin -5 6|brazier 4.6 6|brazier -7 1.4|statue_broken 1 7.4 0 1.4|~reeds 7.4 .4'),
  },
  end(c, p) { // Bilder und Läufer auch in den Gängen
    for (const [a, b] of [['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'E'], ['S', 'A']] as const) { const way = between(c, linkOf(p, a, b)); for (let i = 1; i < way.length - 1; i += 3) { const u = way[i - 1]!, v = way[i + 1]!, rot = exact.atan2(v.x - u.x, v.z - u.z), nx = exact.cos(rot), nz = -exact.sin(rot), k = nx + nz < 0 ? 1 : -1; c.prop(i % 2 ? 'easel' : 'chalk_wall', way[i]!.x + nx * 4 * k, way[i]!.z + nz * 4 * k, { rot: exact.atan2(-nx * k, -nz * k), scale: 1.45 }); } }
  },
};

// ---------------------------------------------------------------- Die Unterkirche: ein Kleeblatt aus drei runden Grabkapellen um den Beinhauskern
const apsis = (name: string, r: number, mark: [number, number], soil: string, list: string, turn: number) => hall(name, round(r), G.stone, { ...coreOf(soil), rough: 0.2, rim: { fill: F.wall, w: 3.2, gaps: 0.02, all: true }, mark: off(...mark), shape: (x) => { lay(x, round(r * 0.46), G.corrupted, 0.8); lay(x, round(2.6), G.tile, 0); ground(x, soil); }, dress: (x) => { things(x, list); wreath(x, r - 1.9, 14, ['coffin', 'candles', 'coffin', 'pillar'], { off: turn, gap: 0.45, inward: true }); } });
const altars: Place = {
  green: 0.2, way: { main: G.stone, inner: G.tile, half: 3.6, side: G.stone, rough: 0.2, edge: (s, _l, i, side, half) => { s.put(i % 2 ? 'candles' : 'gravestone', side * (half - 0.4), 0, -side * HALF); } },
  land(c, p) { fillAll(c, (x, z) => (c.noise(x, z, 16, 48) > 0.5 ? F.cliff : F.ruin)); moat(c, p, 5, F.wall); },
  rooms: {
    S: yard('Treppe zur Unterkirche', oct(11), G.stone, 'T 0 0 3 8|Mo -7 0 2.6 4', 'stairs -4.4 6.4 0 1.2|@graves -7 1.6|lantern 3.4 7|@ruin 6.4 4|gravestone 7.6 -1|vines 8 1', { rim: { fill: F.wall, w: 2, gaps: 0.2 } }),
    A: yard('Beinhaus', rect(12, 10.4), G.stone, 'T 0 0 3.4 9|C -7.4 1 2.4 3|C 7.4 1 2.4 3|Vc 0 0 3 3', '~chain_pillar 0 0 0 1.6|skull_pile -5.4 6 0 1.3|skull_pile -8 2.4 0 1.4|skull_pile -7 -1 1 1.2|skull_pile 5.4 6 0 1.3|skull_pile 8 2 0 1.4|bones 7 -1|coffin -2.6 7.4 .3|coffin 2.6 7.4 -.3|candles -4.4 3.4|candles 4.4 3.4', { rim: { fill: F.wall, w: 2.4, gaps: 0.05, all: true } }),
    B: apsis('Kapelle der Brut', 14, [-1, 5.4], 'Bo -8.6 -1 2.8 3.4|Bo 8.6 1 2.8 3', '~coral -8.6 -.6 0 2|~coral 8.6 1.4 1 1.8|statue 3.6 7.6 0 1.6|@reef -5 6.6', 0.2),
    C: apsis('Kapelle der Schlafenden', 15, [1.4, 6], 'Bo 9 0 3 3.2|W -7.4 4 3 2.4', '~statue_giant -4 13 0 1|@beds -7.4 4.4|~coral 9 .4 0 1.8|coffin 5.4 5.4 -.4|candles -4 3', 0.5),
    D: apsis('Kapelle des Strudels', 14, [-2, 5], 'Sr 0 0 8.4 5.6|T 0 -6 2 3|T 0 6 2 3', '@altar 4.4 7.4|statue -6 7 0 1.5|anchor 8.6 2 -.4 1.2|coral -9 1 0 1.5', 0.35),
    E: yard('Ausgang am Wasser', oct(11), G.stone, 'B 7.6 -1 2.7 4|T 0 0 3 6', '~boat 7.8 -.6 .15|mooring 4.4 2.4|brazier -4.4 6|brazier 2 7|banner_torn -1.4 7.6|@reef -7 2.4|pillar_broken -6 -4', { rim: { fill: F.wall, w: 1.8, gaps: 0.4 } }),
    G: yard('Kammer der Totengräber', round(9.4), G.moss, 'Do 0 0 5 4|W -4 5 3 1.8', '@arms -3.6 5.6|coffin 4.6 4.4 -.3|coffin 6.4 2 -.8|skull_pile -6.6 1|candles 2 5.4|cart 6 -2 -.6 .8', { rim: { fill: F.wall, w: 2.4, gaps: 0, all: true } }),
  },
};
export const FREE1: Record<string, Place> = { q_sanctum_pearls: pearls, q_sanctum_water: water, q_sanctum_fishers: fishers, q_sanctum_pilgrims: pilgrims, q_sanctum_painters: painters, q_sanctum_altars: altars };
