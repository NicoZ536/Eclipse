/** Versunkenes Heiligtum, Abschnitte des Türen-Kapitels: Badeviertel, zugefrorener Hafen, Heizkeller, klingende Höhlen. Vor den Türen bleibt die hintere Wand frei. */
import { sdCircle, sdEllipse } from '../canvas';
import { F, G, fillAll, hem, join, mass, oct, oval, rect, round, thaw, yard, yonder, type Place, type Shape } from './sanctum_own';

/** Marke in Bildmaßen: rechts, hinten */ type Marks = [number, number] | undefined;

// ---------------------------------------------------------------- Badeviertel: gekachelte Becken, von Säulen gesäumt, dazwischen flaches warmes Wasser
const basin = (name: string, form: Shape, mark: Marks, soil: string, list: string) => yard(name, form, G.tile, soil, list, { rim: { fill: F.wall, w: 2, gaps: 0.3 }, rough: 0.2, mark, dress: (x) => hem(x, 0.9, 4.4, ['pillar', null, 'urn', 'pillar_broken', null], { keep: 0.7 }) });
const bath: Place = {
  green: 0.3, way: { main: G.tile, inner: G.stone, half: 3.6, rough: 0.1, edge: (s, _l, i, side, half) => { if (i % 2 === 0) s.put('pillar', side * (half - 0.2), 0); else if (i % 5 === 1 && side > 0) s.put('pipes', half + 0.2, 0, 1.57); } },
  land(c) { fillAll(c, (x, z) => (c.noise(x, z, 13, 61) > 0.52 ? F.water : F.ruin)); mass(c, sdEllipse(92, 72, 20, 12), { x: 92, z: 72 }, 24, F.water, 1.4); },
  rooms: {
    S: yard('Der Umkleidehof', oct(10.6), G.tile, 'W -5 5 3.4 2|Bo 7 -1 2.7 2.7', 'garden_bench -6 5.6 .3|garden_bench -3 6.6 .1|laundry 1.4 6.4|urn 4 6|lantern 5.6 4.4|~statue 7 -.8 -.2 1.2|bath_tub -7.4 0 .5', { rim: { fill: F.wall, w: 2 } }),
    // Das große Becken steigt und fällt. Zwei Könige sehen dabei zu
    A: basin('Das Flutbecken', rect(14, 11.6, 0, 3), [1.6, 6.6], 'So 0 -1 9 5.4|To 0 -1 3', 'statue -5 7 .2 1.3|statue 6.6 6 -.2 1.3|pipes 9 3 -.6|bath_tub -8.4 3 .4|urn -3 7.4|lantern 4.4 7'),
    B: basin('Der Dampfgang', rect(9.6, 9, 0, 2), undefined, 'So -4 0 2.6 4|So 5 -1 2.6 4', '@pumps 0 6.4|pipes 6 4.4 -.5|bath_tub -6 4 .5|barrel 7.4 1.4'),
    // Jedes Rohr der Stadt endet hier, und nur eines davon ist noch warm
    C: basin('Saal der tausend Rohre', join(round(12), rect(8, 13)), [-1, 5.4], 'To 0 0 5|Bo 7.4 0 2.8 3', 'pipes -6 6.4 .4 1.2|pipes 2.6 7.4 0 1.3|pipes 6 5.4 -.4 1.2|gearwork -8 2 .6 .9|~pipes 7.4 .4 -.5 1.1|chain_link -7 -2 .4|urn 4.4 4'),
    D: basin('Das kalte Tauchbecken', rect(10, 10.6, 0.3, 3), undefined, 'Bc 0 0 3.2 3', '~statue_broken 0 0 .2 2.2|~statue_broken -6.6 1.4 .2 1.3|bath_tub 1.6 6 .1|bath_tub 4.6 5 -.3|laundry -2 6.6|rubble 7 2'),
    // Der Ofen des Bades: Holz bis unter die Decke, und trotzdem kalt
    E: basin('Die Heizstube', oct(13.4), [-1, 5.2], 'P 0 0 6 5|Bo 8 -1 3 3', 'bath_stove 4 6.4 -.2 1.4|firewood 0 7.6|firewood -4 6.6 .2|woodpile -7 5 .5|pipes 7.4 4.4 -.5|barrel -8.4 1.4|coal_heap -8 -2 .4|~pipes 8 -.6 -.4'),
    X: yard('Vor dem Badehaus', rect(13.6, 12, 0, 3), G.tile, 'So -8.4 -3 2.6 3|So 8.4 -3 2.6 3', 'garden_bench -8 1.6 .6|garden_bench 8 1.6 -.6|laundry 9.6 -1 -.9|urn -9.6 0|bath_tub 0 -7 .2', { rim: { fill: F.wall, w: 2.6, all: true } }),
  },
  end(c) { yonder(c, [['pillar', 86, 70, 0, 1.4], ['pillar_broken', 98, 74, 0, 1.4], ['statue', 92, 66, 0, 1.5], ['pillar', 24, 28], ['pillar_broken', 20, 100, 0, 1.3], ['statue', 158, 112, 0, 1.3]]); thaw(c); },
};

