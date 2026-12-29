/**
 * Die Kette hinauf, Werkstätten und Wege der Geschichte: Fuß der Kette, Fraukes Schmiedegänge, Gerüste des Vorarbeiters, Poststelle und der Nagel.
 * Grundrisse: gen/sections/skychain. Zeichnen in Bildachsen (rechts, unten): heights_kit.
 */
import { exact } from '../../../../core/exact';
import { G, SOLID, bare, box, deck, disc, join, minus, ngon, pill, star, wedge, type Bit } from './heights_kit';
import type { ChainLook } from './skychain_kit';
import { bowl, hero, line, room, sdCircle, tone } from './skychain_kit';

const DARK = { light: false } as const, TALL = { tall: true } as const;
const dust: ChainLook['crumbs'] = [[['rubble', 'rubble', 'rock'], 0.14, [0.3, 0.5], [G.stone, G.dirt]]];
/** Geländer, dazwischen selten eine Laterne */
const rails = (every: number): ChainLook['wayside'] => (s, _l, i, side, half) => { if (i % every === 0) s.put('bridge_rail', side * (half + 0.1), 0, Math.PI / 2, { inSolid: true }); else if (i % 4 === 1 && side > 0) s.put('lantern', half - 0.4, 0, 0, DARK); };
const oldYard: Bit[] = [['rubble', 0, 0, 0, 1.1], ['pillar_broken', 2.2, -0.6, 0.3], ['rubble', 4, 0.6, 1, 0.8]];
const bench: Bit[] = [['table', 0, 0], ['weapon_rack', -2.4, -0.3, 0.3], ['crate', 2, 0, 0.3], ['barrel', 2.8, 1]];
const coal: Bit[] = [['coal_heap', 0, 0], ['barrel', 2.6, 0.5], ['crate', -2.6, 0.4, 0.4]];
const post: Bit[] = [['sacks', 0, 0], ['sacks', 1.9, -0.4, 1], ['crate', -1.8, 0.2, 0.3]];
const spare: Bit[] = [['chain_link', 0, 0, 0.3], ['chain_link', 2.6, 0.4, 1.2, 0.75], ['crate', -2.2, 0.3, 0.6]];

