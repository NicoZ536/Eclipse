/** Versunkenes Heiligtum, Nachschub: Kapellengarten, Saal der Wasserorgel, Pilgerherberge, Garten der Wunschbrunnen, Tempelküche, Salzgärten, Sternenkuppel, Alte Einfahrt. */
import { exact } from '../../../../core/exact';
import { TAU } from '../../../../core/math';
import { sdBox, sdCircle, sdEllipse } from '../canvas';
import type { RoomCtx } from '../stage';
import { coreOf, ground, off, things } from './wasser_kit';
import { F, G, between, bits, fillAll, hall, hem, join, lay, linkOf, mass, minus, moat, oct, oval, rect, round, row, steps, yard, yonder, type Place, type Shape } from './sanctum_own';

const FLAT = { collide: 0 } as const;

// ---------------------------------------------------------------- Der Kapellengarten: ein Rundgang wie ein Herz durch verwilderte Beete, in der Mitte der Teich mit der kleinen Kapelle
const bower = (name: string, form: Shape, mark: [number, number] | undefined, soil: string, list: string) => yard(name, form, G.moss, soil, list, { rough: 0.9, mark, dress: (x) => { hem(x, 1, 3, ['flower_bed', 'bush', 'flower_bed', null, 'fern', 'urn'], { keep: 0.8 }); } });
const wedding: Place = {
  green: 0.35, way: { main: G.moss, inner: G.tile, half: 3.8, rough: 0.7, edge: (s, _l, i, side, half) => { s.put(i % 3 === 0 ? 'lantern' : 'flower_bed', side * (half - 0.2), 0, 0, { inSolid: true }); } },
  land(c, p) { fillAll(c, (x, z) => (c.noise(x, z, 13, 61) > 0.36 ? F.forest : F.ruin)); mass(c, sdEllipse(74, 91, 21, 17), { x: 74, z: 91 }, 28, F.water, 1.6); mass(c, sdCircle(74, 20, 12), { x: 74, z: 20 }, 16, F.water, 3); moat(c, p, 1.5, F.forest); },
  rooms: {
    S: bower('Gartenpforte', oct(11), undefined, 'T 0 0 3 9', 'arch 0 6.6 0 1.4|@green -6 3.4|@green 6.4 3|lantern -3 4.6|cart 7 -1 -.6 .9|bunting -6.8 6.4 .1'),
    A: bower('Laubengang der Gäste', oval(12.4, 11, 0.5), undefined, 'To 0 0 5|Bo 7 0 2.7 2.7|Bc 0 0 3.2 3', '~statue 0 0 0 2|cloth_line 0 7|garden_bench -4.4 5.4 .3|garden_bench 4.4 5.6 -.3|~reeds 7 0|flower_bed -7 2 .7|@green -6.4 -1|urn 7 3.6'),
    // Rosen im Kreis, in der Mitte der trockene Platz zum Tanzen
    B: bower('Rosenrondell', round(13), [0, 5.4], 'To 0 0 4|Pr 0 0 8.4 6.6', 'flower_bed -4 5 .5|flower_bed -6.4 2 .9|flower_bed 4.4 5 -.5|flower_bed 6.4 2 -.9|statue 0 8.4 0 1.4|garden_bench -9.4 1 .9|garden_bench 9.4 1 -.9|flower_bed 5.4 -3.4 .8|flower_bed -5.4 -3.4 -.8|bunting 4 7.6'),
    C: bower('Baum der Versprechen', round(11.4), undefined, 'Po 0 0 3|Do 0 5.6 3 2', 'apple_tree 0 6 0 1.5|lamp_line -4 6|garden_bench -5 3 .5|garden_bench 5 3 -.5|sundial 6.6 -.4|flower_bed 3.4 6.4'),
    D: bower('Festtafel im Garten', join(round(12), rect(9, 6, 0, 0, 0, -5)), [4.4, 5], 'Po 0 0 6 4|D -4 6 4.4 2', 'long_table -4.4 6.4 0|feast -7.4 4 .4|garden_bench -4.4 8.2 0|barrel 0 7|barrel 1 7.6|lamp_line -1 9.2|@cargo 7.6 1|laundry -8 0 .9'),
    E: bower('Garten des Küsters', join(round(12.4), oval(8, 7, 0, 4, -4)), [-1, 5], 'To 0 0 4|Bo 7.6 -1 2.7 2.7', '@graves 5 6.4|@green -6.6 4.4|bell_frame -8.4 0 .7 .9|lantern 2 5|~reeds 7.6 -1|gravestone 8 3'),
    F: hall('Der Traualtar', join(round(13), rect(8, 6, 0, 0, 0, -8)), G.moss, { rough: 0.5, shape: (x) => { lay(x, round(9.6), G.tile, 0.3); lay(x, minus(round(7.6), round(6.2)), G.moss, 0.2); lay(x, rect(3, 6, 0, 0, 0, -9), G.tile, 0.1); }, dress: (x) => { things(x, '~altar 0 9 0 1.4|~arch 0 6.8 0 1.5|candles -2.6 7.4|candles 2.6 7.4|garden_bench -5 2 .2|garden_bench 5 2 -.2|garden_bench -5.4 -1 .2|garden_bench 5.4 -1 -.2|flower_bed -4 5.4|flower_bed 4 5.4|statue -8 4 .2 1.3|statue 8 4 -.2 1.3|bunting -5 7|bunting 5 7'); hem(x, 1, 2.6, ['flower_bed', 'lantern', 'flower_bed', 'bush'], { keep: 0.8 }); } }),
  },
  end(c) { yonder(c, [['house_ruin', 74, 86, 0, 1.2], ['bell_tower', 80, 92, 0, 0.7], ['statue', 63, 95, 0.2, 1.3], ['coral', 84, 101, 0, 1.4, FLAT], ['reeds', 62, 86], ['reeds', 88, 86], ['tree_giant', 22, 24, 0, 1.1], ['tree_giant', 128, 24, 0, 1.1], ['tree_giant', 120, 112, 0, 1.2], ['tree_giant', 20, 124, 0, 1]]); },
};

