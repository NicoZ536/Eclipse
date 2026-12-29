/**
 * Freie Expeditionen in den Aschelanden: der Vorrat, aus dem der Startwert die Orte zieht (free_kit). Die meisten stammen aus den Karten der Aufträge, die übrigen gibt es nur hier.
 * Zeichnen in Bildachsen: orte_kit.
 */
import type { RoomType } from '../../../../contracts/sim';
import { G, SOLID, blob, type Look } from './ashlands_kit';
import { FREE1 } from './ashlands_look2';
import { FREE2 } from './ashlands_look3';
import { FREE3 } from './ashlands_look4';
import { MORNING_LOOK } from './ashlands_look_morning';
import { STORY } from './ashlands_look1';
import { DOOR_LOOKS } from './doors_ashlands';
import { isFree, lead, reserve, type Piece, type Pool } from './free_kit';
import { bogen, ort, type Ort } from './orte_kit';
import type { RoomModule } from './types';

/** Orte, die es nur in freien Expeditionen gibt */
const ALONE: Record<string, Ort> = {
  // Jemand hat hier Schwert um Schwert in den Boden gesteckt und jeden Morgen gezählt
  blades: ort('Friedhof der Klingen', {
    floor: [[G.dirt, 0, 0, 9, 7, 1.4, 0, 'rund'], [G.stone, 0, -4.6, 3.4, 2.4, 0.6, 0, 'rund']], riss: [[SOLID.void, 7.4, 6, 3.4, 2, 0.35, 0, 'rund']],
    tall: [['statue', 0, -5.6, 0, 1.8, 0]],
    set: [...bogen('weapon_rack', 6, 8.4, -1.7, 1.7, 1.2, 0.85), ['banner_torn', -3.4, -5.6, 0.2, 1.4], ['banner_torn', 3.6, -5.8, -0.2, 1.4], ['gravestone', -7.4, 4.4, 0.6, 1.2], ['gravestone', -5.6, 5.8, 0.4, 1.2], ['skull_pile', -4, 7.4], ['candles', -1.4, -3.8]],
  }),
  // Der Splitter schlug mitten in die Kette. Beide Enden zeigen noch aufeinander
  breach: ort('Bruch der Sonnenkette', {
    core: 3, floor: [[G.stone, 0, 0, 9.4, 8, 0.8, 0, 'rund'], [G.corrupted, 0, 0, 6, 5, 1, 0, 'rund']], riss: [[SOLID.void, 0, 0, 2.7, 2.2, 0.35, 0, 'rund']],
    tall: [['sun_link', -7.4, -4.4, 0.9, 1.3, 0], ['sun_link', 7.4, 4.4, 0.9, 1.1, 0], ['eclipse_shard', -1.6, -6.4, 0.2, 2, 0]],
    set: [['crystal_violet', 3.4, -5.4, 0, 1.1], ['chain_link', 8.4, -3, -0.6, 1.4, 1021], ['chain_link', -8.6, 3, 0.8, 1.4, 1021], ['rubble', -4, 6.4, 0.3], ['bones', 4, 6.8]],
  }),
  // Tisch, Thron, Teppich: alles aus dem, was die Öfen übrig ließen
  slag: ort('Thron der Schlacke', {
    floor: [[G.tile, 0, 0, 10, 7.4, 0.2], [G.ember, 0, -4.4, 5, 2.6, 0.8, 0, 'rund'], [G.corrupted, 0, 2, 1.8, 5, 0.2]], riss: [[SOLID.lava, -9, 5, 3, 2.6, 0.35, 0, 'rund'], [SOLID.lava, 9, 5, 3, 2.6, 0.35, 0, 'rund']],
    tall: [['statue_giant', 0, -7, 0, 0.8, 0], ['chimney', -6.8, -5.6, 0.3, 1, 0], ['chimney', 6.8, -5.6, -0.3, 1, 0]],
    set: [['brazier', -3, -4.4, 0, 1.4], ['brazier', 3, -4.4, 0, 1.4], ['obsidian', -9.4, -1.4, 0, 1.6], ['obsidian', 9.4, -1.4, 0, 1.6], ['cage', -8, 1.4, 0.8, 1.1, 1], ['skull_pile', 4.6, -6], ['skull_pile', -4.4, -6.2]],
  }),
  // Wo die Straße in die Lava lief, lief der Letzte einfach weiter
  ford: ort('Furt der Verbrannten', {
    floor: [[G.stone, 0, 0, 10, 2, 0.4, 0.3], [G.ember, 0, -5, 7, 2, 1, 0, 'rund']], riss: [[SOLID.lava, -5.4, 5.4, 4.4, 2.2, 0.35, 0, 'rund'], [SOLID.lava, 6.4, -5, 3, 1.6, 0.35, 0, 'rund']],
    tall: [['obelisk', -5.8, -5.8, 0.3, 1.5, 0], ['charred_tree', 0.6, -7.2, 0.4, 1.8, 0]],
    set: [['statue', 3.6, -4.6, -0.6, 0.7, 2], ['statue', -2.6, -4.8, 0.4, 0.7, 0], ['statue_broken', 7.4, 4, -0.9, 1, 0], ['cart', 8.6, 0.6, -1, 1, 1], ['obsidian', -9, 1, 0, 1.4], ['bones', 4.4, 6]],
  }),
  // Schwarzes Glas, senkrecht aus dem Boden. Es singt, wenn man daran klopft
  organ: ort('Die Glasorgel', {
    floor: [[G.stone, 0, 0, 8, 6, 1, 0, 'rund'], [G.ember, 0, -5.4, 7, 2, 0.8, 0, 'rund']],
    tall: [['obsidian', -5.4, -5, 0.4, 2.2, 0], ['obsidian', -2, -6.6, 1, 2.8, 1], ['obsidian', 2.2, -6.6, 2, 3, 0], ['obsidian', 6, -5, 2.6, 2.2, 1]],
    set: [['garden_bench', 0.2, -3.4, 0, 1], ['obsidian', -9, 0.6, 0, 1.4], ['obsidian', 9, 1.4, 0, 1.3], ['candles', -1.8, -3.8], ['candles', 2.2, -3.8], ['skull_pile', -7, 5], ['lava_vent', 6.4, 5.8, 0, 0.9, 0]],
  }),
  // Vier Loren, vier Himmelsrichtungen, und keine wusste, wer Vorfahrt hat
  crash: ort('Der große Zusammenstoß', {
    core: 2.8, floor: [[G.dirt, 0, 0, 9, 7.4, 1, 0, 'rund'], [G.ash, 0, 0, 5, 4, 1, 0, 'rund']],
    tall: [['ore_cart', -0.9, -0.6, 0.8, 1.3, 1], ['ore_cart', 1.4, 0.6, 2.4, 1.3, 1], ['crane', -7.4, -4.8, 0.6, 1.3, 1]],
    set: [['ore_cart', 7.4, -4, -0.9, 1.1, 0], ['coal_heap', 9, 1.6, -0.6, 0.9, 0], ['prop_beam', 2, -7.6, 0, 1.2, 0], ['crate', -9, 2.4, 0.3, 1.1, 3], ['barrel', -8, 4.2, 0, 1.1, 3], ['weapon_rack', 5.8, 6.4, 2.6, 1.1, 2], ['lantern', -4.6, -5.6, 0, 1.2, 0]],
  }),
  // Gesprochen wird hier nur einmal im Jahr, und dann alle zugleich
  council: ort('Rat der Schlote', {
    floor: [[G.tile, 0, 0, 6.4, 5.6, 0.2, 0, 'rund'], [G.stone, 0, 0, 9, 7.6, 1, 0, 'rund']], riss: [[SOLID.lava, 0, 7.4, 4.4, 1.4, 0.35, 0, 'rund']],
    tall: [['chimney', -8, -4, 0.7, 1, 1], ['chimney', -3, -6.8, 0.3, 1.2, 0], ['chimney', 3, -6.8, -0.3, 1.2, 0], ['chimney', 8, -4, -0.7, 1, 1]],
    set: [['garden_bench', -5, -2.4, 0.9], ['garden_bench', 5, -2.4, -0.9], ['rune_stone', 0, -5.4, 0, 1.4], ['coal_heap', -9.4, 2, 0.8, 0.8, 0], ['barrel', 9, 2.4, 0, 1.1, 3], ['urn', 0, -8, 0, 1.4]],
  }),
  // Klein und eng: Kammern hinter brüchigen Wänden
  wine: ort('Das vergessene Fass', { floor: [[G.tile, 0, 0, 4, 3.4, 0.2]], tall: [['cask', -2.4, -4, 0.3, 0.95, 0]], set: [['candles', 0, -3.4], ['barrel', 3.6, -2.4, 0, 1.1, 0], ['table', -4.2, 0.4, 1.2, 0.8]] }),
  hoard: ort('Versteck der Kettenknechte', { floor: [[G.wood, 0, 0, 4, 3.4, 0.2]], tall: [['chain_link', 2.6, -3.6, -0.3, 1.3, 1020]], set: [['bunk', -3.4, -2.6, 0.6, 0.9, 1], ['lantern', 0, -3.8, 0, 1.1, 0], ['sacks', 4, 0.4, 0.4]] }),
  cinder: ort('Kammer der letzten Glut', { floor: [[G.ember, 0, -1, 3.4, 2.8, 0.6, 0, 'rund']], tall: [['cold_forge', 0, -3.6, 0, 1, 1020]], set: [['anvil', -3.6, -1.4, 0.6, 1.3], ['urn', 3.6, -1.8, 0, 1.3], ['candles', 2.4, -3]] }),
};