// ---------------------------------------------------------------- Zugefrorener Hafen: Eis bis zum Rand, darin festgefrorene Boote und Masten, Stege aus Bohlen
const floe = (name: string, form: Shape, mark: Marks, soil: string, list: string) => yard(name, form, G.ice, soil, list, { rough: 1, mark, dress: (x) => hem(x, 0.9, 4.4, ['ice_spire', 'mooring', null, 'snow_drift', 'rock'], { keep: 0.6, scale: 0.8 }) });
const boathouse: Place = {
  green: 0.1, way: { main: G.wood, half: 3.2, rough: 0, edge: (s, _l, i, side, half) => { if (i % 2 === 0) s.put('mooring', side * (half + 0.1), 0); else if (i % 4 === 1 && side > 0) s.put('lantern', half - 0.4, 0); } },
  land(c) { fillAll(c, (x, z) => (x + z < 58 || c.noise(x, z, 16, 67) > 0.66 ? F.cliff : F.water)); },
  rooms: {
    S: floe('Die Fischertreppe', oval(10.4, 9.4), undefined, 'W 0 0 6 6|Bo 7.4 0 2.7 2.7', '@fish 0 6|stilt_hut -5.4 5.4 .4 .8|~boat 7.4 0 .3|barrel -7 1|lantern 3.4 4.4'),
    // Ein Loch im Eis, das niemand geschlagen hat. Darin dreht sich das Wasser noch
    A: floe('Das Strudelloch', round(13), [2, 7], 'So 0 -1 4.4 4|W 0 8 9 2.4', 'net_rack -4.4 8.4 .2|mast 6 8.4 0 1.1|crate -8 7 .3|boat_wreck -10 1 .6|@reef 10 2'),
    B: floe('Der Räucherplatz', rect(10, 9.4, 0.4, 3), undefined, 'W 0 1 8 5|D -4 5 3 2', 'smoke_hut -4 6.6 .1 .9|fish_rack 0 6.6|fish_rack 3 6 -.2|firewood -7 4 .5|barrel 6 4|barrel 7 2.6|table 7 -1 -.6'),
    // Fünf Boote liegen im Eis fest, wie sie am letzten Abend lagen
    C: floe('Zwischen den Booten', join(oval(13, 10.6, -0.4), round(8, -3, 5)), [-1, 7], '', 'boat -6 7.4 .5 1.2|boat 3 8.4 -.2 1.1|boat 7 7 -.6|boat_wreck -10 2 .6|boat 10 .6 .2 1.1|ice_spire -9 5 0 1.3|ice_spire 10 4.4 1 1.4'),
    D: floe('Die Netzflicker', rect(10.6, 9.6, -0.3, 3), undefined, 'W 0 1 9 4.6|Bo -7.4 -2 2.7 2.7|Bc 0 0 3 2.8', '~ice_spire 0 0 0 2.6|net_rack -4 6.4 .3|net_rack 0 7|stilt_hut 5 6 -.3 .8|nets -6.4 3.4|table 6.6 1.4 -.4|stump 7.6 -.4|~buoy -7.4 -2'),
    // Das Räderwerk der Brücke ist eingefroren, die Kette hängt noch im Wasser
    E: floe('An der Zugbrücke', oval(13, 12), [-1.4, 6.4], 'W 0 0 7 6|Bo 9.4 1 2.8 2.8', 'gearwork 3.4 8 -.1 1.2|mast -6 8 0 1.2|chain_link 7 5.4 -.4|~chain_pillar 9.4 1.4 0 1.2|boat -9.6 2 .8|anchor -9.4 -3 .4 1.2'),
    X: yard('Vor dem Bootshaus', oct(13.6), G.ice, 'W 0 7 11 4', 'boat -9 1 .7 1.1|net_rack 9.4 1 -.8|mooring -6.4 3|mooring 6.4 3|barrel 10 -1.6|snow_drift -4 -7 .2|snow_drift 6 -6 .4', { rough: 0.6, rim: { fill: F.cliff, w: 2.6, all: true } }),
  },
  end(c) { yonder(c, [['boat_wreck', 96, 116, 0.5, 1.5], ['mast', 100, 112, 0, 1.6], ['boat', 122, 84, 1.2, 1.4], ['ice_spire', 72, 52, 0, 2.2], ['ice_spire', 78, 56, 1, 1.7], ['buoy', 128, 116, 0, 1.4], ['buoy', 84, 30], ['ship_stern', 118, 18, 0.6, 1.2], ['ice_spire', 160, 34, 0, 2]]); },
};

