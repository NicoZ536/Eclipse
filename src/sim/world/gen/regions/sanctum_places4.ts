/** Versunkenes Heiligtum: eingestürztes Tempeldach, Schwarzes Becken, letzte Barrikade, Korallengarten, Pfahldorf, Taucherglocken. */
import { exact as Math } from '../../../../core/exact';
import { sdBox, sdCircle } from '../canvas';
import type { RoomCtx } from '../stage';
import { F, G, bits, fillAll, hall, hem, join, lay, mass, minus, moat, oct, oval, rect, round, row, wreath, yonder, type Bit, type Place, type Shape } from './sanctum_own';

const HALF = Math.PI / 2, FLAT = { collide: 0 } as const;

// ---------------------------------------------------------------- Das eingestürzte Dach: zwei Hallen über Eck, voller Balken, Kupferplatten und gestürzter Säulen
const debris = (x: RoomCtx, hw: number, hd: number) => { for (const [a, b] of [[-0.8, -0.72], [-0.3, -0.84], [0.42, -0.8], [0.84, -0.4], [-0.86, 0.2], [0.82, 0.62], [-0.7, 0.8]] as const) { const dx = a * hw, dz = b * hd; bits(x, [[x.rng.chance(0.5) ? 'rubble' : 'pillar_broken', dx, dz, dx, 1.1]]); } };
const ruinHall = (name: string, hw: number, hd: number, mark: [number, number] | undefined, list: Bit[]) => hall(name, rect(hw, hd), G.stone, { rough: 0.5, rim: { fill: F.ruin, w: 3, gaps: 0.1 }, mark, shape: (x) => { lay(x, rect(hw - 3, hd - 3), G.tile, 2.2); lay(x, oval(hw * 0.4, hd * 0.3, 0.4, hw * 0.4, hd * 0.5), G.shallow, 1); }, dress: (x) => { bits(x, list); debris(x, hw, hd); hem(x, 1.1, 5, ['vines', 'rubble', null, 'fern'], { keep: 0.6 }); } });
const copper: Place = {
  green: 0.4, way: { main: G.stone, inner: G.tile, half: 5.4, side: G.moss, rough: 0.6 },
  land(c, p) { fillAll(c, (x, z) => (c.noise(x, z, 17, 53) > 0.55 ? F.cliff : F.water)); moat(c, p, 7, F.ruin); mass(c, sdBox(96, 48, 26, 20, 0.2), { x: 96, z: 48 }, 50, F.water, 3); },
  rooms: {
    S: hall('Vor dem Tempeltor', oct(10), G.stone, { rough: 0.3, rim: { fill: F.wall, w: 2, gaps: 0.3 }, dress: (x) => { bits(x, [['pillar', -7, -5.4, 0, 1.4], ['pillar', -1.6, -7.6, 0, 1.4], ['pillar_broken', 5, -6.8, 0, 1.4], ['lantern', 7.6, -2]]); hem(x, 1, 5, ['vines', 'rubble']); } }),
    A: ruinHall('Halle unter dem Balken', 15, 11, [-4, -6.6], [['prop_beam', 2, -7.4, 0.1, 1.2], ['prop_beam', 6, -7, -0.2, 1.2], ['log', -9, -6.6, 0.4, 1.3, { variant: 1 }], ['drop_hammer', 10, -6.4, -0.2, 0.9]]),
    B: ruinHall('Halle des Gestürzten Königs', 16, 12, [5.4, -6.4], [['statue_giant', -8, -9.6, 0.5, 1.1, { inSolid: true }], ['statue_broken', -3, -7, 0.8, 1.8], ['log', 11, -5, 1.1, 1.4, { variant: 1 }], ['log', 9.4, 5, 0.3, 1.2, { variant: 1 }]]),
    C: ruinHall('Halle der Kupferplatten', 12, 15, [-5, -5.6], [['forge_ruin', 4.4, -12.4, 0, 0.8], ['crate', -8.6, -9, 0.3, 1.1], ['crate', -6.8, -10.2, 0.8], ['prop_beam', 8, -6, -0.3, 1.2], ['barrel', 9, 3], ['log', -8, 7, 0.2, 1.3, { variant: 1 }]]),
    D: ruinHall('Rampe hinter dem Tempel', 13, 11, undefined, [['cart', 8, -5, -0.5], ['weapon_rack', -5, -8, 0.1], ['brazier', 1.4, -8.4], ['haystack', -9.4, -4]]),
    G: hall('Turmkammer der Dachdecker', round(8.6), G.moss, { rough: 0.5, rim: { fill: F.ruin, w: 2.4, gaps: 0.2 }, dress: (x) => { bits(x, [['table', -3.6, -4.8, 0.2], ['log', 4.4, -4.6, 0.8, 0.9, { variant: 1 }]]); hem(x, 1, 3.4, ['crate', 'rubble', 'fern', 'barrel']); } }),
  },
  end(c) { yonder(c, [['pillar', 72, 96, 0, 1.5], ['pillar', 64, 90, 0, 1.5], ['pillar_broken', 70, 82, 0, 1.5], ['tower_ruin', 74, 60, 0, 1.2], ['statue_giant', 110, 46, 0, 1.2], ['arch', 88, 34, 0.2, 1.6], ['log', 66, 70, 0.5, 1.6], ['house_ruin', 118, 82]]); },
};

