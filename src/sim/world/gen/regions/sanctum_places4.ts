/** Versunkenes Heiligtum: eingestürztes Tempeldach, Schwarzes Becken, letzte Barrikade, Korallengarten, Pfahldorf, Taucherglocken. */
import { exact } from '../../../../core/exact';
import { sdBox, sdCircle } from '../canvas';
import type { RoomCtx } from '../stage';
import { coreOf, ground, off, things } from './wasser_kit';
import { F, G, bits, fillAll, hall, hem, join, lay, mass, minus, moat, oct, oval, rect, round, row, wreath, yard, yonder, type Place, type Shape } from './sanctum_own';

const HALF = Math.PI / 2, FLAT = { collide: 0 } as const;

// ---------------------------------------------------------------- Das eingestürzte Dach: zwei Hallen über Eck, voller Balken, Kupferplatten und gestürzter Säulen
const debris = (x: RoomCtx, hw: number, hd: number) => { for (const [a, b] of [[-0.8, -0.72], [-0.3, -0.84], [0.42, -0.8], [0.84, -0.4], [-0.86, 0.2], [0.82, 0.62], [-0.7, 0.8]] as const) { const dx = a * hw, dz = b * hd; bits(x, [[x.rng.chance(0.5) ? 'rubble' : 'pillar_broken', dx, dz, dx, 1.1]]); } };
const ruinHall = (name: string, hw: number, hd: number, mark: [number, number] | undefined, soil: string, list: string) => hall(name, rect(hw, hd), G.stone, { ...coreOf(soil), rough: 0.5, rim: { fill: F.ruin, w: 3, gaps: 0.1 }, mark: mark && off(...mark), shape: (x) => { lay(x, rect(hw - 3, hd - 3), G.tile, 2.2); ground(x, soil); }, dress: (x) => { things(x, list); debris(x, hw, hd); hem(x, 1.1, 5, ['vines', 'rubble', null, 'fern'], { keep: 0.6 }); } });
const copper: Place = {
  green: 0.4, way: { main: G.stone, inner: G.tile, half: 5.4, side: G.moss, rough: 0.6 },
  land(c, p) { fillAll(c, (x, z) => (c.noise(x, z, 17, 53) > 0.55 ? F.cliff : F.water)); moat(c, p, 7, F.ruin); mass(c, sdBox(96, 48, 26, 20, 0.2), { x: 96, z: 48 }, 50, F.water, 3); },
  rooms: {
    S: yard('Vor dem Tempeltor', oct(11), G.stone, 'T 0 0 4 9|Mo -7 0 2.6 4|So 7.4 -1 2 3', 'pillar -5 6.4 0 1.5|pillar -2.4 7.4 0 1.5|pillar 2.4 7.4 0 1.5|pillar_broken 5 6.4 0 1.5|lantern -3.4 4.6|@cargo -7 1|rubble 7 3 0 1.2', { rough: 0.3, rim: { fill: F.wall, w: 2, gaps: 0.3 } }),
    // Der Hauptbalken hält noch. Darunter stapelt sich, was er nicht mehr hielt
    A: ruinHall('Halle unter dem Balken', 15, 11.4, [-1.4, 5], 'So 8.4 -1 3 2.4|M -8 -3 2.6 2', 'prop_beam 4.6 6 -.1 1.3|prop_beam 7.6 4.6 -.3 1.2|@ruin -6 6|drop_hammer -9.4 2.2 .5 .75|rubble 8 1.4 0 1.3|blocks -5 -5 .3'),
    // Der Himmel steht offen, der König liegt quer durch die Halle
    B: ruinHall('Halle des Gestürzten Königs', 16, 12.4, [3.4, 5], 'Bo -8 0 3.4 3|M 8 -2 3 3', '~statue_giant -7 7.6 .5 1.2|statue_broken -2.6 7 .8 1.9|log 8.6 4 1.1 1.4|log 7 -2 .3 1.2|@ruin 9 7|~reeds -8 0|rubble -4 -5 0 1.2'),
    C: ruinHall('Halle der Kupferplatten', 12.4, 15, [-1.6, 5], 'A 6.4 4 3.4 2.4', 'forge_ruin 5.6 6.4 0 .8|@cargo -6 5.4|sun_link -7.6 0 .4 .7|crate 7.6 1 .3|prop_beam -4 8 .2 1.2|blocks 7 -3 .4|barrel 8.4 -.6'),
    D: ruinHall('Rampe hinter dem Tempel', 13.4, 11.4, undefined, 'M -7 0 3 4|Bc 0 2.1 3.4 3', '~statue_broken 0 2.1 .3 2.4|cart 7 4 -.5|haystack -8 1|@cargo 7.4 -1'),
    G: yard('Turmkammer der Dachdecker', round(9.4), G.moss, 'Wo 0 1 5 4', 'table -2 5.6 .2|log 4 5 .8 .9|@cargo -6 2|crate 5.6 2 .4|woodpile 6 -1 -.8|barrel -5 -2', { rough: 0.5, rim: { fill: F.ruin, w: 2.4, gaps: 0.2 } }),
  },
  end(c) { yonder(c, [['pillar', 72, 96, 0, 1.5], ['pillar', 64, 90, 0, 1.5], ['pillar_broken', 70, 82, 0, 1.5], ['tower_ruin', 74, 60, 0, 1.2], ['statue_giant', 110, 46, 0, 1.2], ['arch', 88, 34, 0.2, 1.6], ['log', 66, 70, 0.5, 1.6], ['house_ruin', 118, 82]]); },
};

