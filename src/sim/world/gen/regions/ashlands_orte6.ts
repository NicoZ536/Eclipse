/** Handgesetzte Orte der Aschelande, sechster Teil: Irrgarten, Sternwarte, Salzsee, Ziegelei, Karawanserei. Aufbau: orte_kit.ts. */
import { G, SOLID, arch, band, bend, blob, court, lake, rails, sdBox, sdCircle, square, thaw, type Look, type RoomCtx } from './ashlands_kit';
import { exact } from '../../../../core/exact';
import type { Plan } from '../plan';
import type { Stage } from '../stage';
import { amWeg, offWay, ort, reihe, type Piece } from './orte_kit';

const Q = Math.PI / 2;
/** Das Kuppelgerippe über der Mitte. Es dreht sich so, dass alle Wege zwischen seinen vier Füßen hindurchführen. */
const gerippe = (s: Stage, plan: Plan) => {
  const scale = 1.5, foot = 4.55 * scale; let best = 0, most = -1;
  for (let i = 0; i < 12; i++) { const rot = (i / 12) * Q; let d = Infinity; for (let k = 0; k < 4; k++) { const a = rot + Math.PI / 4 + k * Q; d = Math.min(d, offWay(plan, s.w(exact.sin(a) * foot, exact.cos(a) * foot))); } if (d > most + 0.05) { most = d; best = rot; } }
  s.put('dome_ribs', 0, 0, best, { scale, onLane: true, inSolid: true, tall: true });
};
/** Verbrannte Hecke im Raster der Karte um den ganzen Platz; Wege und Ziele hält die Karte selbst frei */
const hecke = (x: RoomCtx, inset: number) => {
  const c = x.c, m = x.room, r = m.r - inset, n = Math.round(r / 0.95), bush = (dx: number, dz: number) => c.prop('thorns', m.x + dx, m.z + dz, { scale: c.rng.range(1.2, 1.4) });
  for (let i = -n; i <= n; i++) { const t = (i / n) * r; for (const k of [-1, 1]) { bush(t, k * r); if (Math.abs(i) < n) bush(k * r, t); } }
};