// ---------------------------------------------------------------- Heizkeller: niedrige runde Kammern, Rohre an jeder Wand, in der Mitte der zweite Badeofen
const vault = (name: string, form: Shape, mark: Marks, soil: string, list: string) => yard(name, form, G.stone, soil, list, { rim: { fill: F.wall, w: 3, all: true }, rough: 0.1, mark, dress: (x) => hem(x, 0.8, 4, ['pipes', null, 'barrel', 'firewood', null], { keep: 0.65 }) });
const stove: Place = {
  green: 0, way: { main: G.stone, inner: G.tile, half: 3.4, side: G.dirt, rough: 0, edge: (s, _l, i, side, half) => { if (i % 2 === 0) s.put('pipes', side * half, 0, 1.57); else if (i % 4 === 1 && side > 0) s.put('torch', half - 0.2, 0); } },
  land(c) { fillAll(c, () => F.cliff); mass(c, sdCircle(66, 82, 14), { x: 66, z: 82 }, 20, F.water, 1.6); },
  rooms: {
    S: vault('Die Kohlenrutsche', round(10.4), undefined, 'Do -5 5 3.4 2.4|Do 6 -2 2.4 2.4', 'coal_heap -5 5.6 0 1.2|coal_heap -7 3 .5 .8|cart 0 6.4 -.3 .9|lantern 3 6|torch 5.4 5|barrel 7 2|crate 7 .6 .3'),
    A: vault('Kammer der Podeste', oct(12.6), [2.3, 7], 'So 0 -1 6 4.4|To 0 -1 2.8', 'gearwork -5 7.4 .3|pipes 6.6 7 -.3 1.1|crate -9 3 .4|crate -9 1.6 .9|chain_pillar 9 3|torch -2 8'),
    K: vault('Vergessene Vorratskammer', round(8.4), undefined, 'W 0 4 5 2.4', '@cargo -2 5.4|cask 2.6 5.4 -.2|firewood 5 3.4 -.6|urn -5 2.6|urn -5.4 1.4 1'),
    B: vault('Der heiße Gang', rect(8.6, 10, 0, 2), undefined, 'D 0 0 3 14|So -6 0 2 3', 'bath_stove -3 6.6 .1|pipes 2.4 7 -.1 1.1|coal_heap 5 5 -.3 .8|torch 0 6.6|barrel 6 1'),
    // Hier liegt das Holz für hundert Winter, sauber gestapelt und feucht
    C: vault('Das Holzlager', rect(12.6, 11.6, 0, 3), [0, 6], 'D -4 0 5 5|So 7.6 -1 3 3', 'woodpile -6.4 7 .3 1.2|woodpile -3 8.4 .1 1.2|woodpile 3.4 8 -.1 1.2|log -9.4 1 1.2 .9|stump 7.4 5|firewood 9 4 -.5|~barrel 7.6 -1 0 1.2'),
    // Der zweite Ofen der Stadt: Alle Rohre laufen auf ihn zu
    E: vault('Der große Badeofen', round(15), [4.5, 4.5], 'Tr 0 0 9 7.4|D 4.5 5 4 2', 'pipes -6.4 6.4 .4 1.4|pipes 1 8.4 0 1.4|coal_heap -10 4 .4|coal_heap 11 3.4 -.4|bath_tub -11 0 .5|bath_tub 11.6 -1 -.5|torch -3 8|torch 8 7.4|chain_pillar -10 6|chain_pillar 10 6'),
  },
  end(c) { yonder(c, [['pillar_broken', 62, 78, 0, 1.4], ['pipes', 70, 84, 0.4, 1.5]]); thaw(c); },
};