// ---------------------------------------------------------------- Das Schwarze Becken: ein enger Rundweg um einen Abgrund, in dem das Wasser schwarz geworden ist
const POOL = { x: 68, z: 66 };
const shore = (name: string, r: number, mark: [number, number] | undefined, soil: string, list: string) => hall(name, round(r), G.stone, { ...coreOf(soil), rough: 0.8, mark: mark && off(...mark), shape: (x) => { lay(x, round(r * 0.8), G.corrupted, 2.2); lay(x, round(r * 0.36), G.stone, 0.6); ground(x, soil); }, dress: (x) => { things(x, list); hem(x, 0.9, 3.8, ['crystal_violet', 'skull_pile', 'rune_stone', null, 'bones'], { keep: 0.7, light: false }); } });
const blackwater: Place = {
  green: 0, way: { main: G.stone, inner: G.corrupted, half: 3.8, rough: 0.7, edge: (s, _l, i, side, half) => { if (i % 2) s.put(i % 4 === 1 ? 'chain_pillar' : 'crystal_violet', side * (half + 0.8), 0, 0, { inSolid: true, scale: 0.9, light: i % 4 === 3 && side > 0 ? '#a53cff' : false }); } },
  land(c) { fillAll(c, (x, z) => { const d = exact.hypot(x - POOL.x, z - POOL.z) + (c.noise(x, z, 8, 54) - 0.5) * 6; return d < 34 ? F.void : c.noise(x, z, 14, 55) > 0.52 ? F.cliff : F.ruin; }); },
  rooms: {
    S: shore('Portal am Schwarzen Becken', 11, undefined, 'To 0 0 3', '~arch 0 7.6 0 1.4|lantern -4 5|lantern 4 5|@altar 6.4 2|chain_pillar -7.6 1'),
    A: shore('Riss der Brut', 12, [-1, 5], 'Vo 7.4 -1.4 2.6 3', 'monolith 4.4 6.4 0 1.4|~chain_pillar 7.4 2.6 0 1.1|~crystal_violet 7.4 -1.6 0 1.4|chain_pillar -7.4 2|skull_pile -5 5.4|eclipse_shard -7 -3 0 .9'),
    B: shore('Westliche Klippe', 9.4, undefined, 'Co 0 0 4 3', 'chain_pillar -4.4 5|@graves 1.4 6|skull_pile 6 1|crystal_violet -6.4 0 0 1.2'),
    C: shore('Riss der Wächter', 12, [2, 5], 'Vo -7.6 -1 2.6 3', 'statue -5 6.4 .1 1.6|statue_broken 6.4 5.4 -.2 1.6|monolith -8 3.4 0 1.3|@arms 7 1.4|~chain_pillar -7.6 -3.6 0 1.1'),
    D: shore('Nördliche Klippe', 9.4, undefined, 'Co 0 0 4 3', 'chain_pillar 4.6 5|coffin -3 6 .2|coffin -5.4 4 .6|candles -1 5.4|crystal_violet 6.4 0 1 1.2'),
    E: shore('Riss der Schatten', 12, [2.4, 4.4], 'Vo -7 1 2.8 3', '~monolith -7.4 4 0 1.5|eclipse_shard 7.6 2 0 1.3|chain_pillar -2.6 7.4|chain_pillar 6.4 6|skull_pile 7 -2|~crystal_violet -7 0 0 1.5'),
  },
  end(c) { mass(c, sdCircle(POOL.x, POOL.z, 7), POOL, 10, F.ruin, 1.4); yonder(c, [['monolith', POOL.x, POOL.z, 0, 2.6], ['rift', POOL.x + 3.4, POOL.z + 2, 0, 1.6], ['chain_pillar', POOL.x - 4, POOL.z + 2, 0, 1.5], ['chain_pillar', POOL.x + 2, POOL.z - 5, 0, 1.5]]); },
};

