/**
 * Freie Expeditionen in der Zitadelle: der Vorrat, aus dem der Startwert die Orte zieht (free_kit). Die meisten stammen aus den Karten der Aufträge, die übrigen gibt es nur hier.
 * Zeichnen in Bildachsen (rechts, unten): heights_kit.
 */
import type { RoomType } from '../../../../contracts/sim';
import { FREE_1 } from './citadel_free';
import { FREE_2 } from './citadel_free2';
import { FREE_3 } from './citadel_free3';
import { FREE_4 } from './citadel_free4';
import { STORY } from './citadel_story';
import type { Piece, Pool } from './free_kit';
import { G, SOLID, box, deck, disc, join, minus, ngon, oval, pill, star, wedge, type Bit } from './heights_kit';
import type { RoomModule } from './types';

const TALL = { tall: true } as const, DARK = { light: false } as const, WET = { inSolid: true, tall: true } as const;
const ruin: Bit[] = [['pillar_broken', 0, 0, 0.2, 1.2], ['rubble', 1.8, 0.5], ['blocks', -1.9, 0.3, 0.4]];
const pack: Bit[] = [['crate', 0, 0, 0.1], ['barrel', 1.4, 0.2], ['sacks', -1.7, 0.4, 0.3]];

/** Orte, die es nur in freien Expeditionen gibt. Alles hier gibt es zweimal, nie zweimal gleich. */
const ALONE: Record<string, RoomModule> = {
  // Pupille aus Leere: Der Kampf kreist um den Abgrund
  eye: deck('Das Blinde Auge', { form: join(oval(16, 9.4), disc(11)), core: 4, ground: G.stone, floor(d) { d.on(G.corrupted, disc(6.6)); d.on(G.moss, minus(disc(7.4), disc(6.5))); for (const k of [-1, 1]) d.on(G.dirt, oval(3, 3)); d.gap(disc(3.8)); d.gap(disc(1.5), SOLID.ruin); }, dress(d) { d.put('eclipse_shard', 0, 0, 0, { ...WET, onLane: true, collide: 0.9, scale: 2 }); d.arc(['monolith', 'candles'], 7, 9.4, 1.9, 4.4, { ...TALL }); d.set(-12, 1, 0.8, ...ruin); d.set(12, 1.4, -0.8, ...ruin); } }),
  // Hier endete die letzte Fahrt derer, die vor uns kamen
  heralds: deck('Wo die Boten fielen', { form: minus(pill(15, 10, 0.2), wedge(9, 30, 1, 0.24)), ground: G.dirt, rough: 0.6, floor(d) { d.on(G.ash, disc(6, -2, -2), 1.6); d.gap(disc(2.2, 8.4, 4.4), SOLID.void, 0.5); }, dress(d) { d.put('giant_skull', -5.4, -6.2, 0.3, { ...TALL, scale: 1 }); d.put('banner_torn', -1, -7.2, 0.1, { scale: 1.3 }); d.put('banner_torn', 3.4, -6.4, -0.2, { scale: 1.2 }); d.set(7.6, -4.6, -0.5, ['gravestone', 0, 0], ['gravestone', 1.6, 0.4, -0.2], ['skull_pile', -1.7, 0.6]); d.put('weapon_rack', -9.6, -1.6, 0.9); d.put('bones', 3, 6); d.put('bones', -6, 5, 1); } }),
  // Eine Umlaufbahn im Boden, Steine als Gestirne, in der Mitte der Zeiger
  orbit: deck('Sternwarte ohne Himmel', { form: ngon(10, 13.4), core: 2.9, ground: G.stone, floor(d) { d.on(G.tile, minus(disc(9.4), disc(7.8))); d.on(G.moss, minus(disc(5.2), disc(3.8))); for (const a of [0.8, 2.4, 4.6]) d.on(G.corrupted, disc(1.7, Math.sign(a - 2) * 8.6, a * 2 - 5)); d.gap(disc(2.1, 9.6, 5), SOLID.void, 0.2); d.gap(disc(2.7)); d.gap(disc(1.7), SOLID.ruin); }, dress(d) { d.put('obelisk', 0, 0, 0, { ...WET, onLane: true, scale: 1.3 }); d.put('telescope', -5.8, -6, 0.5, { ...TALL, scale: 1.2 }); d.put('sundial', 6, -6, 0, { scale: 1.5 }); for (const [x, z, k] of [[-9.6, -1, 1.4], [9.6, -1.4, 1.1], [0.6, -8.8, 1.2]] as const) d.put('rune_stone', x, z, -x * 0.05, { scale: k }); d.put('glass_orbs', -8, 5); } }),
  // Hinten stehen die Säulen, vorn liegt ihr zerbrochenes Spiegelbild
  twins: deck('Saal der Spiegelbilder', { form: join(box(14, 7), box(9, 10, 0, 0, 0, 2)), ground: G.tile, floor(d) { d.on(G.moss, box(9, 2)); d.on(G.moss, box(9, 0.8)); d.on(G.stone, box(14, 1.5, 0, -5.6)); d.gap(box(3, 1.4, -7.4, 5.4), SOLID.void, 0.4); }, dress(d) { d.file('pillar', 5, -10.4, -5.6, 10.4, -5.6, 0, { ...TALL, scale: 1.6 }); d.file(['pillar_broken', 'rubble', 'pillar_broken'], 5, -10.4, 6.4, 10.4, 6.4); d.put('blind_mirror', -2.6, -7.4, 0.1, { ...TALL, scale: 1.5 }); d.put('blind_mirror', 2.6, -7.4, -0.1, { ...TALL, scale: 1.5 }); d.put('candles', 0, -7.2); } }),
  // Eine Hälfte wächst als Kristall, in der anderen hat jemand Laternen aufgestellt
  lights: deck('Garten der Zwei Lichter', { form: join(disc(9.6, -5, -1), disc(8.6, 6, 1.4)), ground: G.dirt, rough: 0.5, floor(d) { d.on(G.moss, disc(6.4, -6, -1), 1); d.on(G.corrupted, disc(5.6, 7, 1), 1); d.gap(pill(2.6, 1.7, 0.4, 7, 5.6), SOLID.void, 0.5); }, dress(d) { d.put('crystal_violet', 7, -5, 0.2, { ...TALL, scale: 2.6 }); d.put('crystal_violet', 10, -1.6, 1, { scale: 1.5, ...DARK }); d.put('apple_tree', -6.4, -6, 0, { ...TALL, scale: 1.1 }); for (const [x, z] of [[-10, -2.6], [-3, -6.6], [-10.4, 2]] as const) d.put('lantern', x, z); d.put('garden_bench', -8.4, 4.4, 2.4); d.put('flower_bed', -3.6, 6); d.put('statue_broken', 2.4, -6.4, -0.3, { scale: 1.7 }); } }),
  // Die Scholle hängt nur noch an Ketten; ihre Nachbarn sind die Anker
  moored: deck('Vertäuung der Letzten Scholle', { form: star(4, 16, 9.6, 0.785), ground: G.ash, rough: 0.5, floor(d) { d.on(G.stone, disc(7.4), 0.6); d.gap(disc(2.2, 0, 7), SOLID.void, 0.5); }, dress(d) { for (const [x, z] of [[-7.4, -6.6], [7.4, -6.6], [-7.6, 6.4], [7.6, 6.4]] as const) d.put('chain_pillar', x, z, x * 0.05, { ...TALL, scale: 1.7 }); d.put('chain_link', -3, -7.4, 0.5, { ...TALL, scale: 1.7, variant: 1 }); d.put('gearwork', 2.4, -7.6, -0.1, { ...TALL, scale: 1.2 }); d.put('anchor', 8.6, 0, -0.8, { scale: 1.6 }); d.set(-9, 0.6, 1, ...pack); } }),
  // Ein Altar für jede Hälfte, dazwischen klafft, was fehlt
  altar: deck('Der Zerbrochene Altar', { form: join(box(12.4, 9, 0, 0, 0, 3), disc(8, 0, -4)), core: 3, ground: G.stone, floor(d) { d.on(G.tile, disc(7)); d.on(G.corrupted, disc(4.6)); d.gap(disc(2.7)); d.gap(disc(1.4), SOLID.ruin); }, dress(d) { d.put('rift', 0, 0, 0, { ...WET, onLane: true, collide: 0.9, scale: 1.7 }); d.put('altar', -4.6, -6.6, 0.3, { ...TALL, scale: 1.5 }); d.put('altar', 4.6, -6.2, -0.5, { ...TALL, scale: 1.4 }); d.put('statue', -8.4, -5, 0.4, { ...TALL, scale: 1.7 }); d.put('statue_broken', 8.4, -4.6, -0.4, { scale: 1.7 }); d.put('candle_wall', 0, -9, 0, TALL); d.put('candles', -6.6, 5); d.put('candles', 6.6, 5, 0, DARK); } }),
  // Prozessionsweg zu zwei Sitzen, die niemand haben wollte
  thrones: deck('Halle der Leeren Throne', { form: join(box(9.6, 12, 0, 0, 0, 1), box(13.4, 6, 0, -1, 0, 1)), ground: G.tile, floor(d) { d.on(G.moss, box(2.6, 11)); d.on(G.moss, box(1, 11)); d.on(G.stone, box(7, 2.4, 0, -8)); for (const k of [-1, 1]) d.gap(box(1.9, 1.9, k * 10, 1)); }, dress(d) { d.put('statue_giant', -4.6, -9, 0.2, { ...TALL, scale: 0.95 }); d.put('statue_giant', 4.6, -9, -0.2, { ...TALL, scale: 0.95, variant: 1 }); d.put('altar', 0, -7, 0, { ...TALL, scale: 1.2 }); for (const k of [-1, 1]) { d.put('brazier', k * 3.4, -5.4, 0, k > 0 ? DARK : {}); d.put('pillar', k * 7.6, -4.4, 0, { ...TALL, scale: 1.5 }); d.put('pillar_broken', k * 7.6, 6, 0, { scale: 1.2 }); } } }),
  // Eine kleine Sonne, an Ketten gelegt; ihr Siegel hat sich in den Boden gebrannt
  sun: deck('Die Gefesselte Sonne', { form: ngon(8, 14, 0.39), core: 3, ground: G.stone, floor(d) { d.on(G.ash, disc(8.6), 0.4); d.on(G.moss, minus(disc(5.6), disc(4))); for (let i = 0; i < 8; i++) d.on(G.moss, wedge(6.4, i % 2 ? 8 : 9.6, i * 0.785, 0.12)); d.gap(disc(2.7)); d.gap(disc(1.4), SOLID.ruin); }, dress(d) { d.put('eclipse_shard', 0, 0, 0, { ...WET, onLane: true, collide: 0.9, scale: 1.9 }); d.light(0, 0, '#ffd58a', 22, 14, 1); d.arc('chain_pillar', 5, 10.6, 1.7, 4.6, { ...TALL, scale: 1.5 }); d.put('chain_link', -9, 4.4, 0.6, { scale: 1.3 }); d.put('chain_link', 9, 4.4, -0.6, { scale: 1.3 }); } }),
  moons: deck('Schrein der Zwillingsmonde', { form: join(disc(7, -3, 0), disc(6.4, 4, -1)), ground: G.stone, floor(d) { d.on(G.tile, disc(3.4, -4, 0)); d.on(G.moss, disc(2.8, 4.6, -1)); }, dress(d) { d.put('monolith', -4.4, -6, 0.2, { ...TALL, scale: 1.4 }); d.put('monolith', 4.8, -6.2, -0.2, { ...TALL, scale: 1.1, variant: 1 }); d.put('candles', 0.4, -5.6); d.put('rune_stone', 8.4, 0.4, -0.8); } }),
  pulpit: deck('Kanzel über dem Nichts', { form: join(disc(7.6), pill(10, 3.4, 0, 0, -2)), ground: G.tile, floor(d) { d.on(G.stone, minus(disc(6), disc(4.8))); }, dress(d) { d.put('arch', 0, -6.4, 0, { ...TALL, scale: 1.3 }); d.put('obelisk', -7.4, -3, 0.2, { ...TALL, scale: 1.2 }); d.put('obelisk', 7.4, -3, -0.2, { ...TALL, scale: 1.2 }); d.put('banner_torn', 3.4, -6, -0.2); d.put('candles', -5.6, 4.4); } }),
  guests: deck('Hof der Vergessenen Gäste', { form: box(9, 7.4, 0, 0, 0, 2.4), ground: G.moss, rough: 0.3, floor(d) { d.on(G.stone, disc(4.6), 0.4); d.gap(box(1.9, 1.8, 6, 4)); }, dress(d) { for (const [x, z, t, v] of [[-6, -4.6, 0.5, 0], [-2.4, -6.2, 0.1, 1], [2, -6.2, -0.1, 2], [6, -4.4, -0.5, 0]] as const) d.put('statue', x, z, t, { ...TALL, scale: 1.45, variant: v }); d.put('garden_bench', -7, 0.6, 1.4); d.put('urn', 4.4, -5.6); } }),
  stall: deck('Stand am Abgrund', { form: join(box(8.6, 6.6, 0, 0, 0, 1), box(4, 3, 7, 3)), ground: G.wood, floor(d) { d.on(G.stone, pill(8, 1.8, 0.75)); }, dress(d) { d.put('sail_tent', -4, -5.2, 0.2, { ...TALL, scale: 1.2 }); d.set(2, -5.4, -0.1, ...pack); d.put('cart', 6, -4.2, -0.5, { ...TALL }); d.put('lantern', -0.6, -5.6); d.put('lantern', 8.6, 3.6, 0, DARK); } }),
  hours: deck('Uhrwerk der Angehaltenen Stunde', { form: ngon(12, 9.4), ground: G.stone, floor(d) { d.on(G.tile, minus(disc(7.4), disc(6))); d.on(G.moss, box(0.8, 3, 0, -2.4)); d.on(G.moss, box(2, 0.8, 1.6, 0)); }, dress(d) { d.put('gearwork', -4.4, -6, 0.3, { ...TALL, scale: 1.4 }); d.put('gearwork', 4.4, -6, -0.3, { ...TALL, scale: 1.1, variant: 1 }); d.put('bell_frame', 0, -7.4, 0, { ...TALL, scale: 1 }); d.put('chain_link', 7, 1.4, -0.7); } }),
  hush: deck('Die Stille Kammer', { form: join(disc(6.4), box(3, 3, 0, -5)), ground: G.tile, floor(d) { d.on(G.corrupted, disc(3), 0.4); }, dress(d) { d.put('statue', -4, -4.4, 0.4, { ...TALL, scale: 1.4 }); d.put('statue', 4, -4.4, -0.4, { ...TALL, scale: 1.3, variant: 1 }); d.put('crystal_violet', 5.4, 0.6, 0, { scale: 1.3 }); d.put('candles', -5.4, 1); } }),
  niche: deck('Versteck hinter der Mauer', { form: box(6.6, 5.6, 0, 0, 0, 1.4), ground: G.wood, floor(d) { d.on(G.moss, box(3.4, 2.4)); }, dress(d) { d.put('archive_shelf', -3.4, -4.6, 0.1, TALL); d.put('bookshelf', 3.4, -4.6, -0.1, { ...TALL, scale: 1.1 }); d.put('bunk', -5, 1, 1.4, { scale: 0.9 }); d.put('candles', 4.8, -1); } }),
};