/** Im verbrannten Irrgarten. Fünf Rasenplätze zwischen Hecken, geschmückt für einen Geburtstag, der nie gefeiert wurde. Licht: Laternen und Kerzen, sonst Dämmerung. */
export const TREASURE: Look = {
  base: SOLID.forest, floor: G.ash, swept: true, route: 'ortho', way: { half: 3.2, ground: G.path, rough: 0.1, trail: G.tile, track: 1.2 },
  land(c, _p, at) { for (const [x, z, w, h] of [[40, 108, 22, 5], [40, 124, 22, 4], [120, 30, 20, 4], [120, 14, 20, 4], [18, 40, 4, 14]] as const) { const q = at(x, z); c.tint(sdBox(q.x, q.z, w, h), q, w + h, SOLID.ruin); } },
  shape: { _: square(1, 1), S: square(0.95, 0.95, 0.3), X: square(1, 1, 0.3) },
  rooms: {
    // Im Pförtnerhaus hängt noch die Gästeliste
    S: ort('Das Parktor', {
      floor: [[G.tile, 2, 0, 8, 2, 0.1], [G.moss, -5, 4, 5, 3.6, 1, 0, 'rund'], [G.moss, 4, -5, 5, 2.4, 1, 0, 'rund']],
      tall: [['house_ruin', -9, -4.6, 0.7, 0.8, 2]],
      set: [['bunting', -1.6, -5.4, 0.1, 1.1], ['garden_bench', 3.4, -6.6, -0.1], ['urn', 1.6, -6.6, 0, 1.5], ['urn', 5.4, -6.2, 0, 1.5], ['lantern', 7.4, -3.4, 0, 1.2, 0], ['table', -7.6, 1.6, 1.1, 0.9], ['statue_broken', -4.6, 6.4, 0.6, 1.2, 0], ['fence', 1, 8, 0, 1, 0], ['fence', 4.2, 7.6, -0.2, 1, 1]],
      more(_s, x) { arch(x, 8.2, 1.5); },
    }),
    // Unter der Girlande stehen drei gleiche Kisten. Ein Vater hat sich Mühe gegeben
    A: ort('Platz der drei Truhen', {
      mark: [-6, -3.2],
      floor: [[G.moss, 0, 0, 10, 8, 0.3], [G.tile, 0, 0, 3.6, 3.2, 0.1, 0, 'rund'], [G.path, -5, 1, 7, 1.3, 0.2]],
      tall: [['statue', -0.4, -6.8, 0, 1.7, 1], ['tree_twisted', -9.4, 5.6, 0.9, 0.8, 1]],
      set: [['bunting', 7.6, 2, -0.5, 1.3], ['flower_bed', -2.4, -5.2, 0.2, 0.9], ['garden_bench', 8.4, 3.4, -0.9], ['urn', 9.6, 5, 0, 1.5], ['garden_bench', -6, 6.4, 2.6], ['candles', -0.4, -4.9], ['sundial', 6.4, 6, 0.4, 1.3]],
      more(_s, x) { hecke(x, 1.2); },
    }),
    // Zwei haben hier das Ende gefunden und sich einfach hingesetzt
    K: ort('Die Sackgasse', {
      floor: [[G.moss, 0, 0, 6, 5, 0.6, 0, 'rund'], [G.dirt, 2, -2, 3, 2, 0.8, 0, 'rund']],
      tall: [['swing', 4.4, -3, -0.4, 1.1]],
      set: [['garden_bench', -0.6, -5.4, 0.1], ['bones', -0.6, -4.2], ['bones', 1, -4.6, 1], ['lantern', -2.4, -5, 0, 1.1, 0], ['stump', 5.4, 1.4, 0, 1.2], ['urn', -4, 4.4, 0, 1.4]],
      more(_s, x) { hecke(x, 1.1); },
    }),
    // Der Weg kreist um das Becken, in dem die Steinerne noch immer auf Wasser wartet
    B: ort('Der Springbrunnen', {
      core: 3.4,
      mark: [6.6, 3.4],
      floor: [[G.tile, 0, 0, 7.6, 6.8, 0.1, 0, 'rund'], [G.stone, 0, 0, 5.4, 4.8, 0.1, 0, 'rund'], [G.moss, -9, -5, 3, 2.4, 0.4], [G.moss, 9, -5, 3, 2.4, 0.4]],
      riss: [[SOLID.water, 0, 0, 3, 2.6, 0.1, 0, 'rund']],
      tall: [['statue', 0, -0.4, 0, 1.9, 1], ['pillar', -7, -6, 0, 1.1], ['pillar', 7, -6, 0, 1.1]],
      set: [['garden_bench', -6.4, -4, 0.7], ['garden_bench', 6.2, -4.2, -0.7], ['garden_bench', -6.4, 4.4, 2.4], ['urn', -8.4, -3, 0, 1.5], ['urn', 8.4, -3, 0, 1.5], ['flower_bed', -9.6, 0.4, Q, 0.9], ['lantern', -4.4, -6.8, 0, 1.2, 0], ['lantern', 4.6, -6.8, 0, 1.2, 0]],
      more(_s, x) { hecke(x, 1.2); },
    }),
    // Beete, ein Gewächshaus ohne Dach, Gartengerät. Der Gärtner ist noch im Dienst
    C: ort('Die Laube des Gärtners', {
      mark: [-4.8, 5],
      floor: [[G.dirt, -4, -4, 6, 3.6, 0.4], [G.field, 4.6, 5.4, 4.4, 2.6, 0.3], [G.moss, -6, 5, 4, 3, 0.8, 0, 'rund']],
      tall: [['sail_tent', -9.8, 0, -0.2, 1.3, 0], ['greenhouse_wall', 5.4, -5.8, -0.2, 1.3, 0], ['greenhouse_wall', 9, -3.6, -0.9, 1.3, 1]],
      set: [['flower_bed', 5.6, -3.4, -0.2, 0.9], ['cart', 9, 5.4, -0.9, 0.9, 0], ['flower_bed', 5.8, 2.6, 0, 0.9], ['flower_bed', 8.4, 2.4, 0, 0.9], ['flower_bed', 3.4, 7.6, 0, 0.9], ['flower_bed', 6.2, 7.4, 0, 0.9], ['weapon_rack', -8.6, 7.4, 2.4, 1, 2], ['sacks', -10, 3.4, 0.4], ['barrel', -9.6, 4.8, 0, 1.1, 0], ['beehive', 8.4, 1.6, -0.8, 1.1]],
      more(_s, x) { hecke(x, 1.2); },
    }),
    // Auf dem Teich liegt das Boot, in dem sie Pirat spielen wollte
    X: ort('Der Ausgang am Teich', {
      floor: [[G.moss, 0, 0, 9, 7, 0.8, 0, 'rund'], [G.tile, -4, 0.4, 7, 1.4, 0.1]],
      riss: [[SOLID.water, 6, 3.4, 4.6, 3, 0.35, 0, 'rund']],
      tall: [['statue_giant', 1.8, -6, -0.1, 0.7, 0], ['tree_twisted', 8.6, -4.4, 0.5, 1, 1]],
      set: [['boat', 5.4, 2.4, 0.9, 1, 0], ['bunting', 5, -3.6, -0.3, 1.2], ['garden_bench', 4.8, -4.4, -0.3], ['reeds', 9.8, 2.4], ['reeds', 9.2, 5.4], ['reeds', 3, 6.6], ['urn', -0.4, -5.6, 0, 1.5], ['long_table', -6.8, 4.4, 0.4, 0.9], ['candles', -3.4, 5.4], ['flower_bed', -9, 3.4, 0.9, 0.9]],
      more(_s, x) { hecke(x, 1.2); },
    }),
  },
  legs(c, p) {
    for (const [a, b] of [['S', 'A'], ['A', 'B'], ['B', 'C'], ['C', 'X'], ['A', 'K']] as const) { for (const t of [0.2, 0.35, 0.5, 0.65, 0.8]) amWeg(c, p, a, b, t, ['thorns', 3.6, -0.8, 0, 1.4], ['thorns', 3.6, 1, 0, 1.3], ['thorns', -3.6, -0.8, 0, 1.3], ['thorns', -3.6, 1, 0, 1.4]); amWeg(c, p, a, b, 0.42, ['lantern', 3, 0, 0, 1.2, 0], ['urn', -3, 0, 0, 1.4]); }
  },
  rims: [[SOLID.forest, ['thorns', 'thorns', 'charred_tree'], 0.5], [SOLID.ruin, ['thorns', 'urn'], 0.3]], crumbs: ['bush', 'rock', 'stump'], finish: thaw,
};

