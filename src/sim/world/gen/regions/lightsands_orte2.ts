/** Handgesetzte Orte der Wüste, zweiter Teil: Kasimirs Feldlager, die alte Lichtrinne, der Weg zu Nesrin. Aufbau: orte_kit.ts; was für jeden Raum der Wüste gilt: lightsands_kit.ts. */
import { G, L, P, SOLID, court, lake, raum, room, type SandLook } from './lightsands_kit';
import { stapel, wege } from './lightsands_orte1';
import type { Piece } from './orte_kit';

const Q = Math.PI / 2;
/** Krüge in Reihen, sauber gezählt */
const kruege = (nr: number, nf: number, r: number, f: number, step = 1): Piece[] => Array.from({ length: nr * nf }, (_, i) => ['urn', r + (i % nr) * step, f + Math.floor(i / nr) * step, 0, 1.05 + ((i * 3) % 4) * 0.08]);

/** Der letzte Hauptmann. Ein Heerlager in einer Felsbucht: Wachposten, Appellplatz, Kettenrampe, und je näher am Feldherrn, desto mehr Fahnen. Licht: Fackeln, zuletzt die Esse. */
export const MARSHAL: SandLook = {
  base: SOLID.cliff, mini: 'E',
  land(c) { lake(c, { x: 152, z: 118 }, 18, SOLID.forest, 3); lake(c, { x: 106, z: 72 }, 17, SOLID.forest, 3); lake(c, { x: 18, z: 26 }, 15, SOLID.forest, 3); },
  shape: { A: court(1, 0.96, 0.25, 0.6), C: court(0.98, 1, 0.25, 0.6) },
  rooms: {
    // Von hier zählt man die Fackeln. Jemand hat das schon getan und sein Fernrohr dagelassen
    S: raum('Hinter der letzten Düne', {
      umriss: [[1, -1, 10, 7.6, 0, 'rund'], [-3, 2, 8, 5.4, 0.2, 'rund']],
      floor: [[G.path, 3.6, -5, 5, 3, 1, 0, 'rund'], [G.slab, -6, 0, 5, 1.8, 1.4, 0.1]],
      tall: [['telescope', 7.6, -4, -1.3, 0.9, 0], ['dead_palm', 0.8, -7.4, 0.4, 1.3, 0]],
      set: [['dune_tent', 8.6, 3.2, -1, 0.95, 2], ['campfire', 5.6, 5.4, 0, 0.9, 1], ['log', 4, 7.2, 0.3, 0.7, 0], ['crate', -1.4, -7.8, 0.3, 1, 2], ['urn', -2.8, -7.4, 0, 1.2], ['rock_large', -6.4, 6, 0.4, 0.7, 1]],
    }),
    // Der Eintopf ist noch warm. Das Öl steht daneben, das ist hier das Problem
    A: raum('Der Wachposten am Ölkeller', {
      mark: [-3.6, 5.4],
      floor: [[G.path, 0, 0, 8.4, 7, 1.4, 0, 'rund'], [G.slab, 4.4, -5.4, 5, 3, 0.6], [G.wood, -7, 1.4, 2.6, 2.4, 0.2]],
      tall: [['tower_ruin', 3, -6.4, -0.1, 0.8, 0], ['cellar_door', -8.8, 2.2, 1.2, 1, 0], ['banner', 6.4, -5.2, -0.1, 1.15, 0], ['torch', 0.2, -5, 0, 1.2]],
      set: [['cask', 7.4, -8, -0.4, 0.8, 0], ['barrel', -7.4, 3.8, 0, 1, 0], ['campfire', 6, 6, 0, 1, 0], ['table', 8.2, 5, -0.6, 1, 1], ['fence', -1, 8.8, 0.1, 1, 0], ['fence', 3, 8.8, -0.1, 1, 1], ['weapon_rack', 9.6, 3, -1.1, 1]],
    }, { stones: 2 }),
    // Hier standen sie jeden Morgen in Reihen. Der Stein-Karhaz zählte mit
    B: raum('Der Appellplatz', {
      umriss: [[0, 0, 11, 8, 0.15], [0, 2, 9, 8, 0, 'rund']],
      floor: [[G.path, 0, 0, 10, 7, 0.8, 0.15], [G.slab, 4, -5, 3, 2.4, 0.2], [G.stone, 0, 1, 6, 0.6, 0.1, 0.15], [G.stone, 0, 4, 6, 0.6, 0.1, 0.15]],
      tall: [['statue', 4, -4.4, -0.2, 1.5, 0], ['banner', 1.6, -5.4, 0, 1.15, 0], ['banner', 6.8, -4, -0.2, 1.15, 1]],
      set: [['banner', -8.6, 1.8, 1.2, 1.1, 0], ['banner', -6.4, 5.4, 0.9, 1.1, 1], ['banner', -3.6, 6.8, 0.6, 1.1, 2], ['weapon_rack', 9.4, -1.6, -1.2, 1.1], ['weapon_rack', 1.4, 7.8, Math.PI, 1.1], ['lectern', 7.8, 6, -0.8, 1.1, 0]],
    }, { stones: 2 }),
    // Zwei Feuerkörbe, eine Kette, und wer hier Dienst hatte, schlief im Stehen
    C: raum('Der Wachposten am Gitter', {
      mark: [-5.6, 2.8],
      floor: [[G.slab, 0, 0, 9, 8, 1], [G.stone, 4, -6, 2.6, 4, 0.2, 0.4], [G.path, -6, 0, 4, 5, 1, 0, 'rund']],
      tall: [['tent', -6.4, -5, 0.4, 1.15, 0], ['chain_pillar', -0.4, -6.4, 0.2, 1.35, 0], ['brazier', 1.4, -4.8, 0, 1.3], ['banner', -3.2, -6.8, 0.1, 1.15, 1]],
      set: [...stapel(-9, -1.4, 0.4), ['weapon_rack', -3, 8, 2.8, 1], ['fence', 8, 3.4, -1, 1, 0], ['campfire', -8, 4, 0, 0.9, 1], ['skull_pile', 7.8, -1.6]],
    }, { stones: 2 }),
    // Glied für Glied zogen sie die neue Kette hier hinauf. Zwei Dutzend fehlen noch
    D: raum('Die Kettenrampe', {
      umriss: [[0, 0, 8, 9, 0, 'rund'], [2, -3, 9, 5.4, 0.2, 'rund']],
      riss: [[SOLID.cliff, -9, 3, 2, 3, 0.35, 0, 'rund']],
      floor: [[G.stone, 0, -5, 7.4, 2.4, 0.5], [G.wood, -4.6, 0, 1.8, 5, 0.2, 0.2]],
      tall: [['chain_link', 3.6, -5.6, -0.2, 1.7, 0], ['chain_pillar', 7.4, -4.4, -0.7, 1.2, 2]],
      set: [['chain_link', -3, -5.8, 0.15, 1.05, 1], ['chain_link', -5.2, 0, Q + 0.2, 1, 1], ['cart', -5.6, 5, 0.3, 1, 1], ['barrel', 5.4, -2.4, 0, 1, 0], ['torch', -0.4, -4.2, 0, 1.2], ['rubble', 1.6, 7.8, 0.3]],
    }, { stones: 2 }),
    // Zelt, Esse, Beute: Mehr braucht ein Feldherr nicht, sagt er
    E: raum('Kasimirs Feldlager', {
      umriss: [[0, 0, 16.4, 13, 0, 'rund'], [0, -3, 13, 9, 0]],
      riss: [[SOLID.void, 15, 10, 5, 3, 0.35, 0, 'rund']],
      mark: [0.4, -8],
      floor: [[G.slab, 0, 0, 12, 10, 1.2, 0, 'rund'], [G.stone, 0, 0, 5.4, 5.4, 0.2, 0, 'rund'], [G.wood, -4.6, -7, 4, 3, 0.3], [G.stone, 4.8, -6.2, 4.4, 2.6, 0.3], [G.path, 10.4, -1, 3, 5, 0.8, 0, 'rund']],
      tall: [['tent', -5, -8.6, 0.2, 1.3, 1], ['cold_forge', 5.6, -8, -0.1, 1.2, 0], ['banner', -8.4, -7, 0.3, 1.2, 0], ['chain_pillar', 12, -5.4, -0.6, 1.2, 0], ['wind_stone', 8.4, 6, 0, 1.05], ['wind_stone', 1.2, 9.6, 0, 1.1]],
      set: [['chain_link', 9, -5.4, -0.3, 1.1, 0], ['chain_link', 9.4, -8, 0, 1, 1], ['bellows', 2.8, -8.8, 0.6, 1.05], ['cage', 11, -2, -0.8, 1, 0], ['cage', 11.4, 1.4, -1, 1, 1], ['brass_lamp', 9.6, 0, 0.4, 1.1, 2], ['brass_lamp', 9.4, 3.4, 0.9, 1, 2], ['weapon_rack', -10.4, 2.4, 1.2, 1.1], ['drafting_table', -9.8, 4.6, 0.9, 1, 1], ...stapel(-8.4, 8), ['campfire', -4.4, 9.4, 0, 1, 0], ['torch', 11, 7, 0, 1.2]],
    }, { stones: 2, share: 0.62 }),
  },
  legs: wege(
    ['S', 'A', 0.45, ['rock_large', 4, 0, 0.3, 0.7, 1], ['bones', -3.2, 0.4]], ['A', 'B', 0.35, ['banner', 3.4, 0, 0, 1.1], ['fence', -3.4, 0, Q, 1, 0]], ['A', 'B', 0.75, ['torch', 3, 0, 0, 1.2], ['weapon_rack', -3.4, 0, Q, 1]],
    ['B', 'C', 0.5, ['fence', 3.4, 0, Q, 1, 1], ['banner', -3.4, 0, 0, 1.1]], ['C', 'D', 0.6, ['chain_pillar', 3.8, 0, -0.5, 1], ['torch', -3, 0, 0, 1.2]], ['D', 'E', 0.3, ['chain_link', -4, 0, Q, 0.9, 1], ['banner', 3.4, 0, 0, 1.1]], ['D', 'E', 0.75, ['torch', 3, 0, 0, 1.2], ['torch', -3, 0, 0, 1.2]],
  ),
};