export const WORKS: Record<string, ChainLook> = {
  // ------------------------------------------------------------ Wer flickt da oben? Erst bricht die Mauer der Zitadelle ab, dann der Boden, zuletzt geht man auf blankem Eisen
  chain_tracks: {
    base: SOLID.void, floor: G.stone, way: { half: 3, ground: G.stone, rough: 0.3, trail: G.path }, shape: { _: bare },
    land(c, _p, at) { for (const [x, z, r] of [[26, 148, 21], [60, 136, 19], [104, 148, 16]] as const) { const p = at(x, z); c.tint(sdCircle(p.x, p.z, r), p, r + 4, SOLID.cliff, 3); } },
    rooms: {
      S: deck('Hinter der Zitadelle', {
        form: ngon(7, 11, 0.4), rough: 1,
        floor(d) { d.on(G.dirt, wedge(3, 9, -1.4, 0.9), 1.4); d.on(G.tile, pill(7, 2.4, 0.3, 4, -0.6), 0.6); },
        dress(d) { d.arc(['wall_ruin', 'pillar', 'wall_ruin', 'arch_broken', 'wall_ruin'], 5, 9.4, -3, -1.6); d.set(-6, 4, 0.3, ['cart', 0, 0], ['crate', 2.2, 0.8, 0.4]); d.put('torch', 2, -8.2); d.put('statue_broken', 5.4, 6.4, 2); },
      }),
      // Ein Riss läuft quer durch den Hof; links kommt man gut herum, rechts führt nur ein schmaler Rest weiter
      A: deck('Das abgerissene Ende', {
        form: join(ngon(6, 14, 0.2), disc(8, 4, 5)), rough: 0.8, mark: [3.4, -7],
        floor(d) { d.on(G.dirt, disc(6.4, -5, -2), 1.6); d.on(G.tile, disc(4, 4, -6), 0.5); d.gap(pill(7.4, 1.8, -0.35, 6.4, 1.2), SOLID.void, 0.5); },
        dress(d) { d.put('chain_pillar', -2.6, -9.6, 0.2, { ...TALL, scale: 1.7 }); d.put('chain_link', 7.6, -7.4, 0.4, { scale: 1.3 }); d.set(-9.4, 1.4, 1.2, ...oldYard); d.put('wall_ruin', -8.8, -6, 0.9); d.put('crane', 10.6, -2.6, -0.9, { ...TALL, scale: 0.85 }); d.put('barrel', -1.4, 9.4); d.put('rubble', -5, 8.6, 1); },
      }),
      B: deck('Der Hof der Ankerwinden', {
        form: box(12.4, 10, 0, 0, 0, 3), ground: G.stone, rough: 0.6,
        floor(d) { d.on(G.wood, box(5, 3.2, -1.6, -5.4)); d.gap(disc(2.2, -7.4, 1)); d.gap(disc(2.2, 7.6, 1.6)); },
        dress(d) { d.put('gearwork', -7.4, -4.4, 0.2, { ...TALL, scale: 1.3 }); d.put('gearwork', 1.6, -7.8, -0.1, { ...TALL, scale: 1.15, variant: 1 }); d.put('chain_pillar', -10.6, 1.6, 0.6, { scale: 1.2 }); d.put('chain_pillar', 10.6, 4.4, -0.6, { scale: 1.2 }); d.set(-3.4, 8, 3, ['crate', 0, 0], ['barrel', 1.3, 0.2], ['rubble', -1.6, 0.4]); d.put('lantern', 5, -6.6); },
      }),
      // Gerüst im Halbmond: In der Mitte hängt das frisch geflickte Glied über der Tiefe
      C: deck('Die geflickte Stelle', {
        form: ngon(10, 13.4), ground: G.wood, core: 3.2, mark: [-3.4, -7.4],
        floor(d) { d.on(G.path, minus(disc(14), disc(11))); d.gap(join(disc(3.4, 1.4, 1), disc(3.2, 5.6, 0.4))); },
        dress(d) { d.put('crane', 9, -6.4, -0.7, { ...TALL, scale: 1.05 }); d.put('sun_link', -8.6, -5.2, 0.7, { scale: 0.85 }); d.put('anvil', -6, -9.4, 0.3); d.put('barrel', -4.2, -10.2); d.set(-9.6, 4.6, 1.8, ...bench); d.put('drop_hammer', 1.6, -11, 0, { ...TALL }); d.put('lantern', 5.6, 9.2, 0, DARK); },
      }),
      D: deck('Der erste Schritt über die Tiefe', {
        form: pill(12.6, 9.2, 1.45), ground: G.path, core: 2.8, rings: 4,
        floor(d) { d.on(G.stone, minus(pill(8.6, 5.4, 1.45), pill(6, 2.8, 1.45)), 0.2); d.gap(pill(5.2, 2.6, 1.45)); },
        dress(d) { d.put('chain_pillar', -7.4, -4.8, 0.5, { scale: 1.2 }); d.set(6.2, 5.2, -1.2, ['crate', 0, 0], ['barrel', 1.2, 0.3]); d.put('lantern', 6.8, -5.4); d.put('banner_torn', -7.6, 3.6, 1.2); },
      }),
      // Das offene Ende: Zwei glühende Arme ragen ins Nichts, dazwischen klafft die Lücke, die nachts zuwächst
      E: deck('Wo die Kette weiterwächst', {
        form: join(pill(13, 5, 1.05, -8, -4), pill(13, 5, -1.05, 8, -4), pill(10, 6.6, 0, 0, 7), disc(7, 0, 4)), ground: G.path, rings: 4, mark: [0, 1.6],
        floor(d) { d.on(G.ember, disc(3.6, -4.6, -10.2), 0.6); d.on(G.ember, disc(3.6, 4.6, -10.2), 0.6); d.on(G.stone, disc(5, 0, 6), 0.3); d.gap(wedge(3.2, 15, Math.PI, 0.32, 0, 1)); },
        dress(d) { d.put('sun_link', -6.4, -10.8, 0.5, { scale: 0.9 }); d.put('sun_link', 6.6, -10.6, -0.5, { scale: 0.9 }); d.put('anvil', -9, -5.6, 0.8, { scale: 1.2 }); d.put('barrel', -10.4, -3.8); d.put('bath_tub', 10, -4.4, -0.8); d.put('chain_pillar', -12, 0.6, 0.8, { scale: 1.3 }); d.put('chain_pillar', 12, 0.6, -0.8, { scale: 1.3 }); d.set(-8.6, 8.4, 2.3, ...spare); d.put('lantern', 8, 8.4, 0, DARK); },
      }),
    },
    wayside: rails(2), rims: [[SOLID.cliff, ['rock', 'rubble'], 0.18]], crumbs: dust,
  },
  // ------------------------------------------------------------ Das Siegel der Schmiedin: gemauerte Schmieden, jede um ihr eigenes Loch gebaut
  chain_frauke: {
    base: SOLID.void, floor: G.stone, way: { half: 3, ground: G.tile, rough: 0, trail: G.stone }, shape: { _: bare },
    rooms: {
      S: deck('Das Kohlentor', {
        form: box(10.6, 8.4, 0, 0, 0, 3),
        floor(d) { d.on(G.ash, disc(5, -5, -2), 1.2); d.on(G.tile, disc(3)); d.gap(box(1.8, 1.8, 6.6, -3.4)); },
        dress(d) { d.put('chimney', 1, -6.6, 0, { ...TALL, scale: 0.95 }); d.set(-6.4, -4.4, 0.6, ...coal); d.put('crane', 8.6, 0.6, -1.1, { ...TALL, scale: 0.8 }); d.put('ore_cart', -7.6, 3.4, 1.2); d.put('brazier', 3.8, -5.6); },
      }),
      // Drei Kühlbecken nebeneinander, dazwischen Stege
      A: deck('Die Kühlbecken', {
        form: box(14, 11, 0, 0, 0, 2), mark: [0, -6.4],
        floor(d) { d.on(G.tile, minus(box(11.6, 4.6, 0, 1.4), box(9.8, 3, 0, 1.4))); for (const x of [-6.6, 6.6]) d.gap(box(2.6, 2.6, x, 1.4), SOLID.water); d.on(G.shallow, box(1.8, 2.2, 0, -9)); d.light(0, -7, '#7fa8ff', 10, 9); },
        dress(d) { d.put('chimney', -8.6, -8.4, 0.2, { ...TALL, scale: 1.1 }); d.set(8.6, -7.8, -0.3, ...bench); d.put('bath_tub', -4.2, -8.2, 0.2); d.put('barrel', 4.4, -8.6); d.file(['barrel', null, 'crate'], 3, -11.6, -3, -11.6, 5); d.put('pillar_broken', 12, 5, 0.4); d.put('chain_link', 11.4, -1.6, -1, { scale: 1.1 }); },
      }),
      B: deck('Der Hammergang', {
        form: box(12.6, 7.6, 0, 0, 0, 1), rings: 3,
        floor(d) { d.on(G.tile, box(12, 2.4)); d.gap(box(4.6, 1.6, 3.4, 4.8)); d.gap(box(3.6, 1.4, 4.6, -4.8)); },
        dress(d) { d.put('trip_hammer', -3.4, -5.6, 0.1, { ...TALL, scale: 0.9 }); d.put('drop_hammer', 10.4, -4.8, -0.4, { ...TALL }); d.put('coal_heap', -8.6, -4.6, 0.3, { scale: 0.8 }); d.put('brazier', -0.4, -6.2); d.put('crate', -8, 5.2, 0.4); d.put('barrel', -6.6, 5.8); },
      }),
      // Der Schleifstein steht in der Mitte, der Kampf läuft um ihn herum
      C: deck('Die Schleifhalle', {
        form: ngon(8, 14, 0.39), core: 3, mark: [-7.4, -4],
        floor(d) { d.on(G.path, minus(disc(8.4), disc(5.6))); d.on(G.dirt, disc(5.2), 0.6); d.gap(wedge(9.4, 11.6, 0.2, 0.4)); d.gap(wedge(9.4, 11.6, 1.4, 0.36)); },
        dress(d) { d.put('millstone', 0, 0, 0.4, { ...TALL, onLane: true, scale: 1.5 }); d.set(0.6, -11.2, 0, ...bench); d.put('weapon_rack', -10.8, 1.8, 1.4); d.put('weapon_rack', -9.6, 5, 1.8); d.put('gearwork', 10.8, -5.6, -1, { ...TALL, scale: 1.2 }); d.put('brazier', 8.4, -8.6); },
      }),
      // Zwischen den Bälgen läuft ein Feuergraben
      D: deck('Die Blasebälge', {
        form: join(box(11.6, 6.4), box(6, 10)), rings: 3,
        floor(d) { d.on(G.ash, box(8, 3, 0, -2), 0.8); d.gap(box(5.4, 1.1, 0, -5), SOLID.lava); d.on(G.ember, minus(box(6.8, 2.3, 0, -5), box(5, 1.2, 0, -5))); },
        dress(d) { d.put('bellows', -8.6, -4.4, 0.6, { scale: 1.5 }); d.put('bellows', 8.4, -4.4, -0.6, { scale: 1.5 }); d.put('chimney', 0, -8.4, 0, { ...TALL, scale: 0.95 }); d.put('coal_heap', -8.4, 3.6, 1.2, { scale: 0.8 }); d.put('barrel', 8.8, 2.6); },
      }),
      // Fraukes Insel: rundherum ein Graben mit drei Brücken
      E: deck('Fraukes Amboss', {
        form: disc(16.4), rings: 4, mark: [0, -4.4],
        floor(d) { d.on(G.tile, minus(disc(16.4), disc(14))); d.on(G.tile, disc(7.8)); d.on(G.ember, minus(disc(7.8), disc(6.8))); d.on(G.path, disc(4.2)); for (const [m, h] of [[-1.4, 0.45], [0.5, 0.5], [1.75, 0.45], [2.9, 0.36]] as const) d.gap(wedge(9.4, 11.6, m, h), m > 2 || m < -1 ? SOLID.void : SOLID.lava); },
        dress(d) { d.put('cold_forge', 2.6, -13.4, 0, { ...TALL, scale: 1.5 }); d.put('bellows', 6.2, -12.4, -0.4, { scale: 1.2 }); d.put('anvil', -2.6, -5.4, 0.3, { scale: 1.5 }); d.set(-12.8, -4.4, 1.1, ...bench); d.set(12.6, -5.6, -1.1, ...spare); for (const a of [-0.35, 1.15]) d.put('brazier', 13.6 * (a < 0 ? -0.34 : 0.91), 13.6 * (a < 0 ? 0.94 : 0.41), a); d.put('chain_pillar', -3.4, -14, 0.2, { scale: 1.4 }); },
      }),
      X: deck('Der Balkon nach Osten', {
        form: join(wedge(0, 13.4, 0.7, 1.75), box(6, 5, 0, -5)), ground: G.tile,
        floor(d) { d.on(G.stone, minus(disc(9.6), disc(7.2))); d.on(G.wood, disc(4)); },
        dress(d) { for (const a of [0.1, 0.55, 1, 1.45, 1.9]) d.put('bridge_rail', 12.6 * exact.sin(a), 12.6 * exact.cos(a), a, { inSolid: true }); d.set(-7.4, 5, 2.2, ['garden_bench', 0, 0], ['lantern', 1.8, 0]); d.put('banner', 10.4, -4.4, -1); d.put('telescope', 9.6, 5, -2.2, { ...TALL, scale: 0.7 }); d.put('chain_pillar', -9.4, -3, 0.8, { scale: 1.3 }); },
      }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('pillar', side * (half - 0.2), 0, 0, { scale: 0.85 }); else if (i % 3 === 1 && side < 0) s.put('brazier', -(half - 0.5), 0, 0, i % 6 === 1 ? {} : DARK); },
    rims: [], crumbs: [[['rubble'], 0.12, [0.3, 0.5], [G.ash]]],
  },
  // ------------------------------------------------------------ Der Vorarbeiter: hölzerne Gerüste, in denen überall ein Brett fehlt
  chain_foreman: {
    base: SOLID.void, floor: G.wood, way: { half: 2.8, ground: G.wood, rough: 0 }, shape: { _: bare },
    rooms: {
      S: deck('Die Stechuhr', { form: box(9.6, 8), ground: G.wood, floor(d) { d.on(G.stone, box(2.6, 2.6)); d.gap(box(1.5, 2.6, 6.2, 3)); }, dress(d) { d.put('bell_frame', 1.4, -6, 0, { ...TALL, scale: 0.85 }); d.set(5.4, -5.6, -0.3, ['lectern', 0, 0], ['banner', 1.8, -0.6]); d.file(['crate', 'barrel', 'crate'], 3, -7.8, -4, -7.8, 1); d.put('lantern', -6.4, 5.8, 0, DARK); } }),
      A: deck('Das untere Gerüst', {
        form: join(box(13.4, 6.2, 0, -2), box(7, 11)), ground: G.wood, mark: [4, -5],
        floor(d) { d.on(G.path, box(13, 1, 0, -2)); d.gap(box(3, 2.8, 8.4, 0.2)); d.gap(box(2, 2.4, -8.8, -3.6)); },
        dress(d) { d.put('crane', 8.6, -6, -0.2, { ...TALL, scale: 1 }); d.set(-3.6, -9, 0, ...bench); d.set(-10.8, 2.4, 1.5, ['crate', 0, 0], ['crate', 1.2, 0.2, 0.4, 0.8], ['barrel', 2.4, 0.3]); d.put('banner', 1.4, -10); d.put('lantern', 5.8, 8.6, 0, DARK); },
      }),
      B: deck('Zwischen den Schichten', {
        form: pill(12.6, 9.4, 0.9), ground: G.path, rings: 4,
        floor(d) { d.on(G.wood, pill(9, 2.6, 0.9), 0.2); d.gap(disc(2.7, -1.6, -5)); d.gap(disc(2.7, 5.4, 4)); },
        dress(d) { d.put('chain_pillar', 0.8, -9.2, 0.2, { ...TALL, scale: 1.4 }); d.set(-7.6, 4, 2, ['crate', 0, 0], ['barrel', 1.2, 0.4]); d.put('chain_link', 9, -1.4, -1, { scale: 0.9 }); d.put('lantern', -6.8, -5); },
      }),
      K: deck('Das Strafzimmer', { form: box(8.4, 7.4), ground: G.wood, floor(d) { d.gap(box(1.6, 1.6, -3.4, 3)); }, dress(d) { for (const x of [-5.4, -1.8]) d.put('cage', x, -5, 0.1, { ...TALL, scale: 1.05 }); d.put('skull_pile', 1.4, -5.4); d.put('bunk', -6.6, 0, 1.5); d.put('table', 3.4, 4.8, 3); } }),
      // Appellplatz: Alle standen im Karree und hörten denselben Zettel
      C: deck('Der Versammlungsplatz', {
        form: box(13, 11.4, 0, 0, 0, 2), ground: G.stone, mark: [0, -4.6],
        floor(d) { d.on(G.wood, box(5.4, 2.6, 0, -8)); d.on(G.path, minus(box(9, 5.6, 0, 1.4), box(7.4, 4, 0, 1.4))); d.gap(box(1.4, 4, 11, -5.4)); d.gap(box(1.4, 4, -11, -5)); },
        dress(d) { d.put('statue', 0, -9.8, 0, { ...TALL, scale: 1.6 }); d.put('lectern', 2.6, -8.4, -0.2); for (const x of [-4.2, 4.8]) d.put('banner', x, -9.6); d.put('weapon_rack', -7.4, -8.6, 0.3); d.file(['crate', null, 'garden_bench', null, 'barrel'], 5, -9.4, 5.4, -9.4, -1); d.put('barrel', 9.6, 6); d.put('bones', -4, 4); },
      }),
      D: deck('Der Aufgang der Aufseher', { form: box(10.6, 9, 0, 0, 0, 1.6), ground: G.wood, floor(d) { d.on(G.stone, disc(4.6), 0.4); d.gap(box(1.5, 3.4, 7.4, 4)); }, dress(d) { d.set(-1.4, -7.2, 0, ['weapon_rack', 0, 0], ['banner', 1.9, -0.2], ['banner', -1.9, -0.2]); d.put('table', -8.2, 2.2, 1.5); d.put('candles', -8, 3.8); d.put('lantern', 4, 7.4, 0, DARK); } }),
      // Sein Podest steht auf einer Insel, ringsum fehlen die Bretter
      E: deck('Das Podest des Vorarbeiters', {
        form: box(15, 13.4, 0, 0, 0, 5), ground: G.wood, mark: [0, -3],
        floor(d) { d.on(G.stone, box(7.6, 5.6)); d.on(G.tile, box(4.6, 3.2)); d.gap(box(5, 1.2, 1, -8.6)); d.gap(box(1.3, 4.4, 10.6, 0)); d.gap(box(5, 1.2, 1.4, 8.6)); },
        dress(d) { d.put('bell_tower', 1.6, -11.6, 0, { ...TALL, scale: 0.75 }); d.put('lectern', -4.8, -4.8, 0.4); for (const [x, z] of [[-6.8, -4.6], [6.8, -4.6], [6.8, 4.8]] as const) d.put('banner', x, z); d.put('weapon_rack', -11.6, -5.4, 0.9); d.put('crate', 12.8, -5.6, 0.3); d.put('barrel', 12.6, -4.2); d.put('brazier', -6.6, 5.4); d.set(-9.4, 8.4, 2.4, ['crate', 0, 0], ['sacks', 1.6, 0]); },
      }),
    },
    wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put('bridge_rail', side * (half + 0.1), 0, Math.PI / 2, { inSolid: true }); else if (i % 4 === 3 && side < 0) s.put('banner', -(half - 0.4), 0); },
    rims: [], crumbs: [[['rubble'], 0.1, [0.25, 0.4], [G.wood]]],
  },
  // ------------------------------------------------------------ Hundert Jahre Post: Der Karren fährt mitten durch die Säle, links und rechts die Fächer
  chain_letters: {
    base: SOLID.void, floor: G.path, way: { half: 3.2, ground: G.path, rough: 0.1, trail: G.wood }, shape: { _: bare },
    rooms: {
      S: deck('Der Briefkasten am Weg', { form: pill(11.4, 9, 0.1), ground: G.path, floor(d) { d.on(G.wood, disc(5)); d.gap(pill(3.4, 1.5, 0, -3, -5.6)); }, dress(d) { d.put('chain_pillar', 4.6, -7, -0.2, { ...TALL, scale: 1.4 }); d.set(-8, 0.4, 1.4, ...post); d.put('lectern', 2, -6.4, -0.1); d.put('lantern', -4, 6.8, 0, DARK); } }),
      // Eine Theke teilt den Saal: vorn stand man an, dahinter wurde sortiert
      A: deck('Die Annahme', {
        form: box(14, 11, 0, 0, 0, 1.6), ground: G.wood, mark: [-6.4, -6],
        floor(d) { d.on(G.tile, box(14, 2.4, 0, -0.4)); d.gap(box(2.8, 1.8, 9, 6)); },
        dress(d) { d.file(['table', 'crate', 'table'], 3, -2.6, -4, 2.8, -4.4); for (const x of [-4.6, -1, 2.6, 6.2]) d.put('archive_shelf', x, -9.8, 0, { ...TALL }); d.set(-10.8, -8, 0.6, ...post); d.put('candles', 0.4, -5); d.set(-9.6, 6.4, 2.4, ['sacks', 0, 0], ['sacks', 1.8, 0.2, 1], ['barrel', -1.6, 0.4]); d.put('chain_link', 11, 2.8, -1.2, { scale: 0.8 }); },
      }),
      B: deck('Der Steg der Boten', { form: pill(13.4, 9.4, 0.4), ground: G.path, rings: 4, floor(d) { d.on(G.stone, pill(9.6, 2.8, 0.1), 0.2); d.gap(pill(4.6, 1.8, 0.2, -1, -4.8)); d.gap(pill(3.4, 1.6, 0.2, 0.4, 5.4)); }, dress(d) { d.put('banner', -8.6, -3.4, 0.8); d.put('chain_pillar', 7.6, -6.6, -0.5, { scale: 1.25 }); d.set(-3.8, 8, 3, ['crate', 0, 0], ['lantern', 1.4, 0]); } }),
      // Regale in Reihen, der Weg geht mitten hindurch
      C: deck('Der Saal der Fächer', {
        form: box(14, 11.6), ground: G.wood, mark: [5.4, -4.4],
        floor(d) { d.on(G.tile, pill(13, 2.6, -0.95, -2, 2)); d.on(G.stone, box(3.4, 2.6, 5.4, -4.4)); },
        dress(d) { for (const z of [-9.8, -6.4]) d.file('archive_shelf', 3, -2.6, z, 2.4, z); for (const x of [7, 9.6, 12]) d.put('archive_shelf', x, -9.8, 0, TALL); d.file('bookshelf', 3, 5.2, 3.2, 10, 3.2, 0); d.file('bookshelf', 3, 5.2, 7, 10, 7, 0); d.put('book_pile', 3.2, -1.6); d.put('candles', 8.6, -2.4); d.set(-11, 3.4, 1.5, ...post); d.put('book_pile', -5, 7.6, 1); },
      }),
      D: deck('Die rostige Kehre', { form: join(pill(12.4, 8.8, 0.9), disc(6, -6, 3)), ground: G.path, rings: 4, rough: 0.7, floor(d) { d.on(G.dirt, disc(6.6, 2, 2), 2); d.gap(disc(2.4, 4.6, 5), SOLID.void, 0.6); d.gap(disc(1.8, 7.4, -1.4), SOLID.void, 0.6); d.gap(disc(1.6, -3, -5.6), SOLID.void, 0.5); }, dress(d) { d.put('chain_link', 8, -5.4, -0.5); d.put('rubble', -9, 5.6, 1); d.put('barrel', -7.4, -2.4); d.put('lantern', 1.6, 9.2, 0, DARK); } }),
      E: deck('Die Kammer der nicht zugestellten Briefe', {
        form: ngon(8, 13, 0.39), ground: G.wood, mark: [-2.6, -5.4],
        floor(d) { d.on(G.tile, disc(3.4)); d.gap(box(1.6, 2.6, -8.4, 0.6)); },
        dress(d) { d.put('candle_wall', -3, -9.4, 0, { ...TALL }); for (const [x, z] of [[-6.4, -7.4], [0.8, -9.6], [-0.6, -8], [-7.8, -5.4]] as const) d.put('sacks', x, z, x); d.file('archive_shelf', 2, 3.6, -9.6, 6, -8.8, -0.3); d.set(-3.6, 8.6, 3, ...post); d.put('book_pile', -6, 5.4, 0.6); },
      }),
      // Zwei Ladeluken; an der hinteren hängt der Kran
      X: deck('Die Verladerampe', {
        form: box(14.6, 11.4, 0, 0, 0, 4), ground: G.wood, rings: 4,
        floor(d) { d.on(G.path, minus(box(14.6, 11.4, 0, 0, 0, 4), box(12.6, 9.4, 0, 0, 0, 3))); d.on(G.stone, disc(5), 0.2); d.gap(box(3, 1.9, 3, -7)); d.gap(box(2.4, 1.9, 9.6, 3)); },
        dress(d) { d.put('crane', 7.4, -8, -0.4, { ...TALL, scale: 1.05 }); d.put('gearwork', -2.8, -9.4, 0.1, { ...TALL, scale: 1.2 }); d.set(-6.4, 8.4, 2.7, ...post); d.file(['crate', 'crate', 'barrel'], 3, 11.6, -4.6, 12, -1.4); d.put('chain_pillar', 6.6, 9, 2, { scale: 1.2 }); d.put('lantern', -10.4, 4, 0, DARK); },
      }),
    },
    wayside: rails(2), rims: [], crumbs: dust,
  },
  // ------------------------------------------------------------ Arnulf am Nagel: sein Zuhause seit hundert Jahren, dahinter nur noch Himmel
  chain_nail: {
    base: SOLID.void, floor: G.path, way: { half: 3, ground: G.path, rough: 0.1, trail: G.tile }, shape: { _: bare, X: bowl(SOLID.void, 0) },
    rooms: {
      S: deck('Der Rand des Nagels', { form: join(pill(11.6, 8.4, 1), disc(5, 6, 3)), ground: G.path, floor(d) { d.on(G.stone, disc(4.6), 0.3); d.gap(pill(2.8, 1.4, 0.3, 7, 3.4)); }, dress(d) { d.put('chain_pillar', -7.4, -2, 0.6, { ...TALL, scale: 1.5 }); d.put('chain_pillar', 3.4, -8.4, -0.3, { ...TALL, scale: 1.5 }); d.set(-5.6, 5.4, 2.2, ['chain_link', 0, 0, 0, 0.9], ['crate', 2.2, 0.4]); d.put('lantern', 7.4, -1.6); } }),
      A: deck('Arnulfs Eisenlager', { form: box(12.6, 10.6, 0, 0, 0, 3), ground: G.path, rings: 4, floor(d) { d.on(G.wood, box(4.2, 3, 7, -6)); d.gap(box(2.8, 2.8, 8, 1.6)); d.gap(box(1.8, 1.8, -8.4, 1.4)); }, dress(d) { d.put('crane', 6.6, -5.8, -0.4, { ...TALL, scale: 0.95 }); d.file('chain_link', 3, 0.6, -8.8, -8.4, -5.4, 0.3, { scale: 0.85 }); d.set(-4.4, 8, 3, ...bench); d.put('coal_heap', 9.4, 5.8, 2, { scale: 0.8 }); d.put('lantern', -10.6, -2.4); } }),
      // Hier liegen alle Hämmer, die er in hundert Jahren verbraucht hat
      B: deck('Der Platz der alten Hämmer', { form: star(6, 14.6, 10.4, 0.3), ground: G.stone, rough: 0.5, core: 2.8, rings: 4, floor(d) { d.on(G.ash, disc(7), 1.2); d.gap(disc(3)); }, dress(d) { d.put('trip_hammer', -5.8, -7.6, 0.5, { ...TALL, scale: 0.95 }); d.put('drop_hammer', 8.6, -2.4, -1, { ...TALL }); d.put('anvil', 5.6, -4.6, -0.6, { scale: 1.2 }); d.put('anvil', -8.4, -4, 0.8, { scale: 1.1 }); for (const [x, z] of [[-6.6, 5.4], [7, 4.4]] as const) d.put('weapon_rack', x, z, 3); d.put('barrel', 1.4, 9.4); } }),
      L: deck('Zwei Stühle und ein Tisch', { form: box(8, 7), ground: G.wood, floor(d) { d.on(G.stone, box(2.6, 1.8, 0, -4.6)); }, dress(d) { d.put('hearth', 0, -5, 0, { ...TALL, scale: 0.9 }); d.put('table', -3, -0.4, 0); d.put('garden_bench', -5.2, -0.4, 1.4, { scale: 0.8 }); d.put('garden_bench', -3, 2.2, 3.1, { scale: 0.8 }); d.put('bunk', 5, -4.6, -0.3); d.put('lantern', -5.6, -4.4); d.put('urn', 2.6, -5.4); } }),
      C: deck('Der letzte Rastplatz', { form: minus(disc(11), disc(4, 7, -7.4)), ground: G.wood, floor(d) { d.on(G.stone, disc(4.4), 0.3); }, dress(d) { d.put('great_nail', 7.4, -9.4, 0.12, { ...TALL, scale: 2, inSolid: true, onLane: true }); d.put('tent', -4.8, -7, 0.4, { ...TALL, scale: 1 }); d.put('telescope', -9, -0.6, 1.2, { ...TALL, scale: 0.75 }); d.put('book_pile', -8.4, 2.4, 0.4); d.set(4.6, 7.6, 3.2, ['crate', 0, 0], ['barrel', 1.2, 0]); d.put('lantern', 0.6, -8.4); } }),
      X: room('Der Kopf des großen Nagels', (x) => { hero(x, 'cold_forge', 1.3, { scale: 1.9 }); hero(x, 'anvil', 1, { scale: 1.6 }); line(x, 20, 1, ['chain_pillar', null, null, 'brazier', null, 'lantern', null]); }, { rings: 4, shape: (x) => { const r = x.room, ring = (k: number, w: number, g: number) => tone(x, (px, pz) => Math.abs(sdCircle(r.x, r.z, r.r * k)(px, pz)) - w, g); x.mid().paint(r.r * 0.8, G.stone, 0.2); ring(0.62, 0.6, G.ember); x.mid().paint(r.r * 0.34, G.tile, 0.2); } }),
    },
    wayside: rails(2), rims: [], crumbs: dust,
  },
};