const ALL: Record<string, Look> = { ...STORY, ...FREE1, ...FREE2, ...FREE3, ...DOOR_LOOKS, ...MORNING_LOOK };
const around = blob(1.5, 1.05, 0.98), opened = new WeakMap<RoomModule, RoomModule>();
/** Ort samt seinem Umriss: Auf der freien Karte schneidet er ihn selbst aus dem Gelände, dazu kommt die helle Spur des Wegs */
function open(m: Ort, floor: number, shape = around, name = m.name): RoomModule {
  let o = opened.get(m); if (o) return o;
  opened.set(m, (o = {
    ...m, name, mark: undefined,
    shape(x) {
      if (!isFree(x.room)) return m.shape?.(x); const { c, room: r } = x; (m.umriss ? m.umriss(c, r, floor) : shape(c, r, x, floor)); reserve(x); m.shape?.(x);
      if (r.slot !== 'secret') lead(c, x.plan, r, G.path, G.dirt, [G.ash, G.dirt, G.stone, G.moss, G.grass, G.field, G.sand, G.slab], 1.5, 0.8);
    },
  })); return o;
}
/** Zieht den Ort `Karte.Zeichen` aus den Karten der Aufträge; Bauart ist die Karte */
const p = (list: string): Piece[] => list.split(' ').map((s) => {
  const [id, k] = s.split('.') as [string, string?], look = k ? ALL[id] : undefined, m = (k ? look?.rooms[k] : ALONE[id]) as Ort | undefined; if (!m) throw new Error(`Ort fehlt: ${s}`);
  /* Fels in der Innenecke (bend) passt nur zu den Wegen der Auftragskarte */ const shape = s === 'ash_bricks.B' || s === 'ash_telescope.B' ? around : look?.shape?.[k!] ?? look?.shape?._;
  return { m: open(m, look?.floor ?? G.ash, shape, /* so heißt auch ein Raum vor der Kettenschmiede */ s === 'frost_stones.A' ? 'Das Lager der warmen Steine' : undefined), kin: id, ...(m.hero?.length ? { hero: m.hero } : {}) };
});
const sides: Partial<Record<RoomType, Piece[]>> = {
  treasure: p('ash_vents.K ash_treasure.K ash_salt.K ash_bandages.K doors_toys.K ash_urns.B'), shrine: p('ash_blessing.B ash_urns.D ash_dark.B'),
  event: p('frost_stones.K ash_glass.B cit_beast.C doors_links.B ash_caller.B ash_caller.D'), merchant: p('ash_caravan.K ash_cellar.B ash_signal.K'), puzzle: p('ash_hammer.B ash_jester.B ash_glass.D'),
};
export const ASH_POOL: Pool = {
  start: p('ash_couriers.S ash_hammer.S ash_bandages.S ash_jester.S ash_telescope.S ash_bricks.S ash_caravan.S cit_coal.S frost_stones.S doors_kiln.S doors_links.S ash_giant.S'),
  fight: p('blades breach ford organ crash council ash_bandages.C ash_bandages.D ash_cellar.A ash_cellar.C ash_cellar.D ash_jester.C ash_treasure.B ash_treasure.C ash_treasure.X ash_telescope.A ash_telescope.C ash_salt.A ash_salt.C ash_salt.D ash_salt.X ash_bricks.C ash_bricks.X ash_caravan.A ash_caravan.C ash_caravan.E ash_caravan.X cit_beast.A cit_coal.A cit_coal.B cit_coal.C cit_coal.D frost_stones.A frost_stones.C frost_stones.X morning_glass.A morning_glass.B morning_glass.C doors_chainforge.B doors_chainforge.C doors_kiln.B doors_kiln.C doors_kiln.D doors_links.A doors_links.C doors_toys.C doors_toys.B ash_hammer.A ash_hammer.C ash_vents.A ash_vents.C ash_vents.X ash_caller.A ash_caller.C ash_tusk.C ash_blessing.C ash_dark.C ash_dark.E ash_signal.C'),
  key: p('slag ash_hammer.E ash_jester.E ash_cellar.X ash_telescope.E ash_bricks.D cit_beast.B cit_beast.D cit_coal.E frost_stones.E morning_glass.E doors_chainforge.E doors_links.E ash_tusk.D ash_bandages.E'),
  camp: p('ash_hammer.D ash_jester.D ash_telescope.B ash_bricks.B frost_stones.B'), secret: p('wine hoard cinder'), sides,
};