/** Nesrins Lampen. Eine gemauerte Rinne, in der früher das Turmlicht zu den Dörfern lief: Spiegelplatz, Bruchstelle, Abzweig. Licht: an jedem Halt eine Lampe, am Ende ihre Tür. */
export const LAMPS: SandLook = {
  base: SOLID.ruin, route: 'straight',
  land(c) { lake(c, { x: 74, z: 78 }, 12, SOLID.forest, 2); lake(c, { x: 140, z: 84 }, 22, SOLID.forest, 3); lake(c, { x: 18, z: 26 }, 12, SOLID.cliff, 2); },
  rooms: {
    // Alles ausgeräumt bis auf die Regale. Die Räder führen nach Westen
    S: raum('Am leeren Vorratslager', {
      umriss: [[1, -1, 10, 7.4, 0, 'rund'], [0, 3, 8, 5, 0, 'rund']],
      floor: [[G.wood, 4, -6.4, 5, 2, 0.3], [G.path, -3, 0, 7, 2.4, 1.2, 0.1]],
      tall: [['tent', 3.4, -8, -0.2, 1.05, 2], ['banner_torn', -0.6, -7.8, 0.2, 1.1]],
      set: [['bookshelf', 8, -5.4, -0.7, 1, 0], ['crate', 8.6, -1.8, 0.3, 1, 1], ['crate', 8.2, 2, 0.8, 1, 1], ['crate', 6.4, 5.6, 0.2, 0.9, 1], ['sacks', -2.4, 7.4, 0.3], ['barrel', 1, 8, 0, 1, 3], ['urn', -4.8, -6.4, 0, 1.2]],
    }),
    // Nesrins Vorgänger pflanzten Palmen, damit die Wärter etwas zum Gießen hatten
    A: raum('Der Palmengarten der Motten', {
      umriss: [[0, 0, 13, 9.4, 0.1, 'rund'], [1, 0, 9, 10, 0, 'rund']],
      mark: [-3.4, 5.2],
      floor: [[G.dirt, 1.4, -5.6, 5.4, 3, 0.8, 0, 'rund'], [G.tile, -1, 1, 4.4, 3.4, 0.4, 0, 'rund'], [G.dirt, 6.6, 6, 3.4, 2.4, 0.8, 0, 'rund']],
      tall: [['dead_palm', 1, -6, 0.4, 1.8, 0], ['dead_palm', 3.6, -7, 2.4, 1.5, 1], ['dead_palm', 5.8, -5.2, 4, 1.6, 0]],
      set: [['garden_bench', 3.2, -4.2, 0, 1, 0], ['log', -4, -7.6, 0.2, 0.9, 0], ['urn', 8, -4, 0, 1.4], ['urn', -0.8, -6.8, 0, 1.4], ['pillar_broken', 10, 4.6, 0.2, 1, 0], ['stump', 6.4, 7, 0, 1.2], ['pillar_broken', -8.8, 4.4, 0.9, 1, 0], ['brass_lamp', -6, 6.8, 0, 1, 2]],
    }, { stones: 2 }),
    // Ein einziger Spiegel, so hoch wie ein Haus, schickte das Licht um die Ecke
    B: raum('Der Umlenkplatz', {
      umriss: [[0, 0, 9.4, 8, 0], [2, 0, 8, 9, 0.6]],
      floor: [[G.slab, 0, 0, 9, 8, 0.8], [G.tile, 5, 2.4, 6, 1.4, 0.1, -0.5], [G.tile, -2.6, -5, 1.4, 5, 0.1, 0.4], [G.tile, 0, 0, 3, 3, 0, 0, 'rund']],
      tall: [['blind_mirror', 3.4, -4, -0.2, 2.2, 0], ['pillar', 8, -3.6, 0, 1.1, 0]],
      set: [['wall_ruin', -5.8, 3, 1.1, 0.95, 0], ['gearwork', -7.4, -1.6, 1.1, 0.8, 0], ['urn', 0.2, -6.4, 0, 1.3], ['pillar_broken', -3, 7.4, 0.3, 1.1, 0], ['rubble', 1.8, 7.8, 0.2], ['crate', 7.4, -1.4, 0.2, 1, 2]],
    }, { stones: 2 }),
    // Ein Berg aus Lampen, achtlos hingeworfen. Kasimirs Leute zählen nur, was brennt
    C: raum('Der Haufen gestohlener Lampen', {
      umriss: [[-1, 0, 12, 8.4, 0, 'rund'], [3, 2, 9, 7.4, 0, 'rund']],
      riss: [[SOLID.forest, -8.6, 7.6, 3.6, 1.6, 0.35, 0, 'rund']],
      mark: [-3.4, -5.8],
      floor: [[G.slab, 0, 0, 9.4, 7.4, 1, 0, 'rund'], [G.path, 5.4, -4.4, 4, 2.8, 0.6, 0, 'rund'], [G.wood, 5.4, -4.6, 2.4, 1.8, 0.2, 0.3]],
      tall: [['house_ruin', 1.4, -8.6, -0.1, 0.75, 0]],
      set: [['cart', 6.4, -5.4, -0.4, 1.15, 0], ['brass_lamp', 4, -4, 0, 1.5, 2], ['brass_lamp', 4.6, -2.4, 1, 1.4, 2], ['brass_lamp', 7.6, -3, 2, 1.5, 2], ['brass_lamp', 3.6, -5.8, 3, 1.3, 2], ['brass_lamp', 8.8, -5, 1.4, 1.2, 2], ['crate', 9.4, -3.6, 0.3, 1, 1], ['sacks', 8.6, -0.8, 0.6], ['weapon_rack', 9.6, 3, -1.2, 1], ['urn', -9.4, -3, 0, 1.3], ['blind_mirror', -4.4, 6.8, 0.6, 1.1, 2]],
    }, { stones: 2 }),
    // Hier brach die Rinne vor hundert Jahren. Der Bogen trägt noch das letzte Stück
    D: raum('Die eingestürzte Rinne', {
      umriss: [[0, 0, 10, 8.6, 0, 'rund'], [-3, -2, 8, 7, 0.3]],
      floor: [[G.slab, 0, 0, 8, 7, 1.2, 0, 'rund'], [G.path, 0, 0, 4, 3.4, 0.8, 0, 'rund'], [G.tile, -5, -4.4, 5, 1.6, 0.4, 0.2]],
      tall: [['arch_broken', -4.4, -5.4, 0.2, 1.35, 0], ['sail_tent', 3.4, -6, -0.4, 1.05, 0]],
      set: [['wall_ruin', 7.4, -5.4, -0.6, 1, 1], ['rubble', -7.8, -2.4, 0.4, 1.1], ['fur_rug', -3.6, 1.6, 0.5, 0.95, 1020], ['urn', -5.6, 3.4, 0, 1.2], ['crate', 5.4, -3.6, 0.2, 1, 3], ['brass_lamp', -6.4, 5.4, 0, 1.2, 0], ['pillar_broken', -3, 7.6, 0.2, 1, 1]],
    }),
    // Der alte Wärter aus Stein streckt die Hand aus. Genau dort bleibt der Strahl stehen
    E: raum('Die Lampe im Strahl', {
      umriss: [[0, 0, 12.4, 9.4, 0, 'rund'], [0, 0, 9, 9, 0.5]],
      riss: [[SOLID.void, -8, 6.6, 4, 2.2, 0.35, 0, 'rund']],
      mark: [4.6, -3.8],
      floor: [[G.slab, 0, 0, 10, 9, 0.8, 0, 'rund'], [G.tile, 4.4, -3.6, 4, 3, 0.1, 0, 'rund'], [G.stone, 0, 1, 4.4, 3.4, 0.2, 0, 'rund']],
      tall: [['statue', 7.6, -6, -0.5, 2, 2], ['pillar', 2.6, -7.6, 0, 1.1, 0], ['pillar', -5.4, -5.8, 0, 1.1, 1]],
      set: [['pillar_broken', -8, -2, 0.4, 1.1, 0], ['urn', 9.8, -3, 0, 1.4], ['urn', 5.2, -7, 0, 1.2], ['candles', 6.2, -3.4], ['candles', 3, -4.4], ['pillar_broken', -2.4, 8.2, 0.1, 1.1, 1], ['rubble', 9.6, 2.4, 0.3], ['gravestone', -6.8, 1.6, 0.9]],
    }, { stones: 2 }),
    // Eine Tür ohne Klinke. Wer hier wohnt, macht nur von innen auf
    X: raum('Vor Nesrins Tür', {
      umriss: [[0, 0, 14, 10.4, 0, 'rund'], [3, -3, 9, 8, 0]],
      riss: [[SOLID.void, 10, 8.4, 4.4, 2.6, 0.35, 0, 'rund']],
      floor: [[G.slab, 0, 0, 12, 10, 1, 0, 'rund'], [G.tile, 3, -3.4, 2.4, 5, 0.1], [G.stone, 0, 1, 5.4, 4, 0.1, 0, 'rund']],
      tall: [['gatehouse', 3, -7, -0.05, 0.8, 1], ['statue', 9.4, -4.4, -0.5, 1.4, 1]],
      set: [['brass_lamp', 5.6, -4, 0, 1.25, 0], ['brass_lamp', 0.6, -4.2, 0, 1.25, 0], ['brass_lamp', 5.8, 2, 0, 1.2, 0], ['urn', 7.6, -3.2, 0, 1.4], ['blind_mirror', 10.6, 1.4, -1.1, 1.3, 0], ['blind_mirror', -10, 2.4, 1.1, 1.3, 0], ['garden_bench', -6, 6.4, 2.6, 1, 0], ['brass_lamp', -8.4, 5.4, 0, 1.2, 1], ['urn', 3.4, 8.4, 0, 1.3]],
    }, { stones: 2 }),
  },
  legs: wege(
    ['S', 'A', 0.5, ['wall_ruin', 3.9, 0, Q, 0.85, 0], ['brass_lamp', -3, 0, 0, 1.1, 0]], ['A', 'B', 0.4, ['wall_ruin', 3.9, 0, Q, 0.85, 0], ['wall_ruin', -3.9, 0, Q, 0.85, 1]], ['A', 'B', 0.8, ['blind_mirror', -3.5, 0, 1.2, 1.1, 0]],
    ['B', 'C', 0.4, ['wall_ruin', -3.9, 0, Q, 0.85, 0], ['brass_lamp', 3, 0, 0, 1.1, 0]], ['C', 'D', 0.5, ['wall_ruin', 3.9, 0, Q, 0.85, 3], ['brass_lamp', -3, 0, 0, 1, 2]], ['D', 'E', 0.5, ['wall_ruin', 3.9, 0, Q, 0.85, 0], ['wall_ruin', -3.9, 0, Q, 0.85, 3], ['blind_mirror', 3.4, 2.4, -1.2, 1.1, 1]], ['E', 'X', 0.5, ['brass_lamp', 3, 0, 0, 1.15, 0], ['brass_lamp', -3, 0, 0, 1.15, 0]],
  ),
};