/** Auf der alten Sternwarte. Vom Meilenstein über Werkstatt und Aussicht hinauf unter die offene Kuppel. Licht: kaltes Glas und Kerzen, oben der Himmel. */
export const TELESCOPE: Look = {
  base: SOLID.cliff, floor: G.stone, swept: true, way: { half: 3.8, ground: G.stone, rough: 0.6, trail: G.tile, track: 1.3 },
  land(c, _p, at) { lake(c, at(50, 80), 13, SOLID.void, 2); lake(c, at(116, 68), 12, SOLID.void, 2); lake(c, at(24, 32), 24, SOLID.void, 4); lake(c, at(120, 116), 18, SOLID.void, 3); lake(c, at(80, 10), 12, SOLID.void, 2); },
  shape: { _: blob(1, 1.02, 0.98), B: bend(blob(1, 1.02, 0.98), 0.62), E: (c, r, _x, floor) => { c.tint(sdCircle(r.x, r.z, r.r + 3), r, r.r + 5, SOLID.wall, 0.2); c.carve(sdCircle(r.x, r.z, r.r), r, r.r + 1, floor, 0.1, r.id + 1); } },
  rooms: {
    // Ein Turm, der keiner mehr ist, und eine Sonnenuhr, die immer noch recht hat
    S: ort('Der Bergweg', {
      floor: [[G.dirt, -2, -2, 7, 5, 1.2, 0, 'rund'], [G.tile, 1, 1, 3, 2.6, 0.3, 0, 'rund']],
      tall: [['tower_ruin', -9.4, -4.6, 0.7, 0.8, 0], ['obelisk', 5.8, -5.6, -0.2, 1.2, 0]],
      set: [['sundial', 7.6, -1.4, -0.5, 1.5], ['pillar_broken', 2, -7, 0.2, 1.1, 0], ['rubble', -6, -6, 0.3], ['cart', -8.6, 2.6, 0.9, 1, 0], ['crate', -7, 5, 0.3, 1, 3], ['lantern', 7.4, 3, 0, 1.2, 0], ['tree_dead', 1.6, -9]],
    }),
    // Hier wurde jede Linse drei Jahre lang geschliffen. Drei haben die Meister behalten
    A: ort('Haus der Linsenschleifer', {
      mark: [5.4, 5],
      floor: [[G.wood, 1, -3, 9, 4, 0.1], [G.tile, 1, 4, 8, 3.4, 0.1]],
      riss: [[SOLID.void, -7.6, 5.4, 3.6, 2.6, 0.35, 0, 'rund']],
      tall: [['glass_kiln', 7.4, -5, -0.4, 0.85, 0], ['bookshelf', 0.6, -7, 0, 1.1, 0], ['blind_mirror', 3.4, -6.2, -0.1, 1.4, 0]],
      set: [['glass_orbs', -1.6, -5.8, 0.1, 1, 0], ['millstone', 10, -1.6, -0.9, 0.9, 1020], ['table', 10, 2.4, -1.3], ['glass_orbs', 9.4, 5.4, -1.8, 1, 1], ['lantern', 4.8, -3.4, 0, 1.2, 0], ['crate', -8, -2.4, 0.4, 1, 3], ['crate', 0, 8, 0.2, 1, 1]],
    }),
    // Ein kleines Fernrohr für alle, die es nicht mehr bis oben schafften
    B: ort('Der Aussichtsplatz', {
      floor: [[G.tile, 0, 0, 6.4, 5.6, 0.2, 0, 'rund'], [G.dirt, 3, -5, 5, 2.6, 1, 0, 'rund']],
      riss: [[SOLID.void, 6.4, 5.6, 5, 2.4, 0.35, 0.3, 'rund']],
      tall: [['telescope', 6, -3.4, 0.9, 1, 0]],
      set: [['bridge_rail', 4.4, 3.2, 0.25, 1.1], ['bridge_rail', 7.8, 2.2, 0.35, 1.1], ['garden_bench', 4.4, -6.4, -0.4], ['lantern', 7.4, -5.4, 0, 1.2, 0], ['rune_stone', -5.4, 4.8, 2.2, 1.2], ['rune_stone', -1.6, 6.8, 3, 1.2], ['tree_dead', 9.6, -1.4]],
    }),
    // Die Tafel steht noch, die Rechnung darauf geht nicht auf, und die Decke kommt herunter
    C: ort('Der eingestürzte Hörsaal', {
      mark: [-6.6, -1.4],
      floor: [[G.wood, -1, 0, 9, 6.4, 0.2], [G.tile, -1, -4.6, 6, 1.8, 0.1]],
      riss: [[SOLID.ruin, 7.6, -3.8, 2.4, 1.2, 0.35, -0.5]],
      tall: [['chalk_wall', -2.4, -6.4, 0, 1.6, 0], ['chalk_wall', 1.4, -6.4, 0, 1.6, 1], ['pillar', -7, -6.4, 0, 1.3], ['pillar', 5.6, -6.8, 0, 1.3]],
      set: [['lectern', -0.4, -4.8, 0, 1.3, 1020], ['garden_bench', -4.4, 3.4, Math.PI], ['garden_bench', -7, 3.4, Math.PI], ['garden_bench', -4.4, 5.6, Math.PI], ['garden_bench', -7, 5.6, Math.PI], ['garden_bench', 4.4, 6, 3], ['book_pile', -9.4, -3, 0.4, 1, 1020], ['book_pile', 3.6, -4.8, 0.4, 1, 1021], ['rubble', 8.4, 6, 0.3], ['skull_pile', -5.6, 7.4]],
    }),
    // Von der Kuppel stehen nur noch die Bögen. Darunter liegt der Sternenkreis im Pflaster
    E: ort('Unter der offenen Kuppel', {
      floor: [[G.tile, 0, 0, 12, 10.6, 0.1, 0, 'rund'], [G.stone, 0, 0, 8.4, 7.4, 0.1, 0, 'rund'], [G.wood, 0, 0, 6.8, 6, 0.1, 0, 'rund'], [G.stone, 0, 0, 5.6, 4.9, 0.1, 0, 'rund'], [G.tile, 0, 0, 3.2, 2.8, 0.1, 0, 'rund']],
      riss: [[SOLID.void, -8, 8, 4.4, 2.4, 0.35, 0, 'rund'], [SOLID.void, 9.6, 7.4, 4, 2.6, 0.35, 0, 'rund']],
      tall: [['pillar', 12, -0.6, 0, 1.4], ['archive_shelf', 4, -9, -0.2, 1, 1020]],
      set: [['drafting_table', 10.4, -3, -0.9, 1.1], ['book_pile', 9, -4.8, 0.4, 1, 1020], ['glass_orbs', -4, -7.4, 0.3, 1, 1], ['sundial', -10.6, 2, 1, 1.4], ['pillar_broken', -11.4, 4.4, 0.3, 1.3, 0], ['pillar_broken', 12.4, 3, 0.3, 1.3, 1], ['candles', 3, -6.6], ['candles', -2.6, -6.4], ['crate', 1.4, 11, 0.3, 1, 3]],
      more(s, x) { gerippe(s, x.plan); },
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    at('S', 'A', 0.4, ['obelisk', 3.9, 0, 0, 0.8, 0], ['pillar_broken', -3.8, 0, 0.3]); at('S', 'A', 0.85, ['lantern', 3.7, 0, 0, 1.2, 0], ['crate', -3.8, 0, 0.3, 1, 3]); at('A', 'B', 0.5, ['bridge_rail', 3.9, 0, Q], ['bridge_rail', 3.9, 3.4, Q], ['rock_large', -4.6, 0, 0, 0.8]);
    at('B', 'C', 0.35, ['sundial', 3.8, 0, 0, 1.2], ['bridge_rail', -3.9, 0, Q]); at('B', 'C', 0.75, ['book_pile', 3.8, 0, 0.3, 0.9, 1020], ['lantern', -3.7, 0, 0, 1.2, 0]); at('C', 'E', 0.35, ['pillar', 3.9, 0, 0, 1.1], ['pillar', -3.9, 0, 0, 1.1]); at('C', 'E', 0.7, ['pillar', 3.9, 0, 0, 1.1], ['pillar', -3.9, 0, 0, 1.1], ['candles', 3.4, 1.6]);
  },
  rims: [[SOLID.cliff, ['rock', 'rock_large', 'charred_tree'], 0.35], [SOLID.void, ['rock', 'fence'], 0.2], [SOLID.wall, ['rubble'], 0.12]], crumbs: ['rock', 'rubble'], finish: thaw,
};

/** Ein Salzberg aus drei Haufen; `k` = Größe */
const berg = (r: number, f: number, k: number): Piece[] => [['snow_drift', r, f, 0.3, k, 0], ['snow_drift', r + k * 1.1, f + 0.5, 1.4, k * 0.7, 1], ['snow_drift', r - k, f + 0.7, 2.4, k * 0.6, 2]];
/** Am Salzsee. Weißes Salz, graues Wasser, dazwischen Stege; je weiter hinaus, desto dünner der Boden. Licht: blasse Weite, warm nur an den Siedepfannen. */
export const SALT: Look = {
  base: SOLID.water, floor: G.stone, swept: true, route: 'straight', way: { half: 3.4, ground: G.stone, rough: 0.3, trail: G.slab, track: 1.4 },
  land(c, _p, at) { lake(c, at(20, 20), 24, SOLID.cliff, 4); lake(c, at(166, 88), 18, SOLID.cliff, 4); lake(c, at(50, 92), 15, SOLID.cliff, 3); },
  shape: { _: court(1, 1, 0.45, 0.4), S: blob(1.4), X: blob(1) },
  rooms: {
    // Drei Boote kamen, eines liegt noch hier
    S: ort('Das Ufer der Salzsieder', {
      floor: [[G.dirt, -3, 0, 6, 6, 1.4, 0, 'rund'], [G.slab, 4, 1, 6, 2, 0.6]],
      tall: [['stilt_hut', -9.4, -4.8, 0.6, 0.8, 0], ['boat_wreck', 10, -4.4, -0.6, 1.1, 1020], ['cart', -10, 2.6, 1, 1, 0]],
      set: [['net_rack', 0.6, -7.6, 0, 1, 1020], ['sacks', -6.6, 4.8, 0.4], ['sacks', -5.4, 6.2, 1], ['mooring', 7.6, 4, 0, 1, 1020], ['snow_drift', 8.6, 0.6, 0.6, 1.3, 1], ['fence', 3.4, 7.6, 0, 1, 0]],
    }),
    // Unter jeder Pfanne ein Feuer, über jeder Hütte Dampf, dazwischen Hügel aus Salz
    A: ort('Die Siedehütten', {
      mark: [6.8, 3.6],
      floor: [[G.wood, -3.4, -4.4, 7, 2.6, 0.2], [G.ember, -8.4, 2.4, 2.6, 2.2, 0.6, 0, 'rund'], [G.slab, 4, 5, 6, 4, 0.8, 0, 'rund']],
      riss: [[SOLID.water, -4.4, 6.4, 3.4, 1.4, 0.35, 0, 'rund']],
      tall: [['smoke_hut', -5.6, -5.6, 0.3, 1.05, 0], ['smoke_hut', 1, -6.6, 0, 1.05, 0], ['crane', 9, -4.4, -0.6, 1.05, 1]],
      set: [['bath_tub', -8.4, 1.8, 0.8, 1.3, 1020], ['firewood', -10, -1.4, 0.9, 1, 1020], ['firewood', -2.4, -4.4, 0.2, 1, 1020], ...berg(4.8, -4.6, 1.2), ['sacks', 10.4, -0.6, 0.4], ['barrel', 10.6, 1.4, 0, 1.1, 0], ['lantern', -2.8, -6.4, 0, 1.2, 0]],
    }),
    // Becken neben Becken, dazwischen schmale Stege. Das Schöpfrad hat zuletzt der Wind gedreht
    B: ort('Die flachen Becken', {
      floor: [[G.moss, -5.6, 1.8, 3.4, 2.4, 0.2, 0], [G.shallow, -5.6, 1.8, 2.6, 1.7, 0.1, 0], [G.moss, -5.6, 6.4, 3.4, 2.4, 0.2, 0], [G.shallow, -5.6, 6.4, 2.6, 1.7, 0.1, 0], [G.moss, 0, 6.6, 2.7, 2.4, 0.2, 0], [G.shallow, 0, 6.6, 1.9, 1.7, 0.1, 0], [G.moss, 7.4, 2, 3.0, 3.1, 0.2, 0], [G.shallow, 7.4, 2, 2.2, 2.4, 0.1, 0], [G.slab, 0, 0, 2.6, 2.6, 0.4, 0, 'rund']],
      tall: [['gearwork', -6.4, -4, 0.6, 1.4, 1020]],
      set: [...berg(-9.4, 0, 1.3), ['snow_drift', 9.8, 3.8, 0.4, 1.4, 1], ['snow_drift', 4.2, -8, 0.4, 1.2, 2], ['fish_rack', -3.4, -7, 0.1, 1], ['fence', -9, 5, Q, 1, 0]],
    }),
    // Auf Bohlen liegt es zum Trocknen, in Reihen, wie gekämmt
    K: ort('Der Trockenboden', {
      floor: [[G.wood, 0, -1, 6.6, 5.2, 0.1]],
      tall: [['sail_tent', -2.8, -4.4, 0.2, 1.3, 0]],
      set: [['snow_drift', -5.6, 0.4, 0, 1.2, 0], ['snow_drift', -4.6, 2.8, 0.6, 1.2, 1], ['snow_drift', 4.6, -2, 0.6, 1.2, 2], ['snow_drift', 5, 0.8, 1.2, 1.1, 3], ['sacks', 3.6, 3.6, 0.4], ['sacks', 2, 4.6, 1], ['barrel', 5.6, 2.8, 0, 1.1, 0]],
    }),
    // Es blubbert in jeder Mulde. Über den Rand wächst das Salz wie Eis
    C: ort('Die heißen Quellen', {
      mark: [8.4, 3],
      floor: [[G.moss, -6.4, 4.8, 5.2, 3.7, 0.6, 0, 'rund'], [G.shallow, -6.4, 4.8, 4.4, 3, 0.3, 0, 'rund'], [G.moss, 6.2, -4, 5.6, 3.4, 0.6, 0, 'rund'], [G.shallow, 6.2, -4, 4.8, 2.7, 0.3, 0, 'rund'], [G.moss, 3.6, 6.6, 3.8, 2.4, 0.6, 0, 'rund'], [G.shallow, 3.6, 6.6, 3, 1.7, 0.3, 0, 'rund'], [G.moss, -6.4, -4, 3.6, 2.5, 0.6, 0, 'rund'], [G.shallow, -6.4, -4, 2.8, 1.8, 0.3, 0, 'rund'], [G.slab, 0, 0, 3.4, 2.4, 0.8, 0, 'rund']],
      tall: [['sea_stack', 10, -5.6, 0.4, 1, 0]],
      set: [['lava_vent', 9.8, -3, 0, 1, 0], ['lava_vent', -8.6, 7, 0, 0.9, 2], ['snow_drift', 3, -6.4, 0.3, 1.6, 0], ['rock', 4.6, -2.6, 0, 1.3], ['rock', -3.4, 3.8, 0, 1.3], ['snow_drift', -9.4, 5, 0.8, 1.5, 2], ['snow_drift', -3, 7.4, 2, 1.2, 3], ['cage', 9.4, 6.6, -1, 1.1, 1], ['fence', -9.4, 0.4, Q, 1, 0]],
    }),
    // Berge, zwischen denen man sich verläuft. Die Wachen schlafen, wo sie standen
    D: ort('Zwischen den Salzbergen', {
      mark: [-4.6, 4.4],
      floor: [[G.slab, 0, 0, 8, 6, 1, 0, 'rund'], [G.dirt, -5, 5, 4, 2.8, 1, 0, 'rund']],
      tall: [['salt_hill', 4.6, -6.2, 0.1, 1.55], ['salt_hill', 10.4, -2, -0.5, 1.2], ['salt_hill', -6.8, -5.6, 0.4, 1.3]],
      set: [['snow_drift', 8.8, 4.6, 0.5, 2, 3], ['snow_drift', -9.8, 2.4, 1.5, 1.8, 1], ['sacks', 9, 1.6, 0.4], ['weapon_rack', 5.4, 7, 2.8], ['campfire', 2.4, 6.4, 0, 0.9, 1], ['banner_torn', -7.8, -2, 0.7, 1.2]],
    }),
    // Ein Schiff fuhr einst zu weit hinaus und fror im Salz fest. Unter den Platten ist Wasser
    X: ort('Die dünne Kruste', {
      floor: [[G.slab, 0, 0, 9, 7.6, 0.8, 0, 'rund'], [G.moss, -5, 3.4, 3, 1.4, 0.8, 0.4, 'rund'], [G.shallow, -5, 3.4, 2.2, 0.8, 0.5, 0.4, 'rund'], [G.moss, 5.4, 4.6, 2.8, 1.4, 0.8, -0.5, 'rund'], [G.shallow, 5.4, 4.6, 2, 0.8, 0.5, -0.5, 'rund']],
      tall: [['ship_stern', -5.4, -5.4, 0.5, 0.8, 0], ['mast', 3.6, -6, -0.3, 0.85, 0]],
      set: [['snow_drift', -8.6, -2.8, 0.4, 1.8, 0], ['snow_drift', -1.6, -5.6, 1.4, 1.5, 1], ['snow_drift', 5.6, -5, 0.4, 1.3, 2], ['ship_rib', 7.4, -3, 0.5, 1.1, 0], ['ship_rib', 8.8, -1, 0.7, 1, 0], ['anchor', 8, 1.6, -0.8, 1.3], ['bones', 1.4, -4.4], ['snow_drift', 9.2, 5, 1, 1.4, 3], ['fence', -8.6, 5.4, 0.9, 1, 1]],
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    for (const [a, b] of [['S', 'A'], ['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'X']] as const) { at(a, b, 0.3, ['snow_drift', 3.8, 0, 0.4, 1.3, 1], ['fence', -3.6, 0, Q, 1, 0]); at(a, b, 0.75, ['mooring', -3.4, 0, 0, 1, 1020], ['snow_drift', -3.9, 1.8, 1, 1.2, 2]); }
    at('B', 'K', 0.5, ['sacks', 3, 0, 0.4]); at('S', 'A', 0.5, ['lantern', 3.4, 0, 0, 1.2, 0]); at('B', 'C', 0.5, ['lantern', 3.4, 0, 0, 1.2, 0]); at('C', 'D', 0.5, ['lantern', 3.4, 0, 0, 1.2, 0]);
  },
  rims: [[SOLID.water, ['snow_drift', 'snow_drift', 'rock'], 0.5], [SOLID.cliff, ['rock', 'rock_large'], 0.4]], crumbs: ['rock', 'shells'], finish: thaw,
};

/** Ziegel, ordentlich aufgesetzt: `n` nebeneinander, zwei hintereinander */
const ziegel = (n: number, r: number, f: number, rot = 0): Piece[] => Array.from({ length: n * 2 }, (_, i): Piece => ['blocks', r + (i % n) * 1.9, f + Math.floor(i / n) * 1.5, rot, 1.15]);
/** In der alten Ziegelei. Der Weg folgt dem Ziegel: Lehm, Form, Ofen, Trockenhalle, Mauer. Licht: die drei Öfen, jeder heller als der vorige. */
export const BRICKS: Look = {
  base: SOLID.cliff, floor: G.dirt, swept: true, route: 'ortho', way: { half: 4, ground: G.dirt, rough: 0.2, trail: G.stone, track: 1.4 },
  land(c, p, at) { band(c, p, SOLID.ruin, 4, 0.2); lake(c, at(104, 118), 20, SOLID.lava, 3); lake(c, at(78, 34), 22, SOLID.cliff, 3); lake(c, at(126, 24), 18, SOLID.void, 3); },
  shape: { _: square(0.9, 1.05, 0.12), B: bend(square(0.9, 1.05, 0.12)), S: blob(1.4), C: square(1.1, 0.9, 0.12), X: square(1, 1, 0.3) },
  rooms: {
    // Hier stachen sie den Lehm. Die Grube ist voll Regen, der Kran hängt noch darüber
    S: ort('Die Lehmkuhle', {
      floor: [[G.path, 3, 0, 7, 6, 1.2, 0, 'rund'], [G.field, -5, -4, 4, 2.6, 0.8, 0, 'rund']],
      riss: [[SOLID.water, 7.6, 2.4, 2.4, 3, 0.35, 0, 'rund']],
      tall: [['crane', 9, -4.6, -0.6, 1.15, 1]],
      set: [['cart', -8.6, -3, 0.9, 1, 1], ['log', 3, -7.4, 0.2, 0.9, 0], ['dug_earth', 5.4, -6.4, -0.3, 1.3], ['dug_earth', -7.6, 2.6, 0.8, 1.3], ['weapon_rack', -4.6, -7, 0.3, 1, 2], ['lantern', 1, -8, 0, 1.2, 0], ['barrel', 5.6, 6.4, 0, 1.1, 0]],
    }),
    // Der erste Ofen. Davor stehen die Stapel in Reih und Glied, fertig zum Verladen
    A: ort('Die Verladehalle', {
      mark: [-3, -4.4],
      floor: [[G.stone, -1, -3, 8, 4, 0.2], [G.wood, 6, 4, 4.4, 4, 0.1], [G.ember, -3, -3, 3, 2, 0.6, 0, 'rund']],
      riss: [[SOLID.void, 2, 9, 4, 1.4, 0.35, 0, 'rund']],
      tall: [['prop_beam', -7.4, -5, 0.3, 1.4, 0], ['prop_beam', 1.6, -7.8, 0, 1.4, 1]],
      set: [...ziegel(2, 6, 1), ...ziegel(2, 6, 5), ['cart', 9.4, -2, -0.3, 1.1, 0], ['blocks', -9, 0.4, Q, 1.15], ['blocks', -9, 2.6, Q, 1.15], ['ore_cart', -8, -2, 0.8, 1, 0], ['crate', 10, -5, 0.2, 1, 3]],
    }),
    // Auf langen Tischen liegen frische Ziegel, weich wie Brot
    B: ort('Der Formplatz', {
      floor: [[G.wood, -5.4, -1, 4.4, 6.4, 0.1], [G.path, 5, 3, 4, 4, 1, 0, 'rund']],
      riss: [[SOLID.water, 6, 3.4, 2.6, 1.8, 0.35, 0, 'rund']],
      tall: [['sail_tent', -5.4, -6.4, 0.2, 1.5, 0]],
      set: [['table', -7.8, -2.4, Q, 1.1, 0], ['table', -4.6, -2.8, Q, 1.1, 0], ['table', -7.8, 1.2, Q, 1.1, 0], ['table', -7.4, 4.8, Q, 1.1, 0], ['blocks', -5.6, 6.6, 0.1, 1.1], ['blocks', -3.6, 7, 0.1, 1.1], ['sacks', 8, -0.6, 0.4], ['barrel', 7.6, 6, 0, 1.1, 0], ['dug_earth', 8.4, 2.4, -0.5, 1.2]],
    }),
    // Der größte der drei, so alt wie die Straße. Von allen Seiten wird Kohle nachgeworfen
    C: ort('Der alte Brennofen', {
      mark: [2, -4.8],
      floor: [[G.ember, 2, -3.6, 5, 3, 0.8, 0, 'rund'], [G.stone, 0, 1, 7, 4, 0.6, 0, 'rund']],
      riss: [[SOLID.lava, -1.5, 7.2, 4.6, 1.3, 0.35, 0, 'rund']],
      tall: [['chimney', -9.6, -4.6, 0.5, 1, 0], ['coal_heap', -8.6, -0.8, 0.4, 1.15, 0]],
      set: [['bellows', 5, -5.6, -0.6, 1.4, 1020], ['ore_cart', 9.4, 2.6, -0.6, 1, 2], ['barrel', -9.4, 2.6, 0, 1.2, 0], ['barrel', -8.4, 3.8, 0, 1.2, 0], ...ziegel(2, 7, 5.4)],
    }),
    // Zwischen Pfeilern stehen die Ziegel mannshoch. In der warmen Luft hat sich etwas eingenistet
    D: ort('Die Trockenhalle', {
      mark: [0.6, -5.2],
      floor: [[G.stone, 0, -1, 10, 6, 0.1], [G.wood, 0, -1, 2.4, 7, 0.1], [G.ember, 0.6, -4, 3, 2, 0.6, 0, 'rund']],
      riss: [[SOLID.lava, 0, 8.4, 4.4, 1.2, 0.35, 0, 'rund']],
      tall: [['pillar', -4.4, -6.4, 0, 1.4], ['pillar', 5.8, -6.4, 0, 1.4], ['pillar', -10, -1.6, 0, 1.4], ['pillar', 10.4, -1.6, 0, 1.4]],
      set: [...reihe('blocks', 3, -8.8, -5.4, -6, -5.4, 0, 1.2), ...reihe('blocks', 3, -9.2, -3.6, -6.4, -3.6, 0, 1.2), ...reihe('blocks', 3, 7.2, -5.2, 10, -5.2, 0, 1.2), ...reihe('blocks', 3, 7.4, -3.4, 10.2, -3.4, 0, 1.2), ['lantern', -4.6, -4, 0, 1.2, 0], ['cart', 4.4, 7.4, 2, 0.9, 0]],
    }),
    // Quer über den Weg, halb hoch, halb fertig. Der Mörtel in der Wanne ist noch nass
    X: ort('Die halbe Mauer', {
      floor: [[G.stone, 3, -4.6, 9, 2, 0.4, -0.18], [G.path, -3, 4, 6, 3.4, 1, 0, 'rund']],
      riss: [[SOLID.void, -3, 8.4, 5, 1.8, 0.35, 0, 'rund']],
      tall: [['wall_ruin', -1, -6.6, 0, 1.7, 0], ['wall_ruin', 2.8, -6, 0, 1.7, 1], ['wall_ruin', 6.6, -5.2, -0.2, 1.7, 2], ['prop_beam', 9.8, -3.4, -0.4, 1.4, 0], ['crane', 10.6, 0.8, -1.2, 1.1, 1]],
      set: [...ziegel(3, 1, -3.6, -0.1), ['blocks', 8, 4.4, -0.8, 1.2], ['blocks', 9.4, 5.6, -0.8, 1.2], ['bath_tub', 6.6, -2, -0.3, 1, 1020], ['ore_cart', 7.4, 1.4, -0.8, 1, 0], ['banner', -4.4, -7, 0.2, 1.4], ['brazier', -7.6, 3.4, 0, 1.2]],
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    at('S', 'A', 0.5, ['blocks', 3.9, 0, Q, 1.1], ['lantern', -3.9, 0, 0, 1.2, 0]); at('A', 'B', 0.5, ['blocks', 3.9, 0, Q, 1.1], ['blocks', 3.9, 2, Q, 1.1], ['crate', -3.9, 0, 0.2, 1, 3]); at('B', 'C', 0.5, ['barrel', 3.9, 0, 0, 1.2, 0], ['lantern', -3.9, 0, 0, 1.2, 0]); at('C', 'D', 0.5, ['blocks', -3.9, 0, Q, 1.1], ['brazier', 3.9, 0, 0, 1.2]); at('D', 'X', 0.4, ['blocks', 3.9, 0, Q, 1.1], ['blocks', -3.9, 0, Q, 1.1]); at('D', 'X', 0.8, ['wall_ruin', 4.6, 0, Q, 1.2, 0], ['lantern', -3.9, 0, 0, 1.2, 0]);
  },
  rims: [[SOLID.cliff, ['rock', 'rock_large'], 0.4], [SOLID.ruin, ['blocks', 'rubble', 'crate'], 0.18], [SOLID.lava, ['obsidian'], 0.3]], crumbs: ['rock', 'rubble'],
  finish(c, p) { const k = p.byKey; rails(c, p.links.filter((l) => l.a === k.A || l.a === k.B).flatMap((l) => l.pts), 0.2); thaw(c); },
};

/** In der alten Karawanserei. Hof um Hof um einen verschlossenen Innenhof, jeder für etwas anderes: Ware, Wasser, Feuer, Tiere. Licht: Laternen unter den Arkaden, in der Mitte die Feuerschale. */
export const CARAVAN: Look = {
  base: SOLID.wall, floor: G.dirt, swept: true, route: 'ortho', way: { half: 4, ground: G.stone, rough: 0.2, trail: G.path, track: 1.4 },
  land(c, _p, at) { lake(c, at(82, 96), 13, SOLID.ruin, 2); lake(c, at(128, 116), 22, SOLID.cliff, 4); lake(c, at(134, 16), 16, SOLID.cliff, 3); },
  shape: { _: square(1, 0.94, 0.18), S: blob(1.2), X: court(1, 1, 0.35), K: square(1, 1, 0.3) },
  rooms: {
    // Die Esel sind abgeladen und weigern sich, auch nur einen Huf weiterzugehen
    S: ort('Der Karawanenweg', {
      floor: [[G.sand, 2, 1, 8, 5, 1.2, 0, 'rund'], [G.path, -3, -4, 3, 4, 0.8, 0.6]],
      tall: [['dune_tent', 9.4, -3.8, -0.7, 1.1, 0], ['cart', -10, 1.6, 1, 1.1, 0]],
      set: [['sacks', -7.4, 4.4, 0.4], ['sacks', -6, 5.8, 1.1], ['crate', 3.8, -6.8, 0.2, 1, 3], ['crate', 2.2, -7.4, 0.4, 1, 2], ['campfire', 7, 4.4, 0, 0.9, 1], ['log', 5.2, 6.4, 0.5, 0.8, 0], ['lantern', 6, -5, 0, 1.2, 0], ['donkey', -1.4, -7.2, 0.3, 1.1, 0], ['donkey', 7, 1.4, -0.5, 1.05, 0], ['donkey', -3, 7.3, 0.2, 1.05, 1], ['haystack', 9, 3, -0.6, 0.7]],
      more(_s, x) { arch(x, 8.6, 1.5); },
    }),
    // Ballen bis unter die Bögen. Zwischen ihnen lagert Öl für hundert Nächte
    A: ort('Der Hof der Ballen', {
      mark: [-5.4, 3.6],
      floor: [[G.stone, 0, 0, 8, 7, 0.2], [G.wood, -5, -4.8, 5, 2.6, 0.1]],
      tall: [['sail_tent', -7.4, -5.2, 0.4, 1.7, 0], ['pillar', -2.4, -7.6, 0, 1.4], ['pillar', 10.4, -2.6, 0, 1.4]],
      set: [['crate', -3.6, -5.4, 0.1, 1.3, 1], ['crate', -2, -5.6, -0.1, 1.3, 2], ['crate', -2.8, -4, 0.2, 1.2, 3], ['sacks', -4.8, -3.8, 0.3, 1.2], ['sacks', -9.8, -1.4, 0.8, 1.2], ['sacks', -10, 0.4, 1.4, 1.2], ['barrel', 8.6, -4.6, 0, 1.2, 0], ['barrel', 7.4, -5.6, 0, 1.2, 0], ['barrel', 9, -6, 0, 1.2, 0], ['lantern', 6, -5, 0, 1.2, 0], ['crate', 9.8, 1.2, 0.2, 1.2, 2]],
    }),
    // Alle Wege führen zum Brunnen. Im Sand stehen die Hufspuren, die umkehren
    B: ort('Der Brunnenhof', {
      floor: [[G.sand, 0, 0, 8, 6.6, 0.6, 0, 'rund'], [G.tile, -1.4, -4.4, 3.8, 3, 0.1, 0, 'rund']],
      riss: [[SOLID.void, 0, 7.8, 3.4, 1.3, 0.35, 0, 'rund']],
      tall: [['well', -1.4, -4.8, 0, 1.6], ['dead_palm', -7.4, -4, 0.5, 1.3, 0], ['pillar', 4, -7.6, 0, 1.3]],
      set: [['garden_bench', -5.2, -5.4, 0.4], ['urn', 1.6, -4.8, 0, 1.5], ['urn', 2.4, -3.6, 0, 1.2], ['sacks', -7.4, 1, 1], ['bath_tub', -7, 3.4, 1.2, 1, 1020], ['lantern', 7.6, 1.4, 0, 1.2, 0], ['barrel', 7.8, -0.6, 0, 1.1, 0]],
    }),
    // Der Tee ist kalt, die Kissen liegen noch im Kreis
    K: ort('Die Teestube', {
      floor: [[G.wood, 0, 0, 6.4, 5.6, 0.1], [G.moss, 0.4, 0, 3.4, 2.8, 0.1, 0, 'rund']],
      tall: [['hearth', 2.6, -5, -0.1, 1.2, 1020], ['loom', -5.4, 1.4, 1.2, 1, 0]],
      set: [['straw_mat', 1, 1.6, 0.3, 0.9], ['long_table', 5.4, -1.6, -1.2, 0.8], ['urn', 0.2, -5, 0, 1.4], ['fur_rug', -1.6, 3.4, 0.4, 0.9, 1020], ['candles', 4.6, -4], ['garden_bench', 3.4, 4.8, 2.7]],
    }),
    // Drei Schalen für drei Nächte. Solange eine brennt, bleibt die Finsternis draußen
    C: ort('Der Hof der Feuerschalen', {
      core: 2.6,
      mark: [6.4, -3.4],
      floor: [[G.tile, 0, 0, 8.4, 7.4, 0.1, 0, 'rund'], [G.stone, 0, 0, 6, 5.2, 0.1, 0, 'rund'], [G.ember, 0, 0, 3.4, 3, 0.6, 0, 'rund']],
      riss: [[SOLID.ruin, 0, 8.4, 3.4, 1, 0.35, 0]],
      tall: [['fire_bowl', 0, 0, 0, 1.1, 0], ['pillar', -8.6, -5, 0, 1.4], ['pillar', -3, -7.4, 0, 1.4], ['pillar', 3, -7.4, 0, 1.4], ['pillar', 9.4, -5.4, 0, 1.4]],
      set: [['banner', -5.8, -6.2, 0.3, 1.3], ['garden_bench', 0, -6.4, 0], ['straw_mat', -7, 0, 0.3, 0.9], ['straw_mat', -6, -3, 0.9, 0.9], ['sacks', -9, -2, 0.5], ['urn', 9.6, 0.4, 0, 1.4]],
    }),
    // Box an Box unter einem langen Dach. Drei Esel standen hier, drei sind lieber draußen
    E: ort('Die Ställe', {
      mark: [-5.4, 4.4],
      floor: [[G.field, 5, -4, 6.4, 3.4, 0.4], [G.field, -8, 1, 3, 5, 0.6]],
      riss: [[SOLID.void, 8.4, 7, 2.6, 1.8, 0.35, 0, 'rund']],
      tall: [['farmhouse', 5.6, -7.8, -0.1, 0.85, 0]],
      set: [['fence', 1.4, -4, Q, 0.9, 0], ['fence', 4.4, -3.4, Q, 0.9, 0], ['fence', 7.4, -3.4, Q, 0.9, 0], ['donkey', 5.4, -0.9, 0.3, 1.05, 0], ['haystack', 3, -4.6, 0.2, 0.7], ['haystack', 10, -2.6, -0.6, 1], ['haystack', 6, -3.8, 0.2, 0.6], ['bath_tub', 9.6, 1.2, -1, 1, 1020], ['sacks', 10, 3, 0.4], ['cart', -9.6, -2, 0.6, 1, 0], ['barrel', -9.4, 1.6, 0, 1.1, 0]],
    }),
    // Morgen früh geht es hier hinaus. Heute Nacht bleibt das Tor zu
    X: ort('Das Morgentor', {
      floor: [[G.stone, 2, 0, 7, 6, 0.2], [G.path, 6, -2, 5, 1.8, 0.4, 0.6]],
      riss: [[SOLID.water, -6, 5, 3.4, 1.8, 0.35, 0, 'rund']],
      tall: [['gatehouse', 7.4, -6, -0.6, 0.8, 0], ['dune_tent', -8.6, -1.6, 0.8, 1.05, 0]],
      set: [['dead_palm', -10.6, 2, 0.4, 1.2, 0], ['reeds', -8.8, 6.4], ['reeds', -3.2, 6.8], ['cart', 8.8, 2, -1, 1, 0], ['sacks', 7.6, 4.4, 0.4], ['crate', 6.4, 5.8, 0.2, 1.1, 2], ['lantern', 3.6, -5, 0, 1.2, 0], ['banner', -4.4, -5.6, 0.2, 1.3], ['campfire', -5, 0.6, 0, 0.8, 1]],
    }),
  },
  legs(c, p) {
    const at = (a: string, b: string, t: number, ...l: Piece[]) => amWeg(c, p, a, b, t, ...l);
    at('S', 'A', 0.5, ['sacks', 3.9, 0, 0.4], ['lantern', -3.8, 0, 0, 1.2, 0]); for (const [a, b] of [['A', 'B'], ['B', 'C'], ['C', 'E'], ['E', 'X']] as const) { at(a, b, 0.3, ['pillar', 4, 0, 0, 1.2], ['pillar', -4, 0, 0, 1.2]); at(a, b, 0.7, ['pillar', 4, 0, 0, 1.2], ['pillar', -4, 0, 0, 1.2], ['lantern', 3.7, 1.8, 0, 1.2, 0]); }
    at('B', 'C', 0.5, ['sacks', -3.8, 0, 0.6], ['crate', -3.9, 1.6, 0.2, 1, 2]); at('C', 'E', 0.5, ['haystack', 4.2, 0, 0, 0.8]); at('E', 'X', 0.5, ['cart', -4.6, 0, 0.1, 0.9, 0]);
  },
  rims: [[SOLID.wall, ['rubble', 'crate'], 0.1], [SOLID.ruin, ['crate', 'barrel', 'rubble'], 0.2], [SOLID.cliff, ['rock', 'rock_large'], 0.35]], crumbs: ['rock', 'bones'], finish: thaw,
};
