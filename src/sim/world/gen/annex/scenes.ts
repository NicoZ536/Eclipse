/**
 * Einrichtung der acht Orte. Hinten im Bild (von links über oben nach rechts: -0,8 … -2,36 … 2,36) steht Hohes an der Wand, vorn Niedriges.
 * Bodenstücke (Matten, Podeste, Schlagfelder) liegen genau auf SPOTS; alles Feste hält davon und von der Mitte Abstand.
 */
import { exact } from '../../../../core/exact';
import { GROUND as G, type DoorId, type PropKind } from '../../../../contracts/ids';
import { TAU, hypot, wrapAngle } from '../../../../core/math';
import { DOORS } from '../../../../data/doors';
import { spotsOf } from '../../../../data/doors/layout';
import { sdCircle, type PropOpts, type Sdf } from '../canvas';
import { wall } from '../regions/shared';
import type { RoomCtx, Stage } from '../stage';

/** Bühne an der Wand in Richtung `a`, `m` Meter davor, Blick zur Mitte */
const at = (x: RoomCtx, a: number, m: number): Stage => x.at(a, wall(x, a) - m);
/** Stellt etwas so nah wie möglich an die Wand; reicht der Platz nicht, rückt es zur Mitte und wird etwas kleiner */
const set = (x: RoomCtx, kind: PropKind, a: number, m: number, rot = 0, o: PropOpts = {}) => { for (const k of [1, 0.9]) for (const d of [0, 0.25, 0.5, -0.25, 0.8, 1.1]) { const p = at(x, a, m + d).put(kind, 0, 0, rot, { ...o, scale: (o.scale ?? 1) * k }); if (p) return p; } return null; };
/** Füllt den Rand mit Kleinem, wo nach den großen Stücken noch Platz ist: Räume enden voll, nicht leer */
const fill = (x: RoomCtx, step: number, list: [PropKind, number, number?][]) => {
  let n = 0; for (let a = x.rng.range(0, step); a < TAU; a += step * x.rng.range(0.8, 1.25)) { const e = Math.abs(wrapAngle(a)); if (e < 0.24) continue; const [kind, v, k = 1] = list[n % list.length]!, d = wall(x, a), q = { x: x.room.x + exact.sin(a) * (d - 1), z: x.room.z + exact.cos(a) * (d - 1) }; if (x.c.interactables.some((i) => hypot(i.x - q.x, i.z - q.z) < 2) || !x.c.clear(q.x, q.z, 1.05)) continue; if (set(x, kind, a, 0.95, x.rng.range(-0.35, 0.35), { variant: v, scale: k * x.rng.range(0.92, 1.08), tall: true })) n++; }
};
/** Flach an die Wand: darf hinten hineinragen */
const hang = (x: RoomCtx, kind: PropKind, a: number, o: PropOpts & { m?: number } = {}) => at(x, a, o.m ?? 0.35).put(kind, 0, 0, 0, { inSolid: true, ...o });
/** Bodenstück ohne Körper */
const lay = (s: Stage, kind: PropKind, lx: number, lz: number, rot = 0, o: PropOpts = {}) => s.put(kind, lx, lz, rot, { collide: 0, onLane: true, tall: true, ...o });
/** Schlafende stehen gut sichtbar am Rand, jeder mit etwas kühlem Licht */
const sleepers = (x: RoomCtx, id: DoorId, spots: [a: number, m: number, variant: number][]) => DOORS[id].sleepers.forEach((_, i) => { const [a, m, variant] = spots[i]!, s = at(x, a, m), p = s.put('frozen_traveler', 0, 0, 0, { variant, scale: 1.08, tall: true }); if (p) x.c.light(p.x + exact.sin(a) * -0.8, p.z + exact.cos(a) * -0.8, '#a9d4f4', 9, 5.5, 1.4, 0.03); });
/** Laterne, die Karhaz' Leute hängen ließen: das einzige warme Licht */
const lamp = (x: RoomCtx, a: number, m = 1) => set(x, 'lantern', a, m, 0, { tall: true });
/** Punkte der Regel frei halten */
const hold = (x: RoomCtx, id: DoorId, kind: string, r: number) => { for (const q of spotsOf(id, kind, x.room)) x.c.keep(sdCircle(q.x, q.z, r), q, r + 1); };
const ring = (x: RoomCtx, r: number, w: number): Sdf => (a, b) => Math.abs(Math.sqrt((a - x.room.x) ** 2 + (b - x.room.z) ** 2) - r) - w;
const paint = (x: RoomCtx, sd: Sdf, ground: number, rough = 0) => x.c.paint(sd, x.room, x.room.r + 5, ground, rough);