// ---------------------------------------------------------------- Die letzte Barrikade: ein breites Feld, das nach hinten enger wird; quer davor stehen drei Sperren
const barricade = (x: RoomCtx, off: number, half: number, rot: number) => { // zwei Hälften mit Durchgang in der Mitte
  const s = exact.sin(rot), c = exact.cos(rot); for (const k of [-1, 1]) for (let d = 3; d <= half; d += 2.7) { const kind = (['cart', 'fence', 'crate', 'fence', 'log'] as const)[Math.round(d) % 5]!; x.c.prop(kind, x.room.x + s * off + c * d * k, x.room.z + c * off - s * d * k, { rot: rot + x.rng.range(-0.3, 0.3), scale: 1.05, ...(kind === 'log' ? { variant: 0 } : {}) }); }
};
const field = (name: string, form: Shape, mark: [number, number], soil: string, list: string, wall: [number, number, number]) => hall(name, form, G.dirt, { ...coreOf(soil), rough: 1.4, rim: { fill: F.ruin, w: 2.6, gaps: 0.2 }, mark: off(...mark), shape: (x) => { lay(x, round(x.room.r * 0.6), G.stone, 2.4); ground(x, soil); }, dress: (x) => { things(x, list); barricade(x, ...wall); hem(x, 1, 4, ['bones', 'banner_torn', 'rubble', 'weapon_rack', null, 'skull_pile'], { keep: 0.6 }); } });
const talla: Place = {
  green: 0.2, way: { main: G.dirt, inner: G.stone, half: 4.6, rough: 1.2, edge: (s, _l, i, side, half) => { if (i % 2) s.put(i % 4 === 1 ? 'banner_torn' : 'bones', side * (half - 0.4), 0); } },
  land(c, p) { fillAll(c, (x, z) => (c.noise(x, z, 18, 56) > 0.6 ? F.water : F.ruin)); moat(c, p, 3, F.wall); },
  rooms: {
    S: yard('Lagerplatz der Schüler', oval(12, 11, 0.3), G.dirt, 'Po 0 0 3.4|So 8 -2 2.4 2.4', '@camp -4 6|tent 3 7 -.1|campfire 5.4 2|@arms -7 2.4|@cargo 7 4.4|garden_bench 6 -.4 2.6', { rough: 1 }),
    // Die erste Sperre ist die längste, ihre Fahnen stehen noch
    A: field('Erste Barrikade: Jonna', oval(18, 15.4, 0.2), [2, 6], 'So 9 -4 3 3|Vo -10 -2 2.8 2.4|Vc 0 0 4 3.2', '~tower_ruin 0 0 0 1|banner -3 8.4 0 1.4|banner 6 7.6 0 1.4|statue_broken -7 6 .2 1.5|@arms 9 4|@graves -8.6 2.6|skull_pile 5 -7', [-5.4, 11, HALF + 0.5]),
    B: field('Zweite Barrikade: Pell', oval(14, 12.4, 0.6), [-1.4, 5], 'Bo 8 -1 3 2.8', 'banner 2.4 8 0 1.4|~tower_ruin 8 9 0 .9|@cargo -7 4.4|barrel 5 5.4|~driftwood 8 -1|bones -6 -3', [-4.6, 9, 2.6]),
    C: yard('Graben', oval(11, 9, 1.2), G.dirt, 'So 0 -4 5 2|Vo -6 3 2.4 2', 'cart 3 5.4 -.4|skull_pile -3 6|@ruin 6 2|weapon_rack 6 -2 -.8|bones -5 -2', { rough: 1.2, rim: { fill: F.ruin, w: 2, gaps: 0.2 } }),
    D: field('Letzte Barrikade: Oda', oval(13, 12, 0.4), [0, 5], 'M -8 0 2.6 3', '~gatehouse 0 11 0 .8|banner -5 6.4 0 1.5|banner 5 6.4 0 1.5|brazier -7.4 3|brazier 7.4 3|@arms 8 -.6|coffin -8 -.4 .6', [5, 8, -0.8]),
  },
};