// ---------------------------------------------------------------- Das Schwarze Becken: ein enger Rundweg um einen Abgrund, in dem das Wasser schwarz geworden ist
const POOL = { x: 68, z: 66 };
const shore = (name: string, r: number, mark: [number, number] | undefined, list: Bit[]) => hall(name, round(r), G.stone, { rough: 0.8, mark, shape: (x) => { lay(x, round(r * 0.8), G.corrupted, 2.2); lay(x, round(r * 0.36), G.stone, 0.6); }, dress: (x) => { bits(x, list); hem(x, 0.9, 3.8, ['crystal_violet', 'skull_pile', 'rune_stone', null, 'bones'], { keep: 0.7, light: false }); } });
const blackwater: Place = {
  green: 0, way: { main: G.stone, inner: G.corrupted, half: 3.8, rough: 0.7, edge: (s, _l, i, side, half) => { if (i % 2) s.put(i % 4 === 1 ? 'chain_pillar' : 'crystal_violet', side * (half + 0.8), 0, 0, { inSolid: true, scale: 0.9, light: i % 4 === 3 && side > 0 ? '#a53cff' : false }); } },
  land(c) { fillAll(c, (x, z) => { const d = Math.hypot(x - POOL.x, z - POOL.z) + (c.noise(x, z, 8, 54) - 0.5) * 6; return d < 34 ? F.void : c.noise(x, z, 14, 55) > 0.52 ? F.cliff : F.ruin; }); },
  rooms: {
    S: shore('Portal am Schwarzen Becken', 10, undefined, [['lantern', -4, -6.6], ['lantern', 4, -6.8], ['brazier', 6.8, 3]]),
    A: shore('Riss der Brut', 11.5, [-4.4, -5.6], [['monolith', 4.6, -7.8, 0, 1.3], ['chain_pillar', -8.6, -1]]),
    B: shore('Westliche Klippe', 8.5, undefined, [['chain_pillar', -4.6, -4.4], ['skull_pile', 3.6, -5]]),
    C: shore('Riss der Wächter', 11.5, [3.6, -6.4], [['monolith', -5.6, -7.4, 0, 1.3], ['statue_broken', 8.6, -3, -0.2, 1.4]]),
    D: shore('Nördliche Klippe', 8.5, undefined, [['chain_pillar', 4.6, -4.6], ['coffin', -3.6, -5.2, 0.2]]),
    E: shore('Riss der Schatten', 11.5, [5.4, -5], [['monolith', -1.6, -8.6, 0, 1.4], ['eclipse_shard', 8.6, -1, 0, 1.2], ['chain_pillar', -7.4, -4.4]]),
  },
  end(c) { mass(c, sdCircle(POOL.x, POOL.z, 7), POOL, 10, F.ruin, 1.4); yonder(c, [['monolith', POOL.x, POOL.z, 0, 2.6], ['rift', POOL.x + 3.4, POOL.z + 2, 0, 1.6], ['chain_pillar', POOL.x - 4, POOL.z + 2, 0, 1.5], ['chain_pillar', POOL.x + 2, POOL.z - 5, 0, 1.5]]); },
};