export const DRESS: Record<DoorId, (x: RoomCtx) => void> = {
  /** Mahlgang und Getriebe hinten, das festgefrorene Wasserrad im Fenster, überall Mehl */
  mill(x) {
    hold(x, 'mill', 'levers', 1.7); const m = x.mid(); lay(m, 'millstone', 0, 0, 0, { variant: 2 });
    hang(x, 'gearwork', -1.72, { variant: 0, m: 0.5 }); set(x, 'millstone', -2.36, 2, 0, { variant: 0 }); hang(x, 'gearwork', -3.0, { variant: 1, m: 0.4 });
    const s = at(x, -2.36, 1.5); s.put('flour_sacks', 2.75, -0.2, -0.3, { variant: 0, scale: 1.1 }); s.put('flour_sacks', -2.7, 0.1, 0.3, { variant: 1 }); set(x, 'flour_sacks', 2.62, 1.2, 0, { variant: 0, scale: 1.15 }); set(x, 'millstone', 2.36, 1.3, 0, { variant: 1 });
    set(x, 'flour_sacks', -1.24, 1.2, 0.4, { variant: 2 }); set(x, 'barrel', 2.12, 1.1); lamp(x, -2.0, 1.1); lamp(x, -1.44, 1); lamp(x, 2.0, 1); sleepers(x, 'mill', [[-1.02, 1.5, 0], [-0.86, 2, 2]]);
    for (const [a, v] of [[0.35, 2], [0.75, 0], [1.15, 1]] as const) set(x, 'flour_sacks', a, 1.2, 0, { variant: v }); set(x, 'crate', 0.95, 0.9); set(x, 'barrel', -0.42, 1.1); set(x, 'flour_sacks', -0.55, 1.2, 0.5, { variant: 1 });
    fill(x, 0.17, [['flour_sacks', 0], ['barrel', 0], ['flour_sacks', 2], ['crate', 0], ['flour_sacks', 1, 1.1], ['firewood', 0, 0.85]]);
  },
  /** Kalter Kamin mit Bärenfell davor, Spannrahmen, Jagdgerät */
  lodge(x) {
    paint(x, sdCircle(x.room.x, x.room.z + 11, 3.2), G.dirt, 0.8); const h = at(x, -2.36, 1); h.put('hearth', 0, 0, 0, { inSolid: true, scale: 1.12 }); lay(h, 'fur_rug', 0, 3.3, 0, { variant: 0, scale: 1.25 }); h.put('firewood', 2.6, 0.1, -0.15, { scale: 0.9 }); h.put('stump', -2.5, 0.7, 0); h.put('barrel', -3.3, -0.1);
    hang(x, 'pelt_rack', -1.75, { variant: 0, m: 0.9 }); hang(x, 'pelt_rack', -1.44, { variant: 2, m: 0.9 }); hang(x, 'weapon_rack', -1.18, { variant: 0, m: 0.9 }); hang(x, 'pelt_rack', -2.98, { variant: 1, m: 0.9 }); hang(x, 'weapon_rack', 2.99, { variant: 1, m: 0.9 });
    const t = at(x, 2.66, 1.4); t.put('table', 0, 0, 0.15); t.put('stump', -1.4, 0.6, 0); t.put('crate', 1.6, -0.4, 0.3); hang(x, 'pelt_rack', 2.3, { variant: 2, m: 0.9 }); set(x, 'firewood', 2.02, 1.1); lamp(x, -2.08, 1.2); lamp(x, -1.3, 1); lamp(x, 2.46, 0.9);
    sleepers(x, 'lodge', [[-0.92, 1.6, 1]]); lay(at(x, -1.02, 2.7), 'fur_rug', 0, 0, 0.6, { variant: 1, scale: 0.85 }); lay(at(x, 2.5, 3.2), 'fur_rug', 0, 0, 0.4, { variant: 1 }); set(x, 'crate', -0.62, 1.1, 0.3); set(x, 'barrel', 0.42, 1); set(x, 'firewood', 0.8, 1.2, 0.1); set(x, 'crate', 1.2, 1, 0.2); set(x, 'barrel', 1.42, 1); set(x, 'stump', 0.62, 1);
    fill(x, 0.17, [['firewood', 0], ['barrel', 0], ['stump', 0], ['crate', 1], ['log', 0, 0.8], ['barrel', 2]]);
  },
  /** Regale bis unter die Decke, dazwischen Pulte; Bücherhaufen, die verheizt werden sollten */
  archive(x) {
    hold(x, 'archive', 'lamps', 1.4); paint(x, ring(x, 7.6, 0.9), G.stone, 0.1); paint(x, sdCircle(x.room.x, x.room.z, 2.6), G.stone, 0.1);
    for (const [a, v] of [[-2.52, 0], [-2.2, 1], [-1.72, 2], [-1.42, 0], [-3.0, 1], [2.98, 0], [2.5, 2], [2.2, 0]] as const) hang(x, 'archive_shelf', a, { variant: v, m: 0.62 });
    for (const [a, m, v] of [[-2.36, 2.7, 0], [-1.57, 2.7, 1], [3.14, 2.7, 0], [2.36, 2.8, 1]] as const) set(x, 'lectern', a, m, 0, { variant: v });
    const p = (a: number, m: number, v: number, l = 0) => at(x, a, m).put('book_pile', l, 0, a, { variant: v }); p(-1.98, 1.3, 1); p(-2.78, 1.3, 0); p(2.74, 1.3, 1); p(2.02, 1.1, 2); p(-1.2, 1.2, 0); p(0.5, 1.1, 1); p(0.85, 1.2, 0); p(1.2, 1.1, 2); p(-0.5, 1.2, 1); set(x, 'book_pile', 1.45, 1.1, 0, { variant: 0 }); set(x, 'table', 0.68, 1.3, 0.1);
    lamp(x, -1.86, 1.4); lamp(x, -2.9, 1.4); lamp(x, 2.34, 1.3); sleepers(x, 'archive', [[-0.96, 1.5, 1], [-0.78, 1.7, 0]]);
    fill(x, 0.17, [['book_pile', 0, 1.15], ['book_pile', 2, 1.1], ['book_pile', 1, 1.1], ['lectern', 0], ['crate', 0]]);
  },
  /** Glockenstuhl hinten, Seile, vier Strohmatten, die gestürzte kleine Glocke */
  belfry(x) {
    const m = x.mid(); paint(x, ring(x, 9.4, 0.8), G.tile); paint(x, sdCircle(x.room.x, x.room.z, 3), G.tile); for (const [i, q] of spotsOf('belfry', 'mats', x.room).entries()) lay(m, 'straw_mat', q.x - x.room.x, q.z - x.room.z, i * 0.7, { variant: i });
    const b = at(x, -2.36, 1.9); b.put('bell_frame', 0, 0, 0, { variant: 0, scale: 1.05 }); b.put('crate', 3, -0.4, 0.3); b.put('barrel', -2.9, -0.3); hang(x, 'bell_rope', -1.72, { variant: 0, m: 0.7 }); hang(x, 'bell_rope', -3.0, { variant: 0, m: 0.7 }); hang(x, 'bell_rope', 2.45, { variant: 1, m: 0.7 }); set(x, 'bell_frame', 2.72, 1.6, -0.3, { variant: 1 });
    set(x, 'firewood', -1.36, 1.3, 0, { scale: 0.9 }); set(x, 'table', 2.12, 1.1); lamp(x, -1.95, 1); lamp(x, -1.2, 1); lamp(x, 2.98, 1); sleepers(x, 'belfry', [[-1.02, 1.5, 1]]); set(x, 'barrel', -0.7, 1.1); set(x, 'crate', -0.5, 1, 0.3); set(x, 'rubble', 0.45, 1.1); set(x, 'crate', 0.8, 1, 0.2); set(x, 'rubble', 1.1, 1.1); set(x, 'barrel', 1.42, 1);
    fill(x, 0.17, [['crate', 0], ['firewood', 0, 0.9], ['barrel', 0], ['rubble', 1, 0.75], ['bell_rope', 1, 0.8], ['crate', 2]]);
  },
  /** Gekacheltes Becken, vier Podeste, aufgebrochener Ofen, geplatzte Rohre */
  bath(x) {
    x.c.paint(sdCircle(x.room.x, x.room.z, 10.3), x.room, 12, G.ice, 0, 0.5); paint(x, ring(x, 10.7, 0.5), G.stone); const m = x.mid(); hold(x, 'bath', 'plinths', 2.1); for (const [i, q] of spotsOf('bath', 'plinths', x.room).entries()) lay(m, 'plinth', q.x - x.room.x, q.z - x.room.z, i * 0.785, { variant: i });
    const o = at(x, -2.36, 1.3); o.put('bath_stove', 0, 0, 0, { variant: 0, scale: 1.15 }); o.put('bath_stove', 3, 0.2, -0.3, { variant: 1 }); hang(x, 'pipes', -1.92, { variant: 0, m: 0.5, scale: 1.1 }); hang(x, 'pipes', -2.84, { variant: 1, m: 0.5, scale: 1.1 }); hang(x, 'pipes', 2.98, { variant: 0, m: 0.5 }); hang(x, 'pipes', -1.46, { variant: 1, m: 0.5 });
    set(x, 'bath_tub', -1.22, 1.5, 0, { variant: 0, scale: 1.15 }); set(x, 'bath_tub', 2.66, 1.4, 0, { variant: 0, scale: 1.2 }); set(x, 'bath_tub', 2.42, 1.1, 0, { variant: 1 }); set(x, 'bath_tub', 2.16, 1.4, 0, { variant: 0 }); lamp(x, -1.68, 1); lamp(x, -2.12, 1); lamp(x, 2.82, 1); sleepers(x, 'bath', [[-1.0, 1.6, 2], [-0.84, 2, 0]]);
    set(x, 'bath_tub', -0.55, 1.4, 0, { variant: 0 }); set(x, 'bath_tub', 0.5, 1, 0, { variant: 1 }); set(x, 'bath_tub', 0.82, 1.4, 0, { variant: 0 }); set(x, 'bath_tub', 1.12, 1, 0, { variant: 1 }); set(x, 'bath_tub', 1.4, 1.4, 0, { variant: 0 });
    fill(x, 0.17, [['bath_tub', 1], ['barrel', 0], ['bath_stove', 1, 0.8], ['bath_tub', 0], ['urn', 0, 1.3]]);
  },
  /** Eis in der Mitte, ringsum Stege mit Pollern, zerschlagene Boote und Netze */
  boathouse(x) {
    paint(x, (a, b) => 11.7 - Math.sqrt((a - x.room.x) ** 2 + (b - x.room.z) ** 2), G.wood); hold(x, 'boathouse', 'posts', 1);
    set(x, 'boat_wreck', -2.36, 2.1, 1.45, { variant: 2, scale: 1.12 }); set(x, 'boat_wreck', -1.72, 2, 1.75, { variant: 0, scale: 1.05 }); hang(x, 'net_rack', -2.06, { variant: 0, m: 0.6 }); hang(x, 'net_rack', -2.78, { variant: 0, m: 0.6 }); set(x, 'boat_wreck', 3.08, 1.9, 1.4, { variant: 1, scale: 1.05 });
    hang(x, 'net_rack', 2.66, { variant: 0, m: 0.6 }); set(x, 'net_rack', 2.36, 1.5, 0, { variant: 1 }); set(x, 'net_rack', -1.26, 1.3, 0, { variant: 1 }); set(x, 'barrel', 2.12, 1); lamp(x, -2.56, 0.9); lamp(x, -1.5, 0.9); lamp(x, 2.5, 0.9); sleepers(x, 'boathouse', [[-1.02, 1.5, 0], [-0.84, 1.6, 2]]);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + 0.24; if (Math.abs(exact.sin(a / 2)) > 0.2) x.at(a, 11.9).put('mooring', 0, 0, 0, { variant: i, tall: true }); } set(x, 'boat_wreck', 0.82, 1.6, 1.5, { variant: 1, scale: 0.9, tall: true }); set(x, 'crate', 0.45, 1, 0.2); set(x, 'net_rack', 1.3, 1.3, 0, { variant: 1, tall: true }); set(x, 'barrel', -0.5, 1.1);
    fill(x, 0.17, [['net_rack', 1], ['barrel', 0], ['crate', 0], ['barrel', 2], ['mooring', 1]]);
  },
  /** Fallhammer und kalte Esse hinten, Schlagfelder mit Schienen, Kettenglieder größer als ein Mensch */
  chainforge(x) {
    paint(x, ring(x, 12.6, 1.5), G.ash, 0.8); const m = x.mid(); hold(x, 'chainforge', 'hammers', 2.3); for (const [i, q] of spotsOf('chainforge', 'hammers', x.room).entries()) lay(m, 'hammer_pad', q.x - x.room.x, q.z - x.room.z, exact.atan2(q.x - x.room.x, q.z - x.room.z), { variant: i });
    const h = at(x, -2.36, 1.7); h.put('drop_hammer', 0, 0, 0, { variant: 0, scale: 1.08 }); h.put('chain_link', 3.2, -0.2, -0.2, { variant: 0 }); h.put('chain_link', -3.2, -0.2, 0.2, { variant: 2 }); hang(x, 'cold_forge', -1.74, { variant: 0, m: 1.05, scale: 1.1 }); set(x, 'bellows', -1.44, 1.5, 0.3); hang(x, 'cold_forge', 3.1, { variant: 0, m: 1.05, scale: 1.1 }); set(x, 'drop_hammer', 2.8, 1.3, -0.3, { variant: 1, scale: 1.15 });
    set(x, 'chain_link', 2.5, 1.8, 0.1, { variant: 1 }); set(x, 'cold_forge', 2.16, 1.4, 0, { variant: 1 }); set(x, 'drop_hammer', -1.22, 1.3, 0.3, { variant: 1, scale: 1.1 }); lamp(x, -1.98, 1); lamp(x, -1.32, 1); lamp(x, 2.98, 2.6); sleepers(x, 'chainforge', [[-1.0, 1.6, 1], [-0.84, 1.9, 0]]);
    set(x, 'chain_link', 0.8, 1.7, 0, { variant: 1, tall: true }); set(x, 'crate', 0.42, 1.1, 0.2); set(x, 'cold_forge', 1.2, 1.4, 0, { variant: 1, tall: true }); set(x, 'chain_link', -0.5, 1.2, 0.2, { variant: 2, scale: 0.85, tall: true });
    fill(x, 0.17, [['chain_link', 2, 0.7], ['barrel', 0], ['drop_hammer', 1], ['crate', 0], ['cold_forge', 1, 0.75]]);
  },
  /** Zwei Meiler, Kohlehaufen und Holzstapel; an den Bälgen führt die Düse in die Wand */
  kiln(x) {
    hold(x, 'kiln', 'bellows', 1.6); paint(x, ring(x, 11.6, 1.4), G.dirt, 0.7); paint(x, sdCircle(x.room.x, x.room.z, 2.4), G.dirt, 0.4);
    set(x, 'charcoal_kiln', -2.36, 2.15, 0, { variant: 0, scale: 1.12 }); const s = at(x, -2.36, 1.1); s.put('firewood', 3.1, 0.2, -0.3); s.put('firewood', -3.1, 0.2, 0.3); set(x, 'charcoal_kiln', 2.5, 2, 0, { variant: 0, scale: 0.98 }); set(x, 'charcoal_kiln', -1.24, 1.3, 0, { variant: 1 }); set(x, 'charcoal_kiln', 2.86, 1.2, 0, { variant: 1, scale: 0.95 });
    set(x, 'firewood', 2.14, 1); set(x, 'barrel', -2.86, 1); lamp(x, -1.88, 1); lamp(x, -2.95, 1.3); lamp(x, 2.7, 1.2); sleepers(x, 'kiln', [[-0.98, 1.4, 1], [-0.78, 1.6, 2]]); for (const [a, k] of [[0.42, 'firewood'], [0.72, 'charcoal_kiln'], [1.06, 'firewood'], [1.32, 'crate'], [-0.45, 'log']] as [number, PropKind][]) set(x, k, a, k === 'charcoal_kiln' ? 1.4 : 1, 0, { variant: 1, tall: true, scale: k === 'charcoal_kiln' ? 0.9 : 1 });
    fill(x, 0.17, [['firewood', 0], ['charcoal_kiln', 1, 0.75], ['stump', 0], ['firewood', 1, 1.1], ['barrel', 0]]);
  },
};
