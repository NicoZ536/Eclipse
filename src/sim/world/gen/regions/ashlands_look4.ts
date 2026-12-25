/** Abschnitte freier Aufträge in den Aschelanden, Teil 3: Lazarett, Felsentheater, Weinkeller, Irrgarten, Sternwarte, Salzsee, Ziegelei, Karawanserei. */
import * as S from '../scenes';
import { ICED, THAWED } from '../canvas';
import { F, G, SOLID, arch, band, blob, bowl, court, dist, fwd, hypot, hero, lake, line, posts, rails, room, row, scenes, sdBox, sdCircle, set, square, type Look, type MapCanvas, type RoomCtx, type Scene, type Shape } from './ashlands_kit';

/** Einrichtung aus den verschneiten Häusern steht hier ohne Eis */
const thaw = (c: MapCanvas) => { for (const p of c.props) if (ICED.has(p.kind) && p.variant < THAWED) p.variant = THAWED + (p.kind === 'gearwork' ? 0 : p.variant); };

/** Knick: Fels in der Innenecke, damit der Weg durch die Mitte des Raums führt und niemand am Kampf vorbeiläuft */
const bend = (base: Shape, k = 0.55): Shape => (c, r, x, floor) => {
  base(c, r, x, floor); let dx = 0, dz = 0; for (const l of x.plan.links) if (l.kind === 'main' && (l.a === r || l.b === r)) { const o = l.a === r ? l.b : l.a, d = dist(o.x, o.z, r.x, r.z); dx += (o.x - r.x) / d; dz += (o.z - r.z) / d; }
  const n = hypot(dx, dz) || 1, at = { x: r.x + (dx / n) * r.r, z: r.z + (dz / n) * r.r }; c.block(sdCircle(at.x, at.z, r.r * k), at, r.r, SOLID.cliff, 0.4);
};