// ---------------------------------------------------------------- Die letzte Barrikade: ein breites Feld, das nach hinten enger wird; quer davor stehen drei Sperren
const barricade = (x: RoomCtx, off: number, half: number, rot: number) => { // zwei Hälften mit Durchgang in der Mitte
  const s = Math.sin(rot), c = Math.cos(rot); for (const k of [-1, 1]) for (let d = 3; d <= half; d += 2.7) { const kind = (['cart', 'fence', 'crate', 'fence', 'log'] as const)[Math.round(d) % 5]!; x.c.prop(kind, x.room.x + s * off + c * d * k, x.room.z + c * off - s * d * k, { rot: rot + x.rng.range(-0.3, 0.3), scale: 1.05, ...(kind === 'log' ? { variant: 0 } : {}) }); }
};
const field = (name: string, form: Shape, mark: [number, number], list: Bit[], wall: [number, number, number]) => hall(name, form, G.dirt, { rough: 1.4, rim: { fill: F.ruin, w: 2.6, gaps: 0.2 }, mark, shape: (x) => lay(x, round(x.room.r * 0.6), G.stone, 2.4), dress: (x) => { bits(x, list); barricade(x, ...wall); hem(x, 1, 4, ['bones', 'banner_torn', 'rubble', 'weapon_rack', null, 'skull_pile'], { keep: 0.6 }); } });
const talla: Place = {
  green: 0.2, way: { main: G.dirt, inner: G.stone, half: 4.6, rough: 1.2, edge: (s, _l, i, side, half) => { if (i % 2) s.put(i % 4 === 1 ? 'banner_torn' : 'bones', side * (half - 0.4), 0); } },
  land(c, p) { fillAll(c, (x, z) => (c.noise(x, z, 18, 56) > 0.6 ? F.water : F.ruin)); moat(c, p, 3, F.wall); },
  rooms: {
    S: hall('Lagerplatz der Schüler', oval(11, 10, 0.3), G.dirt, { rough: 1, dress: (x) => { bits(x, [['tent', -4.6, -6, 0.2], ['tent', 3.4, -7, -0.1], ['campfire', 6, 4, 0, 1, { light: '#ffa04e' }], ['weapon_rack', -8.4, -1, 0.8]]); hem(x, 1, 4, ['crate', 'barrel', 'reeds', null]); } }),
    A: field('Erste Barrikade: Jonna', oval(18, 15, 0.2), [4, -8.6], [['banner', 0, -11, 0, 1.4], ['banner', 8.6, -9.4, -0.1, 1.4], ['statue_broken', -9, -8.6, 0.1, 1.4], ['cart', -12, 2, 0.6]], [-5.4, 11, HALF + 0.5]),
    B: field('Zweite Barrikade: Pell', oval(14, 12, 0.6), [-5.4, -6], [['banner', -1.6, -9.4, 0, 1.4], ['tower_ruin', 6.4, -10.4, 0, 0.9, { inSolid: true }], ['barrel', 9, -4], ['barrel', 9.8, -2.6]], [-4.6, 9, 2.6]),
    C: hall('Graben', oval(10, 8, 1.2), G.dirt, { rough: 1.2, rim: { fill: F.ruin, w: 2, gaps: 0.2 }, dress: (x) => { bits(x, [['cart', -5, -3.6, 0.8], ['skull_pile', 4.6, -4.6]]); hem(x, 1, 3.4, ['bones', 'fence', 'rubble']); } }),
    D: field('Letzte Barrikade: Oda', oval(12.6, 11.4, 0.4), [0.6, -6.6], [['gatehouse', -5, -10.6, 0, 0.8, { inSolid: true }], ['banner', 5, -8.6, -0.1, 1.5], ['brazier', 8.6, -4.4], ['brazier', -8.8, -3]], [5, 8, -0.8]),
  },
};