// ---------------------------------------------------------------- Der Saal der Wasserorgel: Kammer hinter Kammer, jede höher und breiter; an der Rückwand wachsen die Pfeifen mit
/** Reihe aus Orgelpfeifen: niedrig, hoch, niedrig wie an einem Prospekt */
const pipework = (x: RoomCtx, half: number, back: number, size: number) => { const n = Math.max(5, Math.round((half * 2) / 2.2)); for (let i = 0; i < n; i++) { const t = (i / (n - 1)) * 2 - 1, k = 1 - Math.abs(t); if (x.exits.some((e) => exact.cos(e - Math.PI) > 0.93) && Math.abs(t) < 0.45) continue; bits(x, [['pillar', t * (half - 1.4), -back + 1.1, 0, size * (0.62 + 0.5 * k)]]); } };
const chest = (name: string, hw: number, hd: number, size: number, mark: [number, number] | undefined, soil: string, list: string) => hall(name, rect(hw, hd, 0, 2), G.tile, { ...coreOf(soil), rough: 0, rim: { fill: F.wall, w: 2.6, gaps: 0.02, all: true }, mark: mark && off(...mark),
  shape: (x) => { lay(x, rect(hw, 2.2, 0, 0, 0, hd - 2.4), G.shallow, 0); lay(x, rect(hw - 2.4, hd - 5.4), G.wood, 0); lay(x, rect(hw, 2.4), G.tile, 0); ground(x, soil); }, dress: (x) => { pipework(x, hw, hd, size); things(x, list); } });
const organ: Place = {
  green: 0, way: { main: G.tile, half: 4.2, side: G.wood, rough: 0 },
  land(c) { fillAll(c, (x, z) => { const d = Math.abs(z - 56), n = c.noise(x, z, 8, 62); return d < 14 + x * 0.09 ? F.wall : d < 21 + x * 0.1 + n * 3 ? F.water : n > 0.5 ? F.cliff : F.ruin; }); },
  rooms: {
    S: yard('Windfang der Orgel', oct(11), G.stone, 'Tx 2 0 9 2.4|So -6 3 2.6 2', '@pumps -4 5.6|lectern 3.4 5.4 -.3|lantern 1 6.4|bellows 6.6 3 -.5|urn -7.4 -1|vines 6 -3', { rough: 0, rim: { fill: F.wall, w: 2, gaps: 0.2 } }),
    A: chest('Kammer der hohen Töne', 11.6, 9.4, 0.8, [-1, 4.4], '', 'bellows 6 3.6 -.4|lantern -5 4|@cargo -6.6 1|pipes 4 5.4 -.2'),
    B: chest('Kammer des Wasserrads', 12, 11.4, 1.05, [1.6, 5], 'Bo -7 1 2.8 2.8', '~gearwork -7 1.2 .4 1.3|pipes 7 4 -.5|barrel 7.6 1|barrel 8 -.2|lantern -3 5.4|chain_link 7 -2.4 .4 .8'),
    C: chest('Kammer der tiefen Töne', 13, 13.4, 1.35, [-1, 5], 'Bo 7.4 0 2.8 2.8', 'pipes 5 6 -.2 1.2|~pipes 7.4 .4 -.4 1.2|chain_pillar -7.4 3|bellows -6 5 .4|lantern 2.6 5.4|@pumps -7 -1'),
    // Zwei Bänke Tasten, und jede drückt das Wasser woandershin
    D: chest('Spieltisch der Orgel', 11.6, 14.6, 1.55, undefined, 'C 0 5.6 4.4 2', 'long_table 0 6.4 0|garden_bench 0 4.4 3.14|candle_wall -4.4 6|candle_wall 4.4 6|book_pile 6.4 4|lectern -6.6 3.4 .4|bellows 7 0 -.8|bellows -7 0 .8'),
    E: chest('Der große Prospekt', 13, 16.4, 1.9, undefined, 'Bo -7.6 -1 2.8 3|Bo 7.6 -1 2.8 3|To 0 0 4.4|Bc 0 2.1 3.6 3', '~pipes 0 2.1 0 2.2|pipes -5.4 5 .2 1.3|pipes 5.4 5 -.2 1.3|~coral -7.6 -1 0 1.4|~coral 7.6 -1 1 1.4|chain_pillar -8.4 3.4|chain_pillar 8.4 3.4'),
    G: yard('Bank der Balgtreter', rect(9, 8), G.wood, 'T 0 0 3 3', 'bellows -3.4 5 .2|bellows 0 6 0|bellows 3.4 5 -.2|garden_bench 5.6 2 -.7|barrel -6 1|sacks -5.4 -1', { rough: 0, rim: { fill: F.wall, w: 2, gaps: 0.05 } }),
    H: yard('Notenkammer', rect(9, 8), G.wood, 'T 0 0 3 3', '@books 0 6|lectern -5 2 .5|table 5.4 2 -.6|book_pile -5.6 -.6|candles 5 -1', { rough: 0, rim: { fill: F.wall, w: 2, gaps: 0.05 } }),
  },
  end(c) { for (let i = 0; i < 9; i++) { const x = 20 + i * 17; for (const k of [-1, 1]) yonder(c, [[i % 3 ? 'pillar' : 'pillar_broken', x, 56 + k * (19 + x * 0.09), 0, 0.9 + i * 0.12]]); } yonder(c, [['gearwork', 52, 80, 0, 1.6], ['gearwork', 112, 88, 0, 1.6], ['coral', 96, 26, 0, 1.5, FLAT], ['coral', 40, 34, 0, 1.3, FLAT]]); },
};