// Lazarett
const ward: Scene = (s) => { s.paint(3.6, G.wood, 0.2, 0, -1.4); for (const i of [-1, 0, 1]) s.put('bunk', i * 2.5, -2.3, 0, { variant: 0 }); s.put('table', -2.6, 0, 0.3, { scale: 0.8 }); s.put('urn', 2.5, 0.2); };
const wardTent: Scene = (s) => { s.paint(3.4, G.dirt, 0.8, 0, -1); s.put('sail_tent', 0, -1.8, 0, { scale: 1.1 }); s.put('crate', 2.6, -0.4, 0.3); s.put('barrel', -2.5, -0.6); };
const linen: Scene = (s) => { s.put('cloth_line', -1.7, -2, 0.05); s.put('cloth_line', 1.7, -2, -0.05); s.put('bath_tub', 0, -0.3, 0.2, { scale: 0.9 }); s.put('barrel', 2.4, 0); };
const medicine = set([G.wood, 2.8], ['table', 0, -1.4], ['bookshelf', -2.2, -1.9, 0.2], ['urn', 1.6, -1.8], ['urn', 2.1, -1.1], ['candles', 1.1, -0.2], ['crate', -1.9, 0, 0.5, 0.9]);
// Theater
const seats = (x: RoomCtx, from = 0) => { const s = x.mid(fwd(x)); for (const r of [x.room.r - 2, x.room.r - 4.6]) for (let i = 0; i < 7; i++) { const a = Math.PI * (0.62 + from) + (i / 6) * Math.PI * 0.76, p = s.sub(0, 0, a); p.put('garden_bench', 0, r, Math.PI, { variant: i % 3 }); } };
const scenery: Scene = (s) => { s.paint(3.2, G.wood, 0.2, 0, -1); s.put('easel', -2.3, -1.4, 0.3); s.put('tree_twisted', 0, -2.4, 0, { scale: 0.8 }); s.put('crate', 2, -1.6, 0.4); s.put('banner', 3, -2.4); };
const costumes: Scene = (s) => { s.paint(3, G.wood, 0.2, 0, -1); s.put('cloth_line', 0, -2.2, 0); s.put('crate', -2.2, -0.6, 0.3); s.put('table', 1.9, -0.7, -0.3, { scale: 0.85 }); s.put('candles', 0.4, -0.4); };
// Weinkeller
const cask: Scene = (s) => { s.paint(3, G.dirt, 0.4, 0, -1); s.put('cask', 0, -1.4, 0, { variant: 0 }); s.put('barrel', 2.2, 0.2); s.put('candles', -2, 0.3); };
const barrels = set([G.stone, 3], ['barrel', -1.6, -1.9], ['barrel', -0.6, -2], ['barrel', 0.4, -1.9], ['barrel', -1.1, -1], ['barrel', -0.1, -1], ['candles', 1.9, -1], ['crate', 2.6, -2, 0.3]);
const press = set([G.wood, 3], ['gearwork', 0, -1.9, 0, 0.9], ['bath_tub', -2.4, -0.8, 0.3], ['barrel', 2.4, -1.2], ['barrel', 2.6, -0.2, 0, 0.9]);
// Irrgarten
/** Dichte Hecke im Raster der Karte um den ganzen Platz, dazu ein Winkel in jeder hinteren Ecke; Wege und Ziele hält die Karte selbst frei */
const hedge = (x: RoomCtx, inset: number) => {
  const c = x.c, m = x.room, r = m.r - inset, n = Math.round(r / 0.95), bush = (dx: number, dz: number) => c.prop('thorns', m.x + dx, m.z + dz, { scale: c.rng.range(1.25, 1.5) });
  for (let i = -n; i <= n; i++) { const t = (i / n) * r; for (const k of [-1, 1]) { bush(t, k * r); if (Math.abs(i) < n) bush(k * r, t); } }
  if (m.r > 11) for (const [kx, kz] of [[-1, 1], [1, -1]] as const) for (let i = 0; i < 4; i++) { bush(kx * (r - 3.4 - i * 1.7), kz * (r - 3.4)); if (i) bush(kx * (r - 3.4), kz * (r - 3.4 - i * 1.7)); }
};
const parkSeat = set([G.moss, 2.6], ['garden_bench', 0, -1.3, 0], ['urn', -1.7, -1.4, 0, 1.4], ['urn', 1.7, -1.4, 0, 1.4], ['charred_tree', 0, -2.8]);
const fountain: Scene = (s) => { s.paint(3, G.tile, 0.2, 0, -1.2); s.put('well', 0, -1.6, 0, { scale: 1.2 }); s.put('statue', -2.6, -2, 0.3); s.put('statue_broken', 2.6, -2, -0.3); };
// Sternwarte
const stars: Scene = (s) => { s.paint(3, G.tile, 0.2, 0, -1); s.put('drafting_table', 0, -1.5, 0); s.put('bookshelf', -2.3, -2, 0.2); s.put('book_pile', 2, -1.4, 0.4, { scale: 0.9 }); s.put('candles', 1.2, -0.2); };
const lenses = set([G.wood, 2.8], ['glass_orbs', 0, -1.6, 0, 1, 0], ['table', -2.4, -1, 0.4, 0.9], ['crate', 2.2, -1.2, 0.3], ['lantern', 2.7, -0.2]);
const sundials = set([G.tile, 2.8], ['sundial', 0, -1.2, 0, 1.2], ['pillar_broken', -2.2, -1.8], ['pillar', 2.2, -1.8]);
// Salzsee
const saltHeap = (n: number): Scene => (s) => { s.paint(3.2, G.stone, 0.8, 0, -1); for (let i = 0; i < n; i++) s.put('snow_drift', (i - (n - 1) / 2) * 1.9, -1.7 - (i % 2) * 0.5, i, { scale: 2 - (i % 2) * 0.4, variant: i % 4 }); s.put('sacks', 2.4, 0, 0.4); s.put('barrel', -2.5, 0.1); };
const boiler = set([G.wood, 3.2], ['smoke_hut', -0.6, -2, 0, 0.95], ['sacks', 2.2, -1.4, 0.3], ['firewood', 2.4, -0.1, 0.4], ['barrel', -2.9, 0.2]);
/** Flache Becken im Raster, dazwischen helle Stege */
const pans = (x: RoomCtx) => { const s = x.mid(fwd(x)), n = Math.floor(x.room.r / 4.4); for (let i = -n; i <= n; i++) for (let k = -n; k <= n; k++) if (Math.max(Math.abs(i), Math.abs(k)) > 0) { const p = s.w(i * 4.3, k * 4.3); if (Math.abs(i * i + k * k) * 18.5 < (x.room.r - 2.2) * (x.room.r - 2.2)) x.c.paint(sdBox(p.x, p.z, 1.6, 1.6, fwd(x), 0.4), p, 4, G.shallow, 0.15); } };
// Ziegelei
const stacks = (n: number): Scene => (s) => { s.paint(3.4, G.dirt, 0.6, 0, -1); for (let i = 0; i < n; i++) for (const z of [-2.3, -0.7]) s.put('blocks', (i - (n - 1) / 2) * 2, z, 0, { scale: 1.1 }); };
const clayPit = set([G.shallow, 3], ['cart', -2.2, -1.6, 0.8], ['blocks', 1.8, -1.8, 0.2], ['barrel', 2.6, -0.4], ['log', 0, -2.6, 1.57, 0.8, 1]);
const coalYard = set([G.ember, 3], ['coal_heap', 0, -1.6, 0, 0.9, 0], ['blocks', 2.6, -0.8, 0.3], ['cart', -2.8, -1, 0.6, 0.85]);