// ---------------------------------------------------------------- Der Korallengarten: Beete und Teiche wie Knospen an einem Ast, eingefasst von Korallenhecken
const bed = (name: string, r: number, mark: [number, number] | undefined, list: Bit[], petals: number) => hall(name, join(round(r * 0.8), ...Array.from({ length: petals }, (_, i) => { const a = (i / petals) * Math.PI * 2 + r; return round(r * 0.46, Math.sin(a) * r * 0.62, Math.cos(a) * r * 0.62); })), G.moss, { rough: 0.6, mark, shape: (x) => { lay(x, minus(round(r * 0.62), round(r * 0.36)), G.shallow, 0.4); lay(x, round(r * 0.36), G.tile, 0.3); }, dress: (x) => { bits(x, list); hem(x, 0.8, 1.9, ['coral', 'coral', 'kelp', 'coral', 'flower_bed', 'coral'], { keep: 0.85 }); } });
const corals: Place = {
  green: 0.5, way: { main: G.stone, side: G.moss, half: 3.2, rough: 0.5, edge: (s, _l, i, side, half) => { s.put(i % 3 ? 'coral' : 'kelp', side * (half + 0.5), 0, 0, { inSolid: true, collide: 0, scale: 1 + (i % 2) * 0.4 }); } },
  land(c, p) { fillAll(c, () => F.water); for (const [x, z, r] of [[118, 34, 9], [28, 84, 9], [58, 26, 12], [112, 112, 11], [30, 26, 10], [76, 92, 8]] as const) mass(c, sdCircle(x, z, r), { x, z }, r + 5, F.cliff, 2.4); moat(c, p, 3, F.water); },
  rooms: {
    S: bed('Pforte des Korallengartens', 11, undefined, [['arch', -5, -5, 0, 1.2], ['statue', 4.6, -6, 0, 1.2]], 4),
    A: bed('Beet der Roten Äste', 13, [2.4, -6.8], [['coral', -6.6, -6, 0, 2.6], ['coral', 8.6, -4, 1, 2.2], ['well', -8.6, 2, 0, 1]], 5),
    B: bed('Teich der Quallen', 11, undefined, [['sundial', -4.6, -5, 0, 1.3], ['garden_bench', 5, -5.2, -0.3]], 4),
    C: bed('Beet der Fächer', 13, [-5, -5.6], [['coral', 4, -8.6, 0, 2.6], ['coral', -9.4, 0.6, 1, 2], ['giant_clam', 8.6, -4, 0, 1.6]], 6),
    D: bed('Beet der Heilkoralle', 13, [-0.6, -5.4], [['coral', -7.4, -5.6, 0, 3], ['coral', 5.6, -7.6, 1, 2.8], ['statue', 0, -9.8, 0, 1.4], ['crystal_blue', -4, -8.4, 0, 1]], 5),
    G: bed('Knospe im Süden', 9, undefined, [['coral', -4.6, -4, 0, 2]], 3), H: bed('Knospe im Westen', 9, undefined, [['coral', 4, -4.6, 0, 2]], 3), K: bed('Knospe im Osten', 9, undefined, [['coral', -4, -4.8, 0, 2]], 3),
  },
  end(c) { for (const [x, z, s] of [[118, 34, 4], [28, 84, 3.4], [58, 26, 4.4], [112, 112, 4], [30, 26, 3.6], [76, 92, 3]] as const) yonder(c, [['coral', x, z, x, s, FLAT], ['coral', x + 3.6, z + 2, z, s * 0.6, FLAT], ['coral', x - 3.4, z + 2.6, 0, s * 0.5, FLAT], ['rock_large', x + 1, z - 4]]); },
};