const ALL = { ...STORY, ...FREE_1, ...FREE_2, ...FREE_3, ...FREE_4 };
/** Zieht den Ort `Karte.Zeichen` aus den Karten der Aufträge; Bauart ist die Karte */
const p = (list: string): Piece[] => list.split(' ').map((s) => { const [id, k] = s.split('.') as [string, string?], m = k ? ALL[`q_cit_${id}`]?.rooms[k] : ALONE[id]; if (!m) throw new Error(`Ort fehlt: ${s}`); return { m, kin: id }; });
const sides: Partial<Record<RoomType, Piece[]>> = {
  treasure: p('bread.L blankets.L blankets.M bread.B novices.L puppets.R'), shrine: p('moons dark.S altars.F dark.F'), event: p('pulpit guests heralds.S gate.B mirrors.B poison.S knight.S telescope.C'),
  merchant: p('stall bread.S band.S'), puzzle: p('hours clocks.B mirrors.D'),
};
export const CITADEL_POOL: Pool = {
  start: p('beacon.S altars.S seeds.S diary.S gate.S lanterns.S heart.S anchors.S'),
  fight: p('eye heralds orbit twins lights moored seeds.A seeds.B seeds.D seeds.E iron.A iron.C clocks.A clocks.D heralds.A heralds.B band.A band.C band.E beacon.A beacon.B dark.A crystals.A crystals.C poison.A poison.B altars.A altars.B knight.A knight.B heralds.D tower.B anchors.D lanterns.A lanterns.C blankets.A blankets.C bread.A telescope.B novices.A novices.B mirrors.A puppets.C diary.A diary.B anchors.A heart.A'),
  key: p('altar thrones sun clocks.C poison.D altars.D diary.D crystals.D tower.F telescope.D'), camp: p('anchors.L heart.C seeds.C altars.E lanterns.B'), secret: p('hush niche'), sides,
};