// ---------------------------------------------------------------- Der Korallengarten: Beete und Teiche wie Knospen an einem Ast, eingefasst von Korallenhecken
const bed = (name: string, r: number, mark: [number, number] | undefined, soil: string, list: string, petals: number) => hall(name, join(round(r * 0.8), ...Array.from({ length: petals }, (_, i) => { const a = (i / petals) * Math.PI * 2 + r; return round(r * 0.46, exact.sin(a) * r * 0.62, exact.cos(a) * r * 0.62); })), G.moss, { ...coreOf(soil), rough: 0.6, mark: mark && off(...mark), shape: (x) => { lay(x, round(r * 0.36), G.tile, 0); ground(x, soil); }, dress: (x) => { things(x, list); hem(x, 0.8, 2.6, ['coral', 'coral', 'kelp', 'coral', 'flower_bed', 'coral'], { keep: 0.85 }); } });
const corals: Place = {
  green: 0.5, way: { main: G.stone, side: G.moss, half: 3.2, rough: 0.5, edge: (s, _l, i, side, half) => { s.put(i % 3 ? 'coral' : 'kelp', side * (half + 0.5), 0, 0, { inSolid: true, collide: 0, scale: 1 + (i % 2) * 0.4 }); } },
  land(c, p) { fillAll(c, () => F.water); for (const [x, z, r] of [[118, 34, 9], [28, 84, 9], [58, 26, 12], [112, 112, 11], [30, 26, 10], [76, 92, 8]] as const) mass(c, sdCircle(x, z, r), { x, z }, r + 5, F.cliff, 2.4); moat(c, p, 3, F.water); },
  rooms: {
    S: bed('Pforte des Korallengartens', 12, undefined, 'So -7 -1 2.4 3', 'arch 0 7.4 0 1.3|statue -4.4 6 0 1.3|@green 5.6 4.6|coral -7 -.6 0 1.8|coral 7.6 0 1 1.4', 4),
    A: bed('Beet der Roten Äste', 13.4, [2, 5], 'Bo 8 0 2.8 3|So -7.4 -2 3 2.6|Bc 0 0 3.4 3', '~coral 0 0 0 4|coral -5 6.4 0 2.6|coral 6.4 6 1 2.2|~coral 8 0 2 1.8|well -8.4 2.4|coral -7.4 -2.4 2 1.4|garden_bench -2 7.6', 5),
    B: bed('Teich der Quallen', 12, undefined, 'So 0 6 5 2', '~coral -3 6.4 0 1.6|~coral 3 6.4 1 1.6|garden_bench -6.4 3 .6|garden_bench 6.4 3 -.6|sundial 6.6 -1 0 1.3', 4),
    C: bed('Beet der Fächer', 13.4, [-2, 5], 'Bo -8 0 2.8 3|Sr 0 0 8.4 6.6', 'coral 4 7 0 2.6|coral -6 6 1 2|@clams 7.4 2.4|~coral -8 0 2 1.6|coral 7 -4 0 1.6', 6),
    // Die Koralle, wegen der alle kommen, leuchtet mitten im Beet
    D: bed('Beet der Heilkoralle', 13.4, [0, 4.4], 'Bo 0 8.6 4 2.7|So 8 -1 2.6 3', '~coral 0 8.6 0 3.2|coral -5.6 6 1 2.4|coral 5.6 6 2 2.4|crystal_blue -3 6.2 0 1.1|crystal_blue 3 6.2 1 1.1|statue -8 2 .4 1.4|coral 8 -1 0 1.5', 5),
    G: bed('Knospe im Süden', 10, undefined, 'So -4 3 2.6 2', 'coral -4 4 0 2.2|shells 3 5|coral 5.4 2 1 1.4', 3), H: bed('Knospe im Westen', 10, undefined, 'So 4 3 2.6 2', 'coral 4 4 0 2.2|kelp -3 5|coral -5.4 2 1 1.4', 3), K: bed('Knospe im Osten', 10, undefined, 'So 0 5 3 1.6', 'coral 0 5.6 0 2.2|coral -4 4 1 1.4|coral 5 3 2 1.4', 3),
  },
  end(c) { for (const [x, z, s] of [[118, 34, 4], [28, 84, 3.4], [58, 26, 4.4], [112, 112, 4], [30, 26, 3.6], [76, 92, 3]] as const) yonder(c, [['coral', x, z, x, s, FLAT], ['coral', x + 3.6, z + 2, z, s * 0.6, FLAT], ['coral', x - 3.4, z + 2.6, 0, s * 0.5, FLAT], ['rock_large', x + 1, z - 4]]); },
};