// ---------------------------------------------------------------- Die Pilgerherberge: ein langer Flur mit Kammern, dahinter Waschküche und Trockenplatz
const lodge = (name: string, hw: number, hd: number, mark: [number, number] | undefined, soil: string, list: string) => yard(name, rect(hw, hd), G.wood, soil, list, { rough: 0, rim: { fill: F.wall, w: 2.2, gaps: 0.05 }, mark, dress: (x) => { hem(x, 1, 6, ['crate', null, 'urn', 'lantern', null], { keep: 0.6 }); } });
const blankets: Place = {
  green: 0.3, way: { main: G.wood, half: 4.4, side: G.wood, rough: 0, halves: { 'D-E': 5 } },
  land(c, p) { fillAll(c, (x, z) => { const n = c.noise(x, z, 12, 63); return z < 50 + n * 8 && x < 112 ? (n > 0.5 ? F.forest : F.water) : z > 128 - n * 6 || x < 5 + n * 5 ? F.water : F.ruin; }); moat(c, p, 3, F.wall); mass(c, sdBox(136, 36, 19, 18), { x: 136, z: 36 }, 32, F.ruin, 1.5); },
  rooms: {
    S: yard('Vorhof der Herberge', oct(11), G.stone, 'To 0 0 4|Mo -7 -1 2.4 3|Bo 0 7 3 2.7', '~well 0 7 0 1.2|lantern -4 5.4|garden_bench 5.4 4.6 -.4|@cargo -6.6 2|laundry 7.4 0 -.9|urn 4.6 -4', { rough: 0.2, rim: { fill: F.wall, w: 1.8, gaps: 0.4 } }),
    A: lodge('Stube des Herbergsvaters', 13, 11, [-.6, 5], 'T 0 0 4 4|P 5 6 3.4 1.8', '@cook 5.4 6.4|long_table -6 4 .3|garden_bench -7.4 2 .3|weapon_rack 8 .6 -.8|fur_rug -5 -2|table 7 -2 -.5|laundry -8.4 6 .5'),
    B: lodge('Flur der müden Füße', 11.4, 9.6, undefined, 'T 0 0 7 3', '@bath 0 6.4|garden_bench -5.4 3.4 .3|garden_bench 5.4 3.4 -.3|sacks 7 1|urn -7 0'),
    // Bett an Bett, und unter jedem Kissen liegt ein Brief
    C: lodge('Schlafsaal der Pilger', 13, 12, [1, 4.6], 'T 0 0 3.4 9', '@beds -6 6|@beds 6 6.4|bunk -8.4 1.4 .7|bunk 8.4 1.4 -.7|bunk -8 -2 .7|child_bed 7.6 -2 -.7|candles -3 4.4|laundry 0 8.4'),
    D: lodge('Waschküche', 12, 12, [-1, 5], 'P 0 0 8 6|Bo 7.4 -1 2.7 2.7|S -7 -2 2.4 2', '@bath 4.6 6|@pumps -5 6.4|bath_stove -7.6 2 .5|~reeds 7.4 -1|barrel 7.6 3|bath_tub -7 -2'),
    E: yard('Trockenplatz', join(rect(14, 12.4, 0, 3), rect(8, 14)), G.moss, 'Po 0 0 6 4|So 8 -2 2.6 2|Bc 0 2.1 3.4 3', '~coral 0 2.1 0 3.4|cloth_line -5 5.6 .1 1.1|cloth_line 0 7.6 0 1.1|cloth_line 5 5.6 -.1 1.1|laundry -8 1.4 .8|laundry 8 2 -.8|bath_tub 5.6 -4|@green -7 -3', { rough: 0.6, dress: (x) => hem(x, 1, 3.6, ['fern', 'reeds', null, 'bush', 'urn'], { keep: 0.6 }) }),
    G: lodge('Kammer der Wanderer', 9.4, 8.6, undefined, 'T 0 0 3 3', '@beds 0 6|table 5.4 2 -.5|sacks -5.4 2'), H: lodge('Kammer der Familien', 9.4, 8.6, undefined, 'T 0 0 3 3', 'bunk -3.4 5.4 .2|bunk 0 6.4|child_bed 3 5.6|child_bed 5 4 -.4|table -5.6 1.4 .6|fur_rug 4 0'), K: lodge('Kammer der Schnarcher', 9, 8.4, undefined, 'T 0 0 3 3', 'bunk -2.4 6 .1|bunk 1.6 6|barrel 4.4 4.6|crate -5.4 3 .3|table 5.4 1 -.6'),
  },
  end(c) { yonder(c, [['cloth_line', 30, 128, 0, 1.2], ['tree_giant', 26, 34, 0, 1.1], ['statue_giant', 62, 30, 0.1, 1.1], ['boat', 96, 34, 0.4, 1.2], ['chimney', 52, 92, 0, 0.9], ['house_ruin', 70, 128], ['house_ruin', 124, 130]]); },
};