// ---------------------------------------------------------------- Klingende Höhlen: rund gewaschene Hallen, hohe Zapfen, Muscheln an den Wänden
const cave = (name: string, form: Shape, mark: Marks, soil: string, list: string) => yard(name, form, G.sand, soil, list, { rough: 1.4, mark, dress: (x) => hem(x, 1, 4, ['rock', 'shells', 'coral', null, 'rock_large', 'reeds'], { keep: 0.65, scale: 0.85 }) });
const couriers: Place = {
  green: 0.2, way: { main: G.sand, inner: G.stone, half: 3.2, rough: 1.2, edge: (s, _l, i, side, half) => { if ((i + side) % 3 === 0) s.put('shells', side * (half + 0.6), 0, 0, { inSolid: true }); else if (i % 4 === 2) s.put('rock', side * (half + 0.4), 0); } },
  land(c) { fillAll(c, () => F.cliff); mass(c, sdEllipse(76, 68, 24, 15, 0.3), { x: 76, z: 68 }, 30, F.void, 2); },
  rooms: {
    S: cave('Eingang der Höhlen', oval(10.4, 9.4), undefined, 'So 7 -1 2.6 2.4|Do -4 4 3.4 2.4', '@camp -4 5.4|obelisk 3.6 6.4 0 1.2|crate -7 1.4 .4|~kelp 7 -1 0 1.2|shells 5 3'),
    A: cave('Halle am Strudel', oval(14, 11.6, 0.2), [1.6, 6.4], 'So 0 -1 8 5|Po 0 -1 3', 'obelisk -5 7 0 1.4|obelisk 7 6 0 1.2|@clams -7.6 3.4|coral 9 2 0 1.5|crystal_blue 4 7.4 0 1.2'),
    // Wer hier ruft, dem antwortet die Tiefe, eine Silbe zu spät
    B: cave('Das Echoloch', oval(9.4, 10, -0.4), undefined, 'Vc 0 0 2.7 2.7', 'obelisk -2 6.6 0 1.2|obelisk 3 6 0 .9|bones 5.4 3|bell_rope 0 6.4|rock_large 7 2 0 .7'),
    C: cave('Halle der langen Zapfen', join(oval(12, 13), round(7, 6, -5)), [-1, 5.4], 'Po 0 0 5|So -7.6 0 3 3.4|Bo 8 -1 3 3', 'obelisk -6 6 0 1.6|obelisk -3.6 7.4 .4 1.2|obelisk 3 7.4 0 1.5|obelisk 6 5.6 .3 1.1|crystal_blue 8 3.6 0 1.5|~obelisk 8 -1 0 1.3|~kelp -7.6 0 0 1.4|drop_hammer -8.4 4 .4 .9'),
    // Glocke, Wasser, Muschel: Zusammen ergibt es fast ein Lied
    E: cave('Die singende Grotte', round(13), [-2, 5.2], 'Bo 7.6 1 3.4 3.4|So -7 -3 3.4 2.6', '@bell 2.4 7|~giant_clam 7.6 1 -.3 1.7|@gems -6.6 6|coral 7 5.4 0 1.5|obelisk -9 2 0 1.1|coral -7 -3 1 1.2'),
    X: cave('Der helle Ausgang', oval(12.6, 10.6), undefined, 'So -7 -1 3 2.4|M 0 0 5 4', 'arch_broken 0 7.4 0 1.3|brazier -3.4 5.4|brazier 3.4 5.4|@camp 7.4 3|bush -6.4 5|flower_bed -4.4 6.6|~reeds -7 -1 0 1.3'),
  },
  end(c) { yonder(c, [['obelisk', 72, 66, 0, 1.8], ['obelisk', 84, 72, 0, 1.4], ['crystal_blue', 78, 62, 0, 2]]); thaw(c); },
};

export const DOOR_PLACES: Record<string, Place> = { q_doors_bath: bath, q_doors_boathouse: boathouse, q_doors_stove: stove, q_doors_couriers: couriers };