/** Der Weg zu Nesrin. Eine offene Ebene, auf der fast jeder umgekehrt ist: Wagen in Gegenrichtung, Gräber, verhängte Spiegel. Licht: nur der Strahl und das, was er übrig lässt. */
export const NESRIN: SandLook = {
  land(c) { lake(c, { x: 78, z: 106 }, 12, SOLID.cliff, 2); lake(c, { x: 92, z: 78 }, 13, SOLID.ruin, 3); lake(c, { x: 156, z: 62 }, 10, SOLID.cliff, 2); },
  rooms: {
    // Von hier sieht man den Turm schon. Die meisten sahen ihn nur von hier
    S: raum('Das letzte Zelt vor dem Turm', {
      umriss: [[0, -1, 10.4, 7.6, 0, 'rund'], [2, 3, 8, 6, 0, 'rund']],
      floor: [[G.path, -3, -4, 6, 3.4, 1.2, 0, 'rund'], [G.slab, 4, 4, 5, 2, 1.2, -0.7]],
      tall: [['dune_tent', -3.6, -7.8, 0.2, 1.3, 1], ['obelisk', 5.4, -6.4, -0.2, 1.15, 0], ['brass_lamp', 9, 2.4, 0, 1.15, 0], ['brass_lamp', 2.4, 8.2, 0, 1.15, 0]],
      set: [['campfire', 1, -7, 0, 0.9, 1], ['cart', -8.8, -1.4, 1, 1, 1], ['urn', -7.4, -5, 0, 1.2], ['urn', -8, 2.4, 0, 1], ['fur_rug', -6.6, 4.4, 0.4, 0.95, 1020], ['candles', 6.6, -5]],
    }),
    // Drei Wagen, alle in Gegenrichtung. Das große Gesicht im Sand hat ihnen nachgesehen
    A: raum('Ebene der Umgekehrten', {
      umriss: [[0, 0, 13, 8.4, -0.1, 'rund'], [0, -3, 8, 7, 0, 'rund']],
      riss: [[SOLID.void, 2, 9.4, 4, 1.6, 0.35, 0, 'rund']],
      floor: [[G.path, 0, 0, 10, 2.2, 1.4, -0.05], [G.slab, 1.6, -5.6, 4.4, 2.4, 1, 0, 'rund']],
      tall: [['buried_colossus', 1.8, -6.2, -0.1, 1.15, 0]],
      set: [['cart', -5.6, 4.6, 2.4, 1.1, 0], ['cart', -8.6, 3, 2.1, 1.1, 1], ['cart', 6.4, -5, -2.2, 1.1, 0], ['crate', -3, 5.4, 0.4, 1, 2], ['bones', -3.6, -5, 0.6, 1.3], ['urn', -2, 7, 0, 1], ['banner_torn', -6, -5.6, 0.3], ['sacks', 8.4, -3.4, 0.5]],
    }, { stones: 3 }),
    // Reihe um Reihe, jeder Stein sieht zum Turm. Sie waren fast da
    B: raum('Die Gräber der Lichtsucher', {
      umriss: [[0, 0, 12, 9.4, 0, 'rund'], [3, 3, 9, 7, 0, 'rund']],
      floor: [[G.slab, 0, 0, 3, 3, 0.8, 0, 'rund'], [G.dirt, -3.4, -5.4, 5, 2.4, 0.8, 0, 'rund'], [G.dirt, 6, 4.6, 4.4, 3, 0.8, 0, 'rund'], [G.tile, -4.6, -4.8, 2, 1.4, 0.1]],
      tall: [['statue', -4.6, -5.2, 0.2, 1.5, 1], ['wind_stone', 9, -2, 0, 1.05], ['wind_stone', 1, 7, 0, 1.05]],
      set: [...[5, 7, 9].map((r): Piece => ['gravestone', r, 3, Math.PI, 1.1]), ...[4.8, 6.8, 8.8].map((r): Piece => ['gravestone', r, 5.8, Math.PI, 1.1]), ['gravestone', -7.6, -5.6, 0.3, 1.1], ['gravestone', -9.4, -4.8, 0.4, 1.1], ['gravestone', -6.4, -7.4, 0.2, 1.1], ['coffin', 5.4, -3, -0.4, 1, 1], ['candles', -3, -4.4], ['candles', -6.2, -4], ['brass_lamp', 10.4, 4.4, 0, 1.1, 0], ['urn', -6.4, 5.4, 0, 1.3]],
    }, { stones: 2 }),
    // Datteln, Öl, Seife. Jeder Krug trägt einen Zettel mit dem Jahr
    K: raum('Nesrins Vorratskammer', {
      umriss: [[-1, 0, 8, 6.4, 0]],
      floor: [[G.tile, 0, 0, 8, 6.4, 0.1], [G.wood, -4, -3.6, 5, 2.4, 0.1]],
      tall: [['archive_shelf', -4.8, -4.8, 0.3, 1, 1], ['archive_shelf', -7.6, -1.4, 1.2, 1, 2]],
      set: [...kruege(4, 2, -6.8, 3.6, 1.1), ['table', 3.6, 3.6, -0.3, 1, 0], ['barrel', 6, 1.6, 0, 1, 0], ['barrel', 6.2, 2.8, 0, 0.9, 3], ['candles', 3, 2.4], ['flour_sacks', -1.6, 5.8, 0.2, 0.9]],
    }),
    // Sie hat jeden Spiegel zugehängt, in dem sich ein Dieb hätte umsehen können
    D: raum('Der Hof der zugehängten Spiegel', {
      umriss: [[0, 0, 12, 9, 0], [0, 0, 11, 10, 0, 'rund']],
      floor: [[G.tile, 0, 0, 11, 8, 0.2], [G.slab, 6.4, -3, 5, 3.4, 0.6, 0, 'rund'], [G.stone, 0, 0, 4, 4, 0.1, 0, 'rund']],
      tall: [['blind_mirror', 4.4, -6.8, -0.1, 1.7, 0], ['cloth_line', 4.6, -4, -0.1, 1, 0], ['blind_mirror', 9.4, -4, -0.6, 1.7, 1], ['cloth_line', 8, -1.8, -0.6, 1, 2], ['statue_giant', -8.8, -2.4, 0.9, 0.7, 1]],
      set: [['blind_mirror', -8, 4.6, 1.2, 1.4, 0], ['urn', 1.8, -7, 0, 1.3], ['urn', 6.6, -6, 0, 1.2], ['pillar_broken', 9.6, 5.4, 0.3, 1.1, 0], ['brass_lamp', 4.6, 6.8, 0, 1.1, 0], ['bath_tub', 6.4, 2.4, -0.6, 0.9, 0]],
    }, { stones: 3 }),
    // Hinter der Treppe ist es kühl. Hier trank jeder noch einmal, bevor er hinaufging
    C: raum('Im Schatten der alten Treppe', {
      umriss: [[0, 0, 10, 7.4, 0, 'rund'], [2, -2, 7, 7, 0]],
      floor: [[G.slab, 0, 0, 8, 6.4, 0.8, 0, 'rund'], [G.path, 0, 0, 3.6, 3, 0.6, 0, 'rund'], [G.tile, 2.4, -4, 3.4, 2, 0.1]],
      tall: [['stairs', 3, -4.8, -0.1, 1.6, 0], ['statue', -2.4, -6.2, 0.2, 1.3, 2]],
      set: [['well', 7, -0.6, -0.4, 1, 0], ['urn', 5.4, -3.2, 0, 1.2], ['urn', 8, 2, 0, 1], ['fur_rug', -4.6, -2.4, 0.4, 0.95, 1020], ['brass_lamp', -5.4, -4.2, 0, 1.15, 0], ['urn', -5.4, 4.6, 0, 1.2], ['cart', -4.2, 5.8, 0.7, 0.9, 1]],
    }),
    X: room('Am Fuß des Leuchtturms', P.forecourt, { shape: L.arenaStones }),
  },
  legs: wege(
    ['S', 'A', 0.5, ['gravestone', 3.1, 0, -Q, 1.2], ['brass_lamp', -3.1, 0, 0, 1.1, 0]], ['A', 'B', 0.35, ['cart', 3.8, 0, 2.6, 1, 1], ['bones', -3.2, 0.4]], ['A', 'B', 0.75, ['gravestone', 3, 0, -Q, 1.1], ['gravestone', 3, 1.6, -Q, 1.1], ['urn', -3, 0, 0, 1.2]],
    ['B', 'D', 0.35, ['brass_lamp', 3.1, 0, 0, 1, 2], ['pillar_broken', -3.3, 0, 0.2, 1, 0]], ['B', 'D', 0.75, ['blind_mirror', 3.5, 0, -1.2, 1.2, 0], ['urn', -3, 0, 0, 1.3]], ['D', 'C', 0.5, ['pillar', 3.5, 0, 0, 1, 0], ['pillar_broken', -3.4, 0, 0.2, 1, 1]], ['C', 'X', 0.4, ['brass_lamp', 3.1, 0, 0, 1.15, 0], ['brass_lamp', -3.1, 0, 0, 1.15, 0]],
  ),
};