// ---------------------------------------------------------------- Das Pfahldorf: viele kleine Plattformen dicht beieinander, Hütten auf Pfählen, überall hängen Netze
const deckOf = (name: string, form: Shape, mark: [number, number] | undefined, soil: string, list: string) => yard(name, form, G.wood, soil, list, { rough: 0, mark, dress: (x) => { hem(x, 0.7, 5, ['barrel', null, 'mooring', 'crate', null, 'lantern'], { keep: 0.6 }); } });
const netman: Place = {
  green: 0.3, way: { main: G.wood, half: 2.8, rough: 0, edge: (s, _l, i, side, half) => { if (i % 2) s.put('mooring', side * (half + 0.2), 0, 0, { inSolid: true, collide: 0 }); else s.put('kelp', side * (half + 1.6), 0, 0, { inSolid: true, collide: 0, scale: 1.3 }); } },
  land(c) { fillAll(c, (x, z) => (Math.min(x, c.w - x, z, c.h - z) < 3 + c.noise(x, z, 10, 57) * 6 ? F.forest : F.water)); },
  rooms: {
    S: deckOf('Rand des Pfahldorfs', join(rect(10, 8, 0.1), rect(6, 10, 0.1, 0, 2, 0)), undefined, 'B 7.4 -1 2.7 3', '~stilt_hut 0 8 0 .85|@fish -5 4|~boat 7.4 -1 .2|lantern 3.4 5|mooring 4.4 1'),
    A: deckOf('Haus der Korbflechter', rect(9, 8, -0.15), undefined, '', '~stilt_hut -2 7 .1 .85|sacks 3 5.4 .2|urn 4.4 5|fish_rack 6 2.4 -.6|barrel -5.4 2'),
    // Netze wie Segel, der ganze Platz ist eine Werkstatt
    B: deckOf('Platz der Hängenden Netze', join(rect(12.4, 9.6, 0.1), rect(8, 12.6, 0.1, 0, 1, 0)), [0, 5], 'B 7.4 0 2.8 2.8', 'net_rack -4.4 6.6 .1 1.3|net_rack 4.6 6.6 -.1 1.3|net_rack -8 2.4 .7 1.2|nets -6.6 -2 .8|~buoy 7.4 0|mast 0 9 0 .9|@cargo 7 4'),
    C: deckOf('Räucherhaus', rect(9, 8.4, 0.2), undefined, '', 'smoke_hut -1.6 6 0 .95|fish_rack 3.6 5 -.2|firewood 5.6 3 -.5|fish_rack -6 2 .6|barrel 6 .4'),
    D: deckOf('Fischmarkt auf Pfählen', join(rect(12.6, 9.4, -0.1), rect(7.6, 12.4, -0.1, 0, -2, 0)), [2, 5], 'B -7.6 -1 2.8 2.8|Bc 0 2.1 3.4 3', '~boat 0 2.1 .5 1.6|@camp -4 6.4|table 5.4 5.6 -.2|fish_rack 7.8 4 -.4|table 8 1 -.7|barrel 7 -1|@fish -7.4 3|~boat -7.6 -1 .3 .9'),
    E: deckOf('Bootsschuppen', rect(9, 8.4, -0.2), undefined, 'B 0 6 3 2.7', '~boat 0 6 1.5|~stilt_hut 6 6.4 -.2 .75|woodpile -5.4 1.6 .8|barrel 6 1|nets -5.6 1 .8'),
    // Hier hängt das größte Netz von allen. Man geht darunter durch
    F: deckOf('Haus des Netzfischers', join(rect(13.6, 10.6, 0.1), rect(9.4, 13.4, 0.1)), [-1, 5], 'B 8 -2 2.8 3', '~stilt_hut -6.6 8.4 .1 1.1|net_rack -9.4 3 .6 1.4|net_rack 5.4 6.6 -.2 1.4|nets -8 1.4 .8|skull_pile 7.6 2.4|anchor -8 -2 .5|~kelp 8 -2 0 1.3'),
  },
  end(c) { yonder(c, [['stilt_hut', 98, 36, 0, 1.1], ['stilt_hut', 118, 52, 0.2, 1], ['stilt_hut', 24, 92, 0.1, 1.1], ['stilt_hut', 98, 112, 0, 1], ['stilt_hut', 20, 64, 0.3, 0.9], ['net_rack', 92, 56, 0, 1.4], ['net_rack', 34, 104, 0.3, 1.4], ['boat', 84, 20, 0.8, 1.2], ['boat', 126, 74, 0.3, 1.2], ['jetty', 108, 40, 0.4], ['buoy', 48, 110]]); row(c, { x: 88, z: 30 }, { x: 128, z: 30 }, 6, ['mooring', 'kelp'], { inSolid: true, collide: 0 }); },
};