// ---------------------------------------------------------------- Der Garten der Wunschbrunnen: runde Terrassen in einer Schlangenlinie, jede mit ihrem Brunnen, dazwischen Stufen und Rinnen
const basin = (name: string, r: number, mark: [number, number] | undefined, soil: string, list: string) => yard(name, round(r), G.stone, soil, list, { rough: 0.15, mark, rim: { fill: F.ruin, w: 1.4, gaps: 0.45 }, dress: (x) => { hem(x, 0.8, 4.4, ['flower_bed', 'urn', 'reeds', null, 'candles', 'fern'], { keep: 0.7 }); } });
const wells: Place = {
  green: 0.4, way: { main: G.stone, inner: G.tile, half: 3.6, rough: 0.2, edge: (s, _l, i, side, half) => { s.put(i % 2 ? 'flower_bed' : 'candles', side * (half - 0.2), 0, 0, { inSolid: true }); } },
  land(c, p) { fillAll(c, (x, z) => (c.noise(x, z, 15, 64) > 0.56 ? F.cliff : c.noise(x, z, 9, 65) > 0.55 ? F.forest : F.water)); moat(c, p, 2.4, F.water); },
  rooms: {
    S: basin('Tor zum Brunnengarten', 11, undefined, 'To 0 0 4.4|Bo 7 0 2.7 2.7', 'arch 0 7 0 1.4|rune_stone -5 5 .2 1.2|~coral 7 0|@green -6.4 1.4|lantern 3.6 4.6'),
    A: basin('Terrasse der Wartenden', 11.4, undefined, 'Mo 0 0 8 6|To 0 0 4|Bc 0 0 3 2.8', '~well 0 0 0 2.2|garden_bench -5 5 .3|garden_bench 0 7 0|garden_bench 5 5 -.3|flower_bed -2.4 6|flower_bed 2.4 6|garden_bench -7.4 1 .8|sundial 7.4 1'),
    // Gesundheit wünscht sich jeder: Hier liegen die meisten Münzen
    B: basin('Brunnen der Gesundheit', 13, [-1, 5], 'To 0 0 5|Bo 8.4 4 2.8 2.8', '~statue 8.4 4.4 0 1.6|candles 5 5.4|candles 6 .6|@green -6.4 5.6|banner_torn -9 2|@altar 2.4 9'),
    C: basin('Terrasse der Vergesslichen', 11.4, undefined, 'Mo 0 0 8 6|To 0 0 4', 'statue_broken -4.4 6 .2 1.5|@ruin 4 6.4|sundial -7 1.4|garden_bench 7 1 -.8|urn -6 -2'),
    D: basin('Überlaufender Brunnen', 13, [2, 5], 'Bo -8.4 3 2.8 2.8|S -5 -3.6 4 2|To 0 0 5', '~statue -8.4 3.4 0 1.6|@reef -5 -4.4|coral -9 -2 1 1.4|@ruin 6 6|flower_bed 7.6 1 -.8|lantern -4.4 5'),
    E: basin('Brunnen der Heimkehr', 13, [-2.4, 4.6], 'Bo 0 8 3.6 2.7|To 0 0 5', '~statue 0 8.4 0 1.7|garden_bench 6 5 -.4|garden_bench -7 3.6 .5|candles 4 6|@cargo 7.4 .4|boat -8 -1 .3 .9'),
    F: basin('Gartentor', 12, undefined, 'T 0 2 3 8|Mo -7 0 2.4 3|Mo 7 0 2.4 3', 'arch 0 7.6 0 1.5|brazier -4 5.4|brazier 4 5.4|cart 7.4 1 -.6 .9|@green -7 1.4|well 7 -3 0 .9'),
  },
  end(c, p) {
    for (const [a, b] of [['S', 'A'], ['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'E'], ['E', 'F']] as const) steps(c, between(c, linkOf(p, a, b)), 2.6, G.stone, G.tile, 1.5);
    yonder(c, [['well', 20, 70, 0, 2], ['well', 120, 48, 0, 1.8], ['statue_giant', 22, 96, 0.1, 1.2], ['statue_giant', 122, 108, -0.1, 1.2], ['arch_broken', 74, 48, 0.2, 1.4], ['pillar', 30, 58], ['pillar_broken', 118, 62], ['tree_giant', 20, 20, 0, 1]]);
  },
};

// ---------------------------------------------------------------- Die Tempelküche: vier große Räume dicht an dicht um den Lichthof, überall Öfen, Tische und Vorräte
const galley = (name: string, hw: number, hd: number, mark: [number, number] | undefined, soil: string, list: string) => yard(name, rect(hw, hd, 0, 1.4), G.tile, soil, list, { rough: 0, rim: { fill: F.wall, w: 2.8, gaps: 0.02, all: true }, mark, dress: (x) => hem(x, 1.1, 4, ['sacks', null, 'barrel', 'urn', null, 'crate'], { keep: 0.6 }) });
const cook: Place = {
  green: 0.15, way: { main: G.tile, half: 4, side: G.wood, rough: 0 },
  land(c, p) { fillAll(c, (x, z) => (Math.min(x, z, c.w - x, c.h - z) < 6 + c.noise(x, z, 9, 66) * 6 ? F.water : F.ruin)); moat(c, p, 4.4, F.wall); mass(c, sdBox(60, 49.4, 7, 5), { x: 60, z: 49.4 }, 14, F.forest, 0.4); },
  rooms: {
    S: yard('Lieferanteneingang', oct(11), G.stone, 'T 0 0 3 8|D -6.6 1 3 3', 'cart -6 3 .5|@cargo 5 5.4|lantern -2.6 6.6|sacks -7 -1.4|haystack 7.4 .4 0 .8|barrel -4 6', { rough: 0.2, rim: { fill: F.wall, w: 2, gaps: 0.3 } }),
    // Zwei lange Tafeln, gedeckt seit hundert Jahren
    A: galley('Speisesaal der Priester', 14, 11.6, [0, 5.4], 'W -7 1 2.4 5|W 7 1 2.4 5', 'long_table -7 3 .5|long_table 7 3 -.5|garden_bench -8.6 1 .5|garden_bench 8.6 1 -.5|feast -6.6 -.6 .5|banner -4 7|banner 4 7|candle_wall -2 8|barrel 7 -1.4'),
    B: galley('Spülküche', 12, 10.4, undefined, 'W 0 0 4 3|Bc 0 0 3 2.8', '~pipes 0 0 0 1.8|@bath 4.6 5|@pumps -4.6 6|table -7 1.4 .6|bath_tub 7.4 1.4|laundry -7 -1.4 .8'),
    C: galley('Backstube', 13, 12.6, [1.4, 5], 'W 0 0 5 4|P -5 6 3.4 1.8', 'hearth -6 6.4 .1 1.2|hearth -3 7.4 0 1.2|flour_sacks 5 6 -.2|flour_sacks 7.4 4 -.5|long_table 7.4 0 -.6|firewood -8.4 2 .6|table -7.4 -1.4 .5|sacks 4 7.4'),
    D: galley('Die große Küche', 16, 14.4, [0, 5.6], 'W 0 0 6 5|Bo 9 -1 2.8 2.8', 'hearth -4.6 7.6 .1 1.3|hearth 4.6 7.6 -.1 1.3|long_table -8 3 .5|long_table 8.4 3 -.5|cask -9 -1 .8|bath_stove 0 9 0 1.2|~barrel 9 -1|@cargo -7 -4|fish_rack 7 -5 .4|table 2.4 7'),
    G: galley('Vorratskeller', 9.4, 8.4, undefined, 'W 0 0 4 3', 'cask -3.4 5.4 .2|cask 0 6.4 0|flour_sacks 3.6 5 -.2|@cargo 5.4 1|barrel -5.6 2'),
    H: galley('Kammer der Kellnerin', 9.4, 8.4, undefined, 'W 0 0 5 4', 'bunk -3 5.6 .1|table 2 6 -.1|laundry 5 4 -.4|candles 3.4 4.6|crate -5.6 2 .3|fur_rug 0 2'),
  },
  end(c) { yonder(c, [['apple_tree', 60, 49, 0, 1.1], ['chimney', 60, 92, 0, 1.2], ['chimney', 102, 50, 0, 1], ['statue_giant', 106, 112, 0, 1.1], ['fish_rack', 64, 108], ['fish_rack', 74, 112], ['haystack', 16, 46]]); },
};

// ---------------------------------------------------------------- Die Salzgärten: flache weiße Becken wie auf einem Schachbrett, durch niedrige Dämme getrennt
/** Salzbecken: weiße Kruste in Feldern, dazwischen Dämme aus Bohlen */
const pan = (name: string, hw: number, hd: number, mark: [number, number] | undefined, list: string, wet: Shape) => hall(name, rect(hw, hd), G.wood, { rough: 0.1, mark: mark && off(...mark),
  shape: (x) => { for (const a of [-1, 1]) for (const b of [-1, 1]) lay(x, rect((hw - 2.4) / 2, (hd - 2.4) / 2, 0, 0, (a * hw) / 2, (b * hd) / 2), G.ash, 0); x.c.each(wet(x.room), x.room, x.room.r * 1.7, 0.8, (i) => { if (!x.c.solid[i] && x.c.ground[i] === G.ash) x.c.ground[i] = G.shallow; }); },
  dress: (x) => { things(x, list); hem(x, 0.8, 5, ['barrel', 'mooring', null, 'sacks', 'crate', null], { keep: 0.6 }); } });
const salt: Place = {
  green: 0.1, way: { main: G.wood, half: 4.2, side: G.wood, rough: 0, edge: (s, _l, i, side, half) => { if (i % 2) s.put('mooring', side * (half + 0.2), 0, 0, { inSolid: true, collide: 0 }); } },
  land(c) { fillAll(c, (x, z) => (Math.min(x, z, c.w - x, c.h - z) < 4 + c.noise(x, z, 11, 67) * 7 ? F.cliff : F.water)); },
  rooms: {
    S: pan('Rand der Salzgärten', 11, 10.4, undefined, '~stilt_hut 0 8 0 .85|cart 5 5 -.4 .9|@cargo -5 5|sacks 7 1|lantern -3 4', oval(3.6, 3.6, 0, 5, 5)),
    A: pan('Becken des Salzsieders', 13.6, 12, [-.6, 5], '~smoke_hut 5 8 0 .95|firewood 7.6 5 -.3|barrel 8.4 3|sacks -5.4 5.4 .3|sacks -7 4 .5|@pumps -7 1', oval(7, 4, 0.3, 5, 5)),
    B: pan('Becken der Ernte', 12.6, 12, undefined, 'cart -6 5 .5 .9|sacks 4.6 6 .2|sacks 6.4 5 -.3|sacks 5.4 7.4|@cargo 7.4 1|net_rack -7.6 1 .7', oval(4, 5, 0, -5, 5)),
    C: pan('Becken der heißen Sole', 13.6, 12, [1.6, 5], '@pumps -5 6.4|pipes -7.6 3 .4|bath_stove 6.6 5 -.4|@reef 8 1|firewood -8 -1 .8', oval(9, 6, 0, -3, 4)),
    D: hall('Die große Salzpfanne', rect(16.4, 15.4, 0, 4), G.wood, { rough: 0.1, mark: [0, -1], shape: (x) => ground(x, 'Ar 0 0 13 8.6|Sr 0 0 11.6 10|To 0 0 3.6'), dress: (x) => { things(x, '~smoke_hut -5 10 0 1|firewood 0 7.4|firewood 3 7 -.2|sacks -6.6 5.4 .3|sacks 6.6 5.6 -.3|cart 8.4 1 -.8 .9|barrel -8 2|barrel -8.6 .8|@cargo 6.4 -4'); hem(x, 0.9, 4.6, ['mooring', 'crate', null, 'lantern'], { keep: 0.6 }); } }),
    G: pan('Becken der Möwen', 10, 9.4, undefined, '@fish -1 6|driftwood 5 3 .4|bones -5 2|buoy 6 0', oval(4, 3, 0, 3, 3)), H: pan('Becken der Kristalle', 10, 9.4, undefined, '@gems -3 6|crystal_blue 5 4 1 1.3|sacks -6 1|barrel 6 .6', oval(4, 3, 0, -3, 3)),
  },
  end(c) { // leere Becken im Wasser, damit das Schachbrett weitergeht
    for (const [x, z] of [[20, 100], [58, 102]] as const) { for (const k of [-1, 1]) { row(c, { x: x - 11, z: z + k * 10 }, { x: x + 11, z: z + k * 10 }, 3.6, ['mooring'], { inSolid: true, collide: 0 }); row(c, { x: x + k * 12, z: z - 8 }, { x: x + k * 12, z: z + 8 }, 3.6, ['mooring'], { inSolid: true, collide: 0 }); } yonder(c, [['boat', x, z, 0.4, 1.1]]); }
    yonder(c, [['sea_stack', 122, 40, 0, 1.2], ['stilt_hut', 122, 70, 0, 0.9], ['buoy', 40, 82, 0, 1.2]]);
  },
};

// ---------------------------------------------------------------- Die Sternenkuppel: ein Umgang um den großen Himmelsglobus, die Wände voller gemalter Sterne
const DOME = { x: 66, z: 60 };
const vaulted = (name: string, r: number, mark: [number, number] | undefined, soil: string, list: string) => hall(name, round(r), G.tile, { ...coreOf(soil), rough: 0.1, mark: mark && off(...mark), rim: { fill: F.wall, w: 3, gaps: 0.05 }, shape: (x) => { lay(x, round(r - 1.6), G.corrupted, 0); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; lay(x, rect(0.75, r * 0.3, a, 0, exact.sin(a) * r * 0.36, exact.cos(a) * r * 0.36), G.tile, 0); } lay(x, round(r * 0.24), G.tile, 0); ground(x, soil); }, dress: (x) => { things(x, list); hem(x, 1.1, 4.6, ['candles', 'pillar', null, 'rune_stone', 'pillar_broken'], { keep: 0.65 }); } });
const stars: Place = {
  green: 0, way: { main: G.tile, inner: G.stone, half: 3.8, rough: 0, edge: (s, _l, i, side, half) => { if (i % 2) s.put(i % 4 === 1 ? 'pillar' : 'candles', side * (half - 0.1), 0, 0, { inSolid: true }); } },
  land(c, p) { fillAll(c, (x, z) => (exact.hypot(x - DOME.x, z - DOME.z) < 56 ? F.wall : c.noise(x, z, 14, 68) > 0.5 ? F.water : F.ruin)); mass(c, sdCircle(DOME.x, DOME.z, 24), DOME, 30, F.void, 0.6); moat(c, p, 2, F.wall); mass(c, sdCircle(DOME.x, DOME.z, 17), DOME, 24, F.void, 0.4); },
  rooms: {
    S: vaulted('Tür zur Sternenkuppel', 11, undefined, 'P 0 6.4 5 1.8', '~arch 0 7.6 0 1.3|drafting_table -5 4.4 .4|book_pile -6.6 2|lantern 3.4 5|@books 6 3.4'),
    A: vaulted('Saal der Sternscheiben', 13, [-1, 5], 'Vo 8 -1 2.8 3|Bc 0 0 3.4 3', '~monolith 0 0 0 1.6|telescope 5.6 6 -.4 1.2|sundial -5 5 0 1.5|sundial -8 2 0 1.3|drafting_table -7.4 -1 .7|obelisk 2.4 8.4 0 1.2|~glass_orbs 8 -1 0 1.4|candles 4 3.6'),
    B: vaulted('Nische des Nordsterns', 10, undefined, 'Po 0 6 3 2', 'statue 0 6.4 0 1.5|candles -2 5.4|candles 2 5.4|lectern -5 3 .4|garden_bench 5.4 2 -.7'),
    // Hundert Kugeln aus Glas, in jeder ein Licht, das noch nicht ausging
    C: vaulted('Saal der Glaskugeln', 13, [2, 5], 'Vo -8 0 2.8 3', '~glass_orbs -8 0 0 1.6|glass_orbs -4.6 6.4 1 1.3|glass_orbs 6 5.4 2 1.3|@books 8 1.4|statue -1.6 8 0 1.4|crystal_blue -6 3.4 0 1|candles 4 4'),
    D: vaulted('Nische des Abendsterns', 10, undefined, 'Po 0 6 3 2', 'statue_broken 0 6.4 -.1 1.5|crystal_blue -2.4 5.6 0 1|crystal_blue 2.4 5.6 1 1|crate -5.4 2.4 .3|@ruin 5 2.4'),
    E: vaulted('Saal der fallenden Sterne', 13, [-2, 4.6], 'Vo 8 0 2.8 3', '~crystal_blue 8 0 0 2|crystal_blue 5.4 5.4 1 1.6|crystal_blue -7 4 2 1.3|prop_beam 2 7.4 -.2 1.2|rubble -5 6.4 0 1.2|rubble -8 -1 1|telescope -7 -3 .6'),
  },
  end(c) { // der Himmelsglobus über dem Schacht: Ringe aus Glaskugeln und Lichtern
    yonder(c, [['monolith', DOME.x, DOME.z, 0, 2], ['glass_orbs', DOME.x + 5, DOME.z + 4, 0, 1.6], ['glass_orbs', DOME.x - 6, DOME.z + 2, 1, 1.3], ['glass_orbs', DOME.x + 1, DOME.z - 7, 2, 1.4]]); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; yonder(c, [[i % 2 ? 'crystal_blue' : 'sundial', DOME.x + exact.sin(a) * 12.4, DOME.z + exact.cos(a) * 12.4, 0, i % 2 ? 1 : 1.5, { light: i % 5 === 1 ? undefined : false }]]); }
  },
};
// ---------------------------------------------------------------- Die alte Einfahrt: Felsinseln im offenen Wasser, durch Stege verbunden, auf jeder ein Leuchtfeuer
const skerry = (name: string, form: Shape, mark: [number, number] | undefined, soil: string, list: string) => yard(name, form, G.stone, soil, list, { rough: 1.1, mark, rim: { fill: F.cliff, w: 1.8, gaps: 0.55 }, dress: (x) => { hem(x, 0.9, 4, ['rock', 'reeds', 'mooring', null, 'driftwood', null], { keep: 0.65 }); } });
const seamarks: Place = {
  green: 0.15, way: { main: G.wood, half: 3.4, side: G.wood, rough: 0, edge: (s, _l, i, side, half) => { if (i % 2) s.put(i % 4 === 1 ? 'lantern' : 'mooring', side * (half + 0.1), 0, 0, { inSolid: true, ...FLAT }); } },
  land(c) { fillAll(c, (x, z) => (c.noise(x, z, 9, 69) > 0.68 ? F.cliff : F.water)); },
  rooms: {
    S: skerry('Landeplatz des Lotsen', round(11), undefined, 'W 6 0 3 5|Do -4 1 4 3', 'boat 7.4 1 .2 1.1|mooring 4.4 3|@fish -4 6|barrel 4 6|lantern 1 6.4|anchor -7 -1 .5'),
    A: skerry('Klippe des ersten Feuers', oval(13.4, 12, 0.4), [-1, 5], 'Wo -7 -2 3.4 3|Do 3 0 5 4|Bo 9 -2 2.7 2.7', '~stilt_hut 5 8 0 .9|firewood -5.4 5 .3|firewood -7 3.4 .5|fish_rack 8 3 -.6|@camp -7 -1|~kelp 9 -2'),
    B: skerry('Riff der gestrandeten Boote', round(11), undefined, 'So 0 4 5 3|Do 0 -2 4 3', '@wreck -2 6|boat 6 3 -.5|crate 5.4 5.4 .3|ship_rib -7 1 .5|barrel 7.6 0'),
    C: skerry('Untiefe des zweiten Feuers', join(round(13), oval(8, 7, 0, 5, 4)), [2, 5], 'Bo -8 1 3 3.4|Wo 7 -2 3.4 3', '~ship_rib -8.4 3 .2 1.1|~ship_rib -7 1 .2|~ship_rib -8 -1 .2 .9|mast -2.4 7.4 0 .9|@cargo 7 1|firewood 6 5 -.4|lantern 8.4 -3'),
    E: skerry('Lager des Strandräubers', oval(14, 13, -0.2), [-1.4, 5], 'Do 0 0 8 6|Wo 6 5 4 2', '@camp 5 6.4|@cargo 8.4 2|@arms -6 6|anchor -8.4 1 .4 1.2|cage -7 -2|figurehead 8 -2 -.4 1.2|campfire 4 2.4'),
    // Der letzte Steg vor der offenen See, und am Ende hängt die Glocke
    F: skerry('Anleger der Heimkehrer', rect(12.4, 11.6, 0, 4), undefined, 'W 0 0 9 4|Mo -4 7 3 1.4|Bc 0 2.1 3.2 3', '~bell_frame 0 2.1 0 1.7|garden_bench 3.6 6.4 -.1|lantern 6 5|cart 8 2 -.5 .9|mooring -8 1|mooring 8.6 -2|~arch 0 9 0 1.4'),
    G: skerry('Hütte der Netzflicker', round(9.6), undefined, 'Wo 0 1 5 4', '@fish -2 6|table 3.6 5 -.2|candles 5 4|nets -6 1.4 .7|stump 5.4 0'),
  },
  end(c) { yonder(c, [['sea_stack', 44, 88, 0, 1.3], ['sea_stack', 104, 104, 0, 1.4], ['sea_stack', 92, 22, 0, 1.2], ['sea_stack', 18, 28, 0, 1.5], ['buoy', 106, 46, 0, 1.2], ['buoy', 48, 72, 0, 1.1], ['boat', 146, 52, 0.5, 1.3], ['bell_tower', 142, 104, 0, 0.8]]); },
};
export const FREE4: Record<string, Place> = { q_sanctum_wedding: wedding, q_sanctum_organ: organ, q_sanctum_blankets: blankets, q_sanctum_wells: wells, q_sanctum_cook: cook, q_sanctum_salt: salt, q_sanctum_stars: stars, q_sanctum_seamarks: seamarks };