// ---------------------------------------------------------------- Das Pfahldorf: viele kleine Plattformen dicht beieinander, Hütten auf Pfählen, überall hängen Netze
const deckOf = (name: string, form: Shape, mark: [number, number] | undefined, list: Bit[]) => hall(name, form, G.wood, { rough: 0, mark, dress: (x) => { bits(x, list); hem(x, 0.7, 3.8, ['barrel', null, 'mooring', 'crate', null, 'lantern'], { keep: 0.6 }); } });
const netman: Place = {
  green: 0.3, way: { main: G.wood, half: 2.8, rough: 0, edge: (s, _l, i, side, half) => { if (i % 2) s.put('mooring', side * (half + 0.2), 0, 0, { inSolid: true, collide: 0 }); else s.put('kelp', side * (half + 1.6), 0, 0, { inSolid: true, collide: 0, scale: 1.3 }); } },
  land(c) { fillAll(c, (x, z) => (Math.min(x, c.w - x, z, c.h - z) < 3 + c.noise(x, z, 10, 57) * 6 ? F.forest : F.water)); },
  rooms: {
    S: deckOf('Rand des Pfahldorfs', join(rect(9, 7, 0.1), rect(5, 9, 0.1, 0, 2, 0)), undefined, [['net_rack', -5, -4.6, 0.2], ['stilt_hut', 3.4, -7.8, 0, 0.8, { inSolid: true }], ['boat', 6, 4, 0.5]]),
    A: deckOf('Haus der Korbflechter', rect(8, 7, -0.15), undefined, [['stilt_hut', -3.6, -5, 0.1, 0.8], ['fish_rack', 4.4, -4.6, -0.2]]),
    B: deckOf('Platz der Hängenden Netze', join(rect(12, 9, 0.1), rect(8, 12, 0.1, 0, 1, 0)), [-3, -7], [['net_rack', 3, -9.4, 0, 1.2], ['net_rack', 7.6, -6, -0.3, 1.2], ['net_rack', -9, -4.6, 0.5, 1.2], ['nets', 9.4, 2, -0.7], ['mast', 0, -10.6, 0, 0.9]]),
    C: deckOf('Räucherhaus', rect(8, 7.4, 0.2), undefined, [['smoke_hut', -3, -4.8, 0, 0.9], ['fish_rack', 4.6, -4.4, -0.3]]),
    D: deckOf('Fischmarkt auf Pfählen', join(rect(12.4, 8.6, -0.1), rect(7, 12, -0.1, 0, -2, 0)), [4.4, -5.6], [['sail_tent', -5, -7.6, 0.1, 1.1], ['fish_rack', -9.6, -2, 0.6], ['table', 8.6, -4, -0.4], ['nets', -8, 5, 0.6]]),
    E: deckOf('Bootsschuppen', rect(8, 7.4, -0.2), undefined, [['boat', -3, -4.4, 0.4], ['stilt_hut', 4, -5.4, 0, 0.75]]),
    F: deckOf('Haus des Netzfischers', join(rect(13.4, 10, 0.1), rect(9, 13, 0.1)), [-5, -7], [['stilt_hut', 3.4, -11, 0, 1.05, { inSolid: true }], ['net_rack', -1.4, -10, 0, 1.3], ['net_rack', 9.6, -6, -0.4, 1.3], ['nets', -10.4, 0, 0.8], ['skull_pile', 9.4, 5], ['anchor', -8.4, 7, 0.6]]),
  },
  end(c) { yonder(c, [['stilt_hut', 98, 36, 0, 1.1], ['stilt_hut', 118, 52, 0.2, 1], ['stilt_hut', 24, 92, 0.1, 1.1], ['stilt_hut', 98, 112, 0, 1], ['stilt_hut', 20, 64, 0.3, 0.9], ['net_rack', 92, 56, 0, 1.4], ['net_rack', 34, 104, 0.3, 1.4], ['boat', 84, 20, 0.8, 1.2], ['boat', 126, 74, 0.3, 1.2], ['jetty', 108, 40, 0.4], ['buoy', 48, 110]]); row(c, { x: 88, z: 30 }, { x: 128, z: 30 }, 6, ['mooring', 'kelp'], { inSolid: true, collide: 0 }); },
};