// Karawanserei
const stall: Scene = (s) => { s.paint(3.4, G.dirt, 0.4, 0, -1); s.put('fence', -1.9, -2.2); s.put('fence', 1.9, -2.2); s.put('haystack', -1.4, -1, 0.3, { scale: 0.8 }); s.put('barrel', 1.9, -0.6); };
const bales = set([G.wood, 3], ['sacks', -1.8, -1.6, 0.2], ['crate', 0, -1.9, 0.1], ['crate', 1.7, -1.6, 0.4], ['sacks', 2.2, -0.2, 0.8], ['urn', -2.2, 0]);
const awning: Scene = (s) => { s.paint(3.2, G.wood, 0.2, 0, -1); s.put('sail_tent', 0, -1.9, 0); s.put('straw_mat', -2.2, 0.2, 0.3); s.put('candles', 2.2, -0.2); };
/** Arkaden: Pfeiler rund um den Hof, dazwischen Laternen */
const arcade = (x: RoomCtx, n = 14) => x.rim(n, x.room.r - 1.8, (s, i) => { if (i % 3 === 2) s.put('lantern', 0, 0); else s.put('pillar', 0, 0, 0, { scale: 1.05 }); });

export const FREE3: Record<string, Look> = {
  // ------------------------------------------------------------ Lazarett: Zeltstadt zwischen Zäunen, überall Betten und Wäsche
  ash_bandages: {
    base: SOLID.cliff, floor: G.dirt, way: { half: 4, ground: G.path, rough: 0.4, trail: G.wood },
    land(c, _p, at) { lake(c, at(96, 52), 19, SOLID.ruin, 3); lake(c, at(20, 60), 13, SOLID.lava, 2); lake(c, at(70, 112), 12, SOLID.ruin, 2); },
    shape: { _: court(1.02, 0.95, 0.25, 0.4), S: blob(1.4), E: court(1, 1, 0.4) },
    rooms: {
      S: room('Der Krankenweg', (x) => { arch(x, 9, 1.2, 'arch_broken'); scenes(x, 2.4, S.wreck); line(x, 9, 1.2, ['fence', 'fence', null, 'banner_torn']); }),
      A: room('Der Schlafsaal', (x) => { x.mid().paint(8, G.wood, 0.2); hero(x, 'tent', 1.3, { scale: 1.5, variant: 0 }); scenes(x, 3.2, ward, ward, medicine); line(x, 10, 1, ['fence', null, 'lantern', 'fence']); }),
      B: room('Die Wäscherei', (x) => { scenes(x, 3, linen, linen, wardTent); line(x, 9, 1, ['fence', null, 'barrel']); }),
      K: room('Die Apotheke', (x) => { x.mid().paint(4.4, G.wood, 0.3); scenes(x, 2.4, medicine); line(x, 6, 1, ['urn', 'crate', null]); }),
      C: room('Zeltgasse der Verwundeten', (x) => { for (const v of [0, 1]) hero(x, 'tent', 1.3, { scale: 1.6, variant: v }); scenes(x, 3.2, wardTent, ward, medicine); line(x, 11, 1, ['fence', 'crate', null, 'fence']); }),
      D: room('Der stille Hof', (x) => { hero(x, 'tent', 1.3, { scale: 1.4, variant: 2 }); scenes(x, 2.8, S.graves, linen); line(x, 9, 1, ['fence', 'gravestone', null]); }),
      E: room('Das große Zelt', (x) => { x.mid().paint(9, G.wood, 0.2); hero(x, 'sail_tent', 1.4, { scale: 1.9 }); hero(x, 'tent', 1.3, { scale: 1.5, variant: 1 }); scenes(x, 3.2, ward, medicine, ward); line(x, 12, 1.1, ['banner', 'bunk', null, 'lantern']); }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('fence', side * (half + 0.4), 0, 1.57); else if (i % 3 === 1) s.put('lantern', side * (half + 0.2), 0); else s.put('crate', side * (half + 0.3), 0, 0.3); },
    rims: [[SOLID.cliff, ['rock', 'fence', 'charred_tree'], 0.38], [SOLID.ruin, ['crate', 'fence', 'rubble'], 0.3], [SOLID.lava, ['obsidian'], 0.2]], crumbs: ['bones', 'rock'], finish: thaw,
  },

  // ------------------------------------------------------------ Felsentheater: runde Ränge, Bänke im Halbkreis, zuletzt die Bühne
  ash_jester: {
    base: SOLID.cliff, floor: G.stone, swept: true, way: { half: 3.4, ground: G.tile, rough: 0.2, trail: G.path },
    land(c, p, at) { band(c, p, SOLID.ruin, 4, 0.5); lake(c, at(100, 20), 13, SOLID.void, 2); lake(c, at(20, 130), 16, SOLID.void, 3); },
    shape: { _: bowl(SOLID.ruin, 2.4), S: blob(1.2), A: court(0.95, 1.05, 0.3) },
    rooms: {
      S: room('Der Vorplatz', (x) => { arch(x, 9, 1.5); scenes(x, 2.4, set([G.tile, 2.8], ['table', 0, -1.2], ['banner', -1.6, -1.8], ['banner', 1.6, -1.8], ['urn', 2.2, -0.6])); line(x, 8, 1.2, ['fence', 'lantern', null]); }),
      A: room('Die Kostümkammer', (x) => { x.mid().paint(7, G.wood, 0.2); scenes(x, 3, costumes, costumes, scenery); line(x, 10, 1, ['crate', null, 'pillar', 'torch']); }),
      B: room('Der linke Rang', (x) => { seats(x); line(x, 6, 0.9, ['pillar', null, 'lantern']); }),
      C: room('Die leeren Ränge', (x) => { seats(x); hero(x, 'statue_giant', 2.5, { scale: 0.75, variant: 0 }); line(x, 7, 0.9, ['banner_torn', null, 'pillar_broken']); }),
      D: room('Hinter der Bühne', (x) => { scenes(x, 2.6, scenery, costumes); line(x, 8, 1, ['crate', 'lantern', null]); }),
      E: room('Die große Bühne', (x) => { x.mid().paint(11, G.wood, 0.1); x.mid().paint(4, G.tile, 0.1); hero(x, 'gatehouse', 2.2, { scale: 0.9 }); x.rim(12, x.room.r - 2, (s, i) => s.put(i % 3 === 0 ? 'brazier' : i % 3 === 1 ? 'banner' : 'pillar', 0, 0)); scenes(x, 3, scenery); }),
    },
    wayside(s, _l, i, side, half) { if (i % 2) s.put('torch', side * (half + 0.3), 0); else s.put(i % 4 ? 'banner' : 'pillar', side * (half + 0.4), 0, side * -1.57, { scale: 0.9 }); },
    rims: [[SOLID.ruin, ['rubble', 'pillar_broken', 'crate'], 0.25], [SOLID.cliff, ['rock', 'rock_large'], 0.35], [SOLID.void, ['rock'], 0.3]], crumbs: ['rubble', 'bones'], finish: thaw,
  },

  // ------------------------------------------------------------ Weinkeller: gemauerte Gewölbe, Reihen liegender Riesenfässer
  ash_cellar: {
    base: SOLID.wall, floor: G.stone, swept: true, route: 'straight', way: { half: 3.6, ground: G.stone, rough: 0.1, trail: G.dirt },
    land(c, _p, at) { lake(c, at(14, 100), 12, SOLID.cliff, 2); lake(c, at(150, 14), 14, SOLID.cliff, 2); },
    shape: { _: court(1, 0.92, 0.35), S: blob(1) },
    rooms: {
      S: room('Die Kellertreppe', (x) => { hero(x, 'cellar_door', 1.7); scenes(x, 2.4, barrels); line(x, 8, 1.1, ['torch', 'crate', null]); }),
      A: room('Gewölbe der jungen Weine', (x) => { for (const l of [0.4, -0.4]) hero(x, 'cask', 1.6, { variant: 0, scale: 1.05, lean: l }); scenes(x, 3.2, barrels, cask); line(x, 10, 1, ['candles', 'barrel', null, 'pillar']); }),
      B: room('Der Presskeller', (x) => { x.mid().paint(4, G.shallow, 0.8); scenes(x, 2.8, press); line(x, 9, 1, ['barrel', 'torch', null]); }),
      C: room('Der Fassaufzug', (x) => { hero(x, 'crane', 1.4, { variant: 0, scale: 0.9 }); hero(x, 'cask', 1.6, { variant: 0, scale: 1.05 }); hero(x, 'cask', 1.6, { variant: 1, scale: 1 }); scenes(x, 3.2, barrels); line(x, 10, 1, ['pillar', 'barrel', null, 'candles']); }),
      D: room('Die Schatzkammer des Kellermeisters', (x) => { x.mid().paint(5, G.tile, 0.2); scenes(x, 3.2, cask, set([G.wood, 2.8], ['table', 0, -1.2], ['bookshelf', -2.2, -1.8, 0.2], ['candle_wall', 2.2, -1.9], ['urn', 1.4, 0]), barrels); line(x, 10, 1, ['candles', 'crate', null, 'barrel']); }),
      X: room('Der Saal der Riesenfässer', (x) => { for (const l of [0, 0.5, -0.5]) hero(x, 'cask', 1.6, { variant: 0, scale: 1.45, lean: l }); scenes(x, 3.2, cask, barrels); line(x, 9, 1.1, ['pillar', 'torch', null]); }),
    },
    wayside(s, _l, i, side, half) { if (i % 2) s.put('barrel', side * (half - 0.3), 0, 0, { scale: 1.1 }); else s.put('torch', side * (half - 0.1), 0); },
    rims: [[SOLID.wall, ['barrel', 'crate', 'rubble'], 0.16], [SOLID.ruin, ['rubble', 'barrel'], 0.25], [SOLID.cliff, ['rock'], 0.3]], crumbs: ['rubble', 'bones'], finish: thaw,
  },

  // ------------------------------------------------------------ Irrgarten: eckige Rasenplätze zwischen verbrannten Hecken
  ash_treasure: {
    base: SOLID.forest, floor: G.ash, swept: true, route: 'ortho', way: { half: 3.2, ground: G.path, rough: 0.1, trail: G.tile },
    land(c, _p, at) { for (const [x, z, w, h] of [[40, 108, 22, 5], [40, 124, 22, 4], [120, 30, 20, 4], [120, 14, 20, 4], [18, 40, 4, 14]] as const) { const q = at(x, z); c.tint(sdBox(q.x, q.z, w, h), q, w + h, SOLID.ruin); } },
    shape: { _: square(1, 1), S: square(0.95, 0.95, 0.3), X: square(1, 1, 0.3) },
    rooms: {
      S: room('Das Parktor', (x) => { arch(x, 8.6, 1.4); line(x, 9, 1, ['fence', 'thorns', null, 'fence']); scenes(x, 2.4, parkSeat); }),
      A: room('Platz der drei Truhen', (x) => { hedge(x, 1.2); scenes(x, 3, parkSeat, set([G.moss, 2.6], ['statue', 0, -1.6], ['urn', -1.6, -1, 0, 1.4], ['urn', 1.6, -1, 0, 1.4])); }),
      K: room('Die Sackgasse', (x) => { hedge(x, 1.1); scenes(x, 2.2, set([G.moss, 2.2], ['garden_bench', 0, -1.2], ['bones', 1.2, 0])); }),
      B: room('Der Springbrunnen', (x) => { x.mid().paint(6, G.tile, 0.1); hedge(x, 1.2); scenes(x, 3.2, fountain, parkSeat); }),
      C: room('Die Laube des Gärtners', (x) => { hedge(x, 1.2); hero(x, 'house_ruin', 2.8, { scale: 0.8 }); scenes(x, 3, set([G.dirt, 2.8], ['cart', -1.6, -1.6, 0.4, 0.9], ['barrel', 1, -1.8], ['sacks', 2, -1, 0.4], ['weapon_rack', 0.2, -2.8]), parkSeat); }),
      X: room('Der Ausgang am Teich', (x) => { x.mid().paint(4.4, G.shallow, 0.6); hedge(x, 1.2); scenes(x, 3, parkSeat); hero(x, 'statue_giant', 2.5, { scale: 0.75, variant: 0 }); }),
    },
    wayside(s, _l, i, side, half) { for (const z of [-2, 0, 2]) s.put('thorns', side * (half + 0.2), z, 0, { scale: 1.35 }); if (i % 3 === 0) s.put('urn', side * (half - 0.6), 1.2, 0, { scale: 1.2 }); },
    rims: [[SOLID.forest, ['thorns', 'thorns', 'charred_tree'], 0.6], [SOLID.ruin, ['thorns', 'urn'], 0.35]], crumbs: ['bush', 'rock', 'stump'], finish: thaw,
  },

  // ------------------------------------------------------------ Sternwarte: Kehren am Abgrund, oben der gepflasterte Kuppelplatz
  ash_telescope: {
    base: SOLID.cliff, floor: G.stone, way: { half: 3.8, ground: G.stone, rough: 0.6, trail: G.tile },
    land(c, _p, at) { lake(c, at(50, 80), 13, SOLID.void, 2); lake(c, at(116, 68), 12, SOLID.void, 2); lake(c, at(24, 32), 24, SOLID.void, 4); lake(c, at(120, 116), 18, SOLID.void, 3); lake(c, at(80, 10), 12, SOLID.void, 2); },
    shape: { _: blob(1, 1.02, 0.98), B: bend(blob(1, 1.02, 0.98), 0.62), E: (c, r, _x, floor) => { c.tint(sdCircle(r.x, r.z, r.r + 3), r, r.r + 5, SOLID.wall, 0.2); c.carve(sdCircle(r.x, r.z, r.r), r, r.r + 1, floor, 0.1, r.id + 1); } },
    rooms: {
      S: room('Der Bergweg', (x) => { arch(x, 9, 1.3, 'arch_broken'); scenes(x, 2.4, sundials); line(x, 9, 1.2, ['rock', 'pillar_broken', null]); }),
      A: room('Haus der Linsenschleifer', (x) => { x.mid().paint(6, G.tile, 0.2); hero(x, 'tower_ruin', 2.6, { scale: 0.85 }); scenes(x, 3, lenses, stars); line(x, 9, 1.1, ['pillar_broken', null, 'crate', 'lantern']); }),
      B: room('Der Aussichtsplatz', (x) => { x.mid().ring('rune_stone', 5, 7.4, { light: false }); scenes(x, 2.8, sundials); line(x, 8, 1, ['fence', 'rock', null]); }),
      C: room('Der eingestürzte Hörsaal', (x) => { x.mid().paint(7, G.tile, 0.6); hero(x, 'house_ruin', 2.8, { scale: 0.9 }); scenes(x, 3, stars, F.breach); line(x, 10, 1, ['rubble', 'pillar', null, 'bookshelf']); }),
      E: room('Unter der offenen Kuppel', (x) => { x.mid().paint(9.5, G.tile, 0.1); x.mid().paint(5, G.stone, 0.1); x.rim(12, x.room.r - 1.8, (s, i) => s.put(i % 2 ? 'pillar_broken' : 'pillar', 0, 0, 0, { scale: 1.15 })); scenes(x, 3.2, stars, lenses); }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('lantern', side * (half + 0.2), 0); else s.put(i % 3 === 1 ? 'pillar_broken' : 'fence', side * (half + 0.5), 0, 1.57, { scale: 0.85 }); },
    rims: [[SOLID.cliff, ['rock', 'rock_large', 'charred_tree'], 0.4], [SOLID.void, ['rock', 'fence'], 0.25], [SOLID.wall, ['rubble'], 0.15]], crumbs: ['rock', 'rubble'], finish: thaw,
  },

  // ------------------------------------------------------------ Salzsee: helle Dämme zwischen Wasser und Salzhaufen
  ash_salt: {
    base: SOLID.water, floor: G.stone, swept: true, route: 'straight', way: { half: 3.4, ground: G.stone, rough: 0.3 },
    land(c, _p, at) { lake(c, at(20, 20), 24, SOLID.cliff, 4); lake(c, at(166, 88), 18, SOLID.cliff, 4); lake(c, at(50, 92), 15, SOLID.cliff, 3); },
    shape: { _: court(1, 1, 0.45, 0.4), S: blob(1.4), X: blob(1) },
    rooms: {
      S: room('Das Ufer der Salzsieder', (x) => { scenes(x, 2.4, S.wreck, saltHeap(2)); line(x, 14, 1.2, ['snow_drift', 'rock', 'snow_drift', 'fence'], 1.3); }),
      A: room('Die Siedehütten', (x) => { hero(x, 'crane', 1.4, { variant: 0, scale: 1.1 }); scenes(x, 3.2, boiler, saltHeap(3), boiler); line(x, 16, 1.1, ['snow_drift', 'barrel', 'snow_drift', 'fence'], 1.3); }),
      B: room('Die flachen Becken', (x) => { pans(x); line(x, 16, 1, ['snow_drift', 'snow_drift', 'fence', null], 1.3); }),
      K: room('Der Trockenboden', (x) => { x.mid().paint(4.4, G.wood, 0.3); scenes(x, 2.4, saltHeap(2)); line(x, 6, 1, ['sacks', null, 'barrel']); }),
      C: room('Die heißen Quellen', (x) => { pans(x); x.mid().paint(3.4, G.shallow, 1); scenes(x, 3, saltHeap(3)); line(x, 16, 1.1, ['snow_drift', 'rock', 'snow_drift', 'lava_vent'], 1.3); }),
      D: room('Zwischen den Salzbergen', (x) => { x.rim(12, x.room.r - 2, (s, i) => { s.put('snow_drift', 0, 0, i, { scale: 2.6 - (i % 3) * 0.5, variant: i % 4 }); s.put('snow_drift', 1.6, 0.7, i + 1, { scale: 1.5, variant: (i + 1) % 4 }); }); scenes(x, 2.8, saltHeap(3)); }),
      X: room('Die dünne Kruste', (x) => { x.mid().paint(9, G.tile, 0.8); x.mid().paint(3, G.shallow, 1.2); scenes(x, 2.8, S.deadCamp); line(x, 16, 1.1, ['snow_drift', 'snow_drift', 'fence', 'rock'], 1.4); }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('fence', side * (half + 0.2), 0, 1.57); else if (i % 3 === 1) s.put('snow_drift', side * (half - 0.1), 0, i, { scale: 1.2, variant: i % 4 }); else s.put('snow_drift', side * (half + 0.4), 0, i, { scale: 1.5, variant: (i + 2) % 4 }); },
    rims: [[SOLID.water, ['snow_drift', 'snow_drift', 'rock'], 0.6], [SOLID.cliff, ['rock', 'rock_large'], 0.4]], crumbs: ['rock', 'shells'], finish: thaw,
  },

  // ------------------------------------------------------------ Ziegelei: lange Hallen voller Stapel, Lorengleis bis zu den Öfen
  ash_bricks: {
    base: SOLID.cliff, floor: G.dirt, route: 'ortho', way: { half: 4, ground: G.dirt, rough: 0.2, trail: G.stone },
    land(c, p, at) { band(c, p, SOLID.ruin, 4, 0.2); lake(c, at(104, 118), 20, SOLID.lava, 3); lake(c, at(78, 34), 22, SOLID.cliff, 3); lake(c, at(126, 24), 18, SOLID.void, 3); },
    shape: { _: square(0.9, 1.05, 0.12), B: bend(square(0.9, 1.05, 0.12)), S: blob(1.4), C: square(1.1, 0.9, 0.12), X: square(1, 1, 0.3) },
    rooms: {
      S: room('Die Lehmkuhle', (x) => { scenes(x, 2.4, clayPit); line(x, 8, 1.2, ['rock', 'fence', null]); }),
      A: room('Die Verladehalle', (x) => { scenes(x, 3.2, stacks(2), S.wreck, stacks(2)); line(x, 11, 1.1, ['blocks', 'pillar', null, 'crate']); }),
      B: room('Der Formplatz', (x) => { const s = x.mid(fwd(x)); for (const k of [-1, 1]) for (let i = -2; i <= 2; i++) s.put('table', k * 6, i * 3.2, 1.57, { scale: 0.85 }); line(x, 8, 1, ['sacks', 'barrel', null]); }),
      C: room('Der alte Brennofen', (x) => { hero(x, 'chimney', 1.6, { variant: 0, scale: 0.9 }); scenes(x, 3.2, stacks(2), coalYard); line(x, 11, 1.1, ['blocks', 'coal_heap', null, 'crate']); }),
      D: room('Die Trockenhalle', (x) => { const s = x.mid(fwd(x)); for (const k of [-1, 1]) row(s, 'pillar', 4, k * 8.6, -8, k * 8.6, 8, 0, { scale: 0.9 }); scenes(x, 3, stacks(3), coalYard); line(x, 9, 1.1, ['blocks', null, 'barrel']); }),
      X: room('Die halbe Mauer', (x) => { posts(x, 9.4, 6, (s) => { s.put('wall_ruin', 0, 0, 0, { scale: 1.1 }); s.put('blocks', 0, 2.2, 0.2); }); scenes(x, 3, stacks(3), clayPit); line(x, 10, 1.1, ['blocks', 'wall_ruin', null, 'crate']); }),
    },
    wayside(s, _l, i, side, half) { if (i % 2) s.put('blocks', side * (half + 0.1), 0, 1.57); else s.put(i % 4 ? 'lantern' : 'crate', side * (half - 0.1), 0); },
    rims: [[SOLID.cliff, ['rock', 'rock_large'], 0.4], [SOLID.ruin, ['blocks', 'rubble', 'crate'], 0.22], [SOLID.lava, ['obsidian'], 0.3]], crumbs: ['rock', 'rubble'],
    finish(c, p) { const k = p.byKey; rails(c, p.links.filter((l) => l.a === k.A || l.a === k.B).flatMap((l) => l.pts), 0.2); thaw(c); },
  },

  // ------------------------------------------------------------ Karawanserei: feste Mauern rund um Höfe voller Ballen, Zelte und Ställe
  ash_caravan: {
    base: SOLID.wall, floor: G.dirt, swept: true, route: 'ortho', way: { half: 4, ground: G.stone, rough: 0.2, trail: G.path },
    land(c, _p, at) { lake(c, at(82, 96), 13, SOLID.ruin, 2); lake(c, at(128, 116), 22, SOLID.cliff, 4); lake(c, at(134, 16), 16, SOLID.cliff, 3); },
    shape: { _: square(1, 0.94, 0.18), S: blob(1.2), X: court(1, 1, 0.35), K: square(1, 1, 0.3) },
    rooms: {
      S: room('Der Karawanenweg', (x) => { arch(x, 9, 1.4); scenes(x, 2.4, S.wreck); line(x, 9, 1.2, ['fence', 'rock', null, 'lantern']); }),
      A: room('Der Hof der Ballen', (x) => { x.mid().paint(7, G.stone, 0.2); arcade(x); scenes(x, 3.2, bales, awning, bales); }),
      B: room('Der Brunnenhof', (x) => { x.mid().paint(4, G.tile, 0.2); hero(x, 'well', 1.4, { scale: 1.3 }); scenes(x, 2.8, bales); line(x, 9, 1, ['pillar', 'barrel', null]); }),
      K: room('Die Teestube', (x) => { x.mid().paint(5, G.wood, 0.2); scenes(x, 2.4, set([G.moss, 2.6], ['table', 0, -1.4], ['garden_bench', -2, -1.2, 0.6, 0.9], ['urn', 1.8, -1.4], ['candles', 1, 0])); line(x, 6, 1, ['urn', 'lantern', null]); }),
      C: room('Der Hof der Feuerschalen', (x) => { x.mid().paint(7.4, G.tile, 0.2); arcade(x); hero(x, 'tower_ruin', 2.6, { scale: 0.85 }); scenes(x, 3, awning, awning); }),
      E: room('Die Ställe', (x) => { scenes(x, 3.2, stall, stall, bales); line(x, 12, 1.1, ['fence', 'haystack', null, 'pillar']); }),
      X: room('Das Morgentor', (x) => { hero(x, 'gatehouse', 2.4, { scale: 0.85 }); scenes(x, 2.8, awning, bales); line(x, 9, 1.1, ['banner', 'fence', null]); }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('pillar', side * (half - 0.1), 0); else if (i % 3 === 1) s.put('sacks', side * (half - 0.2), 0, i); else s.put('lantern', side * (half - 0.1), 0); },
    rims: [[SOLID.wall, ['rubble', 'crate'], 0.14], [SOLID.ruin, ['crate', 'barrel', 'rubble'], 0.25], [SOLID.cliff, ['rock', 'rock_large'], 0.35]], crumbs: ['rock', 'bones'], finish: thaw,
  },
};