// ---------------------------------------------------------------- Die Taucherglocken: runde Kammern wie Perlen an einer Schnur, rundum nichts als schwarze Tiefe
const bead = (name: string, r: number, mark: [number, number] | undefined, soil: string, list: string) => hall(name, round(r), G.tile, { ...coreOf(soil), rough: 0, rim: { fill: F.wall, w: 1.8, gaps: 0.02, all: true }, mark: mark && off(...mark), shape: (x) => { lay(x, minus(round(r * 0.6), round(r * 0.6 - 0.9)), G.stone, 0); ground(x, soil); }, dress: (x) => { things(x, list); wreath(x, r - 1.2, 12, ['chain_pillar', null, 'lantern', null], { gap: 0.5, scale: 0.8 }); } });
const divers: Place = {
  green: 0, way: { main: G.stone, half: 2.8, rough: 0, edge: (s, _l, i, side, half) => { s.put(i % 3 ? 'bridge_rail' : 'chain_pillar', side * (half + 0.1), 0, HALF, { inSolid: true, ...(i % 3 ? {} : { scale: 0.7 }) }); } },
  land(c) { fillAll(c, () => F.void); for (const [x, z, r] of [[16, 74, 10], [60, 56, 7], [128, 18, 8], [128, 112, 10], [84, 116, 7]] as const) mass(c, sdCircle(x, z, r), { x, z }, r + 5, F.cliff, 2.4); },
  rooms: {
    S: bead('Obere Taucherkammer', 12, undefined, 'Wo 0 0 5 4', '~bell_frame -1 10 0 1|@pumps -7.6 5|@cargo 6 7|garden_bench -10 0 .9|pipes 9.6 2 -.8'),
    A: bead('Luftkammer mit Bänken', 9.4, undefined, 'Wo 0 0 4 4', 'garden_bench -4 4.4 .3|garden_bench 4 4.4 -.3|pipes 0 6.4|barrel -6 1|urn 6 1'),
    // Pumpen im Kreis, in der Mitte bleibt man trocken
    B: bead('Pumpenkammer', 12, [-1, 4.6], 'Bo 7.6 -1 2.7 3|S -7.4 -2 2.4 2.4', '@pumps -5 6|bath_stove 5 6 -.2 1.2|pipes 7.4 3.6 -.4|gearwork -7.6 2 .6|~chain_link 7.6 -1 .4 .8|pipes 2 7.6 0 1.2'),
    C: bead('Luftkammer der Helme', 9.4, undefined, 'Wo 0 0 4 4', '@arms -2 5.6|barrel 4 4.6|barrel 5.2 3.6|table -5.6 1 .8|chain_link 5.8 0 .5 .7'),
    D: bead('Kammer der Winde', 12, [2, 4.4], 'Bo 7.8 0 3 3.2', '~bell_frame 8 .6 -.3 1|gearwork -3 7.4 0 1.3|gearwork 6 6.4 -.4 1.1|chain_link -7 1 .5|chain_pillar -6.4 5.4|@cargo -6 -4'),
    E: bead('Luftkammer der Vorräte', 9.4, undefined, 'Wo 0 0 4 4', '@cargo -3 5.4|flour_sacks 3.6 5 -.2|cask 6 1.4 -.6|crate -5.8 1 .3'),
    F: bead('Geflutete Kammer', 12, [-2, 4.4], 'Sr 0 0 10.4 5.4|T 0 -7 2 3.4', '~anchor 5 6 -.2 1.3|@reef -6.4 5|coral 8 1 0 1.6|kelp -8 -1|giant_clam 7 -3 -.4 1.3|~chain_pillar 0 8 0 1.1'),
    // Unter dieser Glocke atmete früher eine ganze Mannschaft
    G: bead('Die große Taucherglocke', 11.4, undefined, 'Bo 0 6.8 4 2.8|Bc 0 0 3 2.8', '~bell_frame 0 0 0 1.8|~bell_frame 0 7.8 0 1.4|chain_pillar -5.6 5 0 1.3|chain_pillar 5.6 5 0 1.3|bell_rope 7 1|@cargo -6.6 0'),
  },
  end(c) { yonder(c, [['bell_tower', 16, 74, 0, 1.2], ['bell_frame', 60, 56, 0, 1.8], ['chain_pillar', 128, 18, 0, 2], ['bell_frame', 128, 112, 0, 2], ['anchor', 84, 116, 0, 2]]); },
};
export const FREE3: Record<string, Place> = { q_sanctum_copper: copper, q_sanctum_blackwater: blackwater, q_sanctum_talla: talla, q_ash_corals: corals, q_ash_netman: netman, q_cit_divers: divers };