// ---------------------------------------------------------------- Die Taucherglocken: runde Kammern wie Perlen an einer Schnur, rundum nichts als schwarze Tiefe
const bead = (name: string, r: number, mark: [number, number] | undefined, list: Bit[]) => hall(name, round(r), G.tile, { rough: 0, rim: { fill: F.wall, w: 1.8, gaps: 0.02, all: true }, mark, shape: (x) => { lay(x, minus(round(r), round(r - 1.3)), G.shallow, 0); lay(x, minus(round(r * 0.6), round(r * 0.6 - 0.9)), G.stone, 0); }, dress: (x) => { bits(x, list); wreath(x, r - 1.2, 12, ['chain_pillar', null, 'lantern', null], { gap: 0.5, scale: 0.8 }); } });
const divers: Place = {
  green: 0, way: { main: G.stone, half: 2.8, rough: 0, edge: (s, _l, i, side, half) => { s.put(i % 3 ? 'bridge_rail' : 'chain_pillar', side * (half + 0.1), 0, HALF, { inSolid: true, ...(i % 3 ? {} : { scale: 0.7 }) }); } },
  land(c) { fillAll(c, () => F.void); for (const [x, z, r] of [[16, 74, 10], [60, 56, 7], [128, 18, 8], [128, 112, 10], [84, 116, 7]] as const) mass(c, sdCircle(x, z, r), { x, z }, r + 5, F.cliff, 2.4); },
  rooms: {
    S: bead('Obere Taucherkammer', 10, undefined, [['bath_stove', -4.6, -5.4, 0.1], ['pipes', 3, -7], ['crate', 6.6, -3.4, 0.4]]),
    A: bead('Luftkammer mit Bänken', 8.5, undefined, [['garden_bench', -4, -4.4, 0.2], ['garden_bench', 3.4, -5, -0.1]]),
    B: bead('Pumpenkammer', 11.5, [-4.4, -6], [['pipes', 1.4, -9, 0, 1.2], ['bath_stove', 5.6, -7, -0.2, 1.1], ['gearwork', 9, -2, -0.6], ['pipes', -9, -2, 0.7]]),
    C: bead('Luftkammer der Helme', 8.5, undefined, [['weapon_rack', -4.4, -4.2, 0.3], ['barrel', 4.4, -4.4], ['barrel', 5.6, -3]]),
    D: bead('Kammer der Winde', 11.5, [5, -5.6], [['bell_frame', -3.4, -8, 0, 1.4], ['gearwork', -8.6, -3, 0.6, 1.1], ['chain_link', 8.6, 2, 0.6]]),
    E: bead('Luftkammer der Vorräte', 8.5, undefined, [['crate', -4.6, -4, 0.3], ['crate', -3, -5.4, 0.8], ['sacks', 4, -4.6, -0.2]]),
    F: bead('Geflutete Kammer', 11.5, [-5.4, -5], [['anchor', 4, -7.8, -0.2, 1.2], ['coral', 8, -4, 0, 1.5], ['coral', 0, -9, 0, 1.4], ['kelp', 9, 1]]),
    G: bead('Die große Taucherglocke', 10.5, undefined, [['bell_frame', -4.4, -5.6, 0, 1.9], ['chain_pillar', 3.6, -7.4, 0, 1.4], ['bell_rope', 6.6, -4]]),
  },
  end(c) { yonder(c, [['bell_tower', 16, 74, 0, 1.2], ['bell_frame', 60, 56, 0, 1.8], ['chain_pillar', 128, 18, 0, 2], ['bell_frame', 128, 112, 0, 2], ['anchor', 84, 116, 0, 2]]); },
};
export const FREE3: Record<string, Place> = { q_sanctum_copper: copper, q_sanctum_blackwater: blackwater, q_sanctum_talla: talla, q_ash_corals: corals, q_ash_netman: netman, q_cit_divers: divers };
