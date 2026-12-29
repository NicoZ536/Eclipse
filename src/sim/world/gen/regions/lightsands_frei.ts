/** Orte der Wüste, die es nur in freien Expeditionen gibt, dazu die Räume der Ereignisse. Aufbau: orte_kit.ts; verteilt werden sie in lightsands_vorrat.ts. Im Raum steht nichts in einer festen Richtung, denn die Ausgänge liegen auf jeder Karte anders. */
import { exact } from '../../../../core/exact';
import { G, SOLID, raum, spaet, type SandRoom } from './lightsands_kit';
import { stapel } from './lightsands_orte1';
import { reihe, type Piece } from './orte_kit';

const Q = Math.PI / 2;
/** Dinge im Bogen hinter der Mitte: von links (-1) nach rechts (1), alle zur Mitte gewandt */
const bogen = (kind: Piece[0], n: number, d: number, from: number, to: number, scale = 1, variant?: number): Piece[] => Array.from({ length: n }, (_, i) => { const t = from + ((to - from) * i) / Math.max(1, n - 1), a = t * Q; return [kind, Math.round(exact.sin(a) * d * 10) / 10, Math.round(-exact.cos(a) * d * 8) / 10, -a * 0.8, scale, variant ?? i % 3]; });

export const FIGHTS: SandRoom[] = [
  // Die Düne wandert. Vor hundert Jahren stand er noch bis zu den Knien frei
  raum('Der versunkene Koloss', {
    core: 2.9, umriss: [[0, 0, 13, 9.4, 0, 'rund'], [0, 2, 10, 9, 0, 'rund']],
    floor: [[G.slab, 0, 0, 8, 6.4, 1.2, 0, 'rund'], [G.tile, 0, 0, 4.4, 3.8, 0.2, 0, 'rund']],
    tall: [['buried_colossus', 0, 0, 0, 1.25, 0], ['pillar', -7, -5, 0, 1.15, 0], ['pillar', 7, -5, 0, 1.15, 1]],
    set: [['pillar_broken', -8.6, 3.4, 0.4, 1.1, 0], ['pillar_broken', 8.4, 4, 0.2, 1.1, 1], ['urn', -4.4, -6.8, 0, 1.4], ['urn', 4.4, -6.8, 0, 1.4], ['candles', -3.6, 3.6], ['candles', 3.6, 3.6], ['sand_drift', 0, -7.4, 0, 1.4, 0]],
  }, { stones: 2 }),
  // Zwei Gerippe, Kopf an Kopf. Worum es ging, ist verdunstet
  raum('Das Rippental', {
    umriss: [[0, 0, 13, 8.4, 0.1, 'rund'], [0, 0, 8, 9.6, 0, 'rund']],
    riss: [[SOLID.cliff, -11, -5, 3, 2.4, 0.35, 0, 'rund'], [SOLID.cliff, 11, 5.6, 3.4, 2, 0.35, 0, 'rund']],
    floor: [[G.dirt, 0, -4.6, 8, 3, 1, 0, 'rund'], [G.slab, 0, 2, 7, 2.4, 1.4, 0.1]],
    tall: [['giant_ribs', -4.6, -5.6, 0.7, 1, 1], ['giant_ribs', 5.4, -5.6, -0.7, 1, 0]],
    set: [['skull_pile', 0.4, -7, 0, 1.2], ['bones', -7.4, 4.4, 0.6, 1.4], ['bones', 6.4, 5.4, 2, 1.3], ['rock_large', 9.4, 0.6, 0.4, 0.8, 3], ['cart', -9, 0.6, 1.2, 1, 1]],
  }, { stones: 2 }),
  // Der Himmel war als Dach geplant. Beten ging trotzdem
  raum('Tempel ohne Dach', {
    umriss: [[0, 0, 11.4, 8.6, 0], [0, -3, 7, 8, 0]],
    floor: [[G.tile, 0, 0, 11, 8, 0.2], [G.slab, 0, 1, 4.4, 7, 0.3], [G.stone, 0, -5.4, 4, 2, 0]],
    tall: [...reihe('pillar', 4, -9, -5.4, -3.6, -5.4, 0, 1.15), ['pillar', 3.6, -5.4, 0, 1.15, 1], ['pillar', 9, -5.4, 0, 1.15, 2], ['statue', 0, -7, 0, 1.6, 2]],
    set: [['altar', 0, -4.8, 0, 1, 1], ['candles', -1.8, -4.4], ['candles', 1.8, -4.4], ['garden_bench', -5, 4.4, Math.PI, 1, 0], ['garden_bench', 5, 4.4, Math.PI, 1, 0], ['pillar_broken', -9, 5, 0.2, 1.1, 0], ['pillar_broken', 9, 5.4, 0.5, 1.1, 1], ['urn', 6.4, -6.4, 0, 1.4]],
  }, { stones: 2 }),
  // Die Preise stehen noch dran, nur die Händler fehlen
  raum('Markt unter den Leinendächern', {
    umriss: [[0, 0, 12.6, 9, 0, 'rund'], [0, -2, 11, 7, 0]],
    floor: [[G.slab, 0, 0, 10, 7, 1, 0, 'rund'], [G.path, 0, -5, 9, 2.4, 0.6], [G.tile, 0, 1, 3.4, 3, 0.2, 0, 'rund']],
    tall: [['dune_tent', -6.4, -5.8, 0.3, 1.15, 0], ['dune_tent', 0, -7, 0, 1.15, 1], ['dune_tent', 6.4, -5.8, -0.3, 1.15, 2]],
    set: [['table', -5.4, -3.2, 0.2, 1, 0], ['long_table', 0.2, -4.4, 0, 1, 1], ['table', 5.6, -3.2, -0.2, 1, 1], ['urn', -8.4, -3.4, 0, 1.3], ['urn', 8.4, -3.4, 0, 1.3], ['brass_lamp', -3.4, -5.6, 0, 1.15, 0], ['cloth_line', 8, 4.4, -0.8, 1, 1], ...stapel(-8, 4.6, 0.3), ['sacks', -3.4, 7, 0.4]],
  }, { stones: 2 }),
  // Ein Dach für dreißig Kamele. Eines hat seinen Sattel vergessen
  raum('Karawanserei an der alten Straße', {
    umriss: [[0, 0, 12, 8.8, 0]],
    floor: [[G.path, 0, 0, 12, 9, 0.4], [G.slab, 0, 1, 6, 5, 0.8, 0, 'rund'], [G.wood, -6, -5.6, 5, 2, 0.1]],
    tall: [['gatehouse', 4, -7, -0.05, 0.75, 0], ['prop_beam', -8, -5.6, 0.1, 1.15, 0], ['prop_beam', -4.2, -5.8, 0, 1.15, 1]],
    set: [['mooring', -8.8, -2.6, 0, 1.1, 0], ['mooring', -5.8, -3, 0, 1.1, 0], ['haystack', -2, -6.6, 0, 0.8, 0], ['fence', 9.4, 1.4, -1.4, 1, 0], ['cart', 8.4, 5, -0.7, 1.1, 0], ['campfire', -5.6, 5.4, 0, 1, 0], ['log', -7.6, 5, 1.2, 0.7, 0], ['urn', 8.6, -3.4, 0, 1.3]],
  }, { stones: 2 }),
  // Zur Sommersonnenwende fiel der Schatten jedes Steins auf den nächsten
  raum('Kreis der Schattensteine', {
    umriss: [[0, 0, 11.4, 11.4, 0, 'rund']],
    floor: [[G.slab, 0, 0, 9.4, 9.4, 0.6, 0, 'rund'], [G.stone, 0, 0, 6.4, 6.4, 0, 0, 'rund'], [G.tile, 0, 0, 4, 4, 0, 0, 'rund']],
    tall: [...bogen('monolith', 5, 8, -0.9, 0.9, 1.05)],
    set: [['rune_stone', -8.4, 3.4, 1.2, 1.4], ['rune_stone', 8.4, 3.4, -1.2, 1.4], ['sundial', 0, -4.6, 0, 1.4, 1], ['candles', -3.4, 6.4], ['candles', 3.4, 6.4], ['urn', 0, 8.4, 0, 1.3]],
  }, { stones: 2 }),
  // Er zählte die Sterne. Bei dreien fehlte ihm der Haken
  raum('Warte des Sternzählers', {
    umriss: [[0, 0, 11.4, 8.8, 0, 'rund'], [0, -2, 9, 8, 0.785]],
    floor: [[G.stone, 0, 0, 9, 7.4, 0.4, 0, 'rund'], [G.wood, 0, -4.6, 6, 3, 0.1], [G.tile, 0, 2, 3.4, 3, 0, 0, 'rund']],
    tall: [['telescope', 0.4, -5.6, -0.4, 1.15, 0], ['archive_shelf', -6.6, -5.4, 0.4, 1, 1], ['obelisk', 7.4, -4.8, -0.3, 1.1, 0]],
    set: [['drafting_table', -4.2, -3.6, 0.4, 1.05, 0], ['book_pile', -7.6, -1.4, 0.6, 0.9], ['lectern', 4, -4.4, -0.3, 1.1, 0], ['glass_orbs', 8.4, 0.4, -1.2, 0.95, 0], ['fur_rug', 5.6, 4.6, 0.4, 0.95, 1020], ['urn', -8, 3.4, 0, 1.2], ['crate', -6.4, 5.4, 0.3, 1, 3]],
  }, { stones: 2 }),
  // Als der Strahl zum ersten Mal stehen blieb, stand er genau hier
  raum('Der verglaste Einschlag', {
    umriss: [[0, 0, 12.4, 9.6, 0.1, 'rund']],
    riss: [[SOLID.void, 0, 6.6, 5.4, 2.1, 0.35, 0, 'rund']],
    floor: [[G.dirt, 0, 0, 9.4, 7.4, 1, 0, 'rund'], [G.corrupted, 0, 1, 6, 4.4, 0.8, 0, 'rund']],
    tall: [['blind_mirror', -5.4, -5.8, 0.3, 2, 1], ['obelisk', 4.8, -6, -0.3, 1.2, 1]],
    set: [['obsidian', -8.4, 2, 0, 1.6], ['obsidian', 8, 1.4, 1, 1.5], ['obsidian', 1, -6.6, 2, 1.3], ['bones', -4, 3, 0.6, 1.3], ['bones', 5, 3.6, 2, 1.2], ['rubble', 8.4, -3.4, 0.3, 1.1]],
  }, { stones: 2 }),
];

export const KEYS: SandRoom[] = [
  // Für jeden Toten eine Lampe. Bei der hundertsten ging das Öl aus
  raum('Gruft der hundert Lampen', {
    umriss: [[0, 0, 13, 7, 0], [0, 0, 7, 10, 0]],
    floor: [[G.tile, 0, 0, 13, 10, 0.1], [G.slab, 0, 0, 5, 5, 0.3, 0, 'rund'], [G.stone, 0, -6, 5, 2, 0]],
    tall: [['statue', 0, -7, 0, 1.7, 1], ['pillar', -4.4, -6.8, 0, 1.15, 0], ['pillar', 4.4, -6.8, 0, 1.15, 0], ['brass_lamp', -7, -5, 0, 1.2, 0], ['brass_lamp', 7, -5, 0, 1.2, 0]],
    set: [['coffin', -9, -3.4, 0.5, 1.1, 0], ['coffin', 9, -3.4, -0.5, 1.1, 1], ['coffin', -9.4, 1.6, 1, 1.1, 2], ['coffin', 9.4, 1.6, -1, 1.1, 0], ['candles', -2, -5.4], ['candles', 2, -5.4], ['candles', -7.4, 4.4], ['candles', 7.4, 4.4], ['urn', -5, 7, 0, 1.4], ['urn', 5, 7, 0, 1.4]],
  }, { stones: 2 }),
  // Karhaz saß hier drei Winter lang und hat alles abgezeichnet
  raum('Das versunkene Archiv', {
    umriss: [[0, 0, 13, 9, 0]],
    riss: [[SOLID.ruin, 9, 6.4, 3.4, 1.4, 0.35, -0.3]],
    floor: [[G.tile, 0, 0, 13, 9, 0.2], [G.wood, 0, -5.4, 9, 2.6, 0], [G.slab, 0, 1.4, 6, 4, 0.4, 0, 'rund']],
    tall: [...[-7.4, -4.4, 1.6, 4.6, 7.6].map((r, i): Piece => ['archive_shelf', r, -6.8, 0, 1.05, i % 3])],
    set: [['drafting_table', -1.4, -5.4, 0.1, 1.1, 0], ['book_pile', 3, -4.4, 0.4, 0.9], ['book_pile', -6, -4.2, 1.4, 0.9], ['lectern', 6.6, -4, -0.3, 1.1, 1], ['book_pile', -8.4, 4.4, 0.6, 1], ['sand_drift', -9, 0, 0, 1.4, 0], ['candles', 0.8, -4.4], ['fur_rug', -5, 6, 0.3, 0.95, 1020]],
  }, { stones: 2 }),
  // Sieben Wege führten hierher, und jeder brachte einen eigenen Eimer mit
  raum('Brunnenplatz der sieben Dörfer', {
    core: 2.2, umriss: [[0, 0, 13, 10.4, 0, 'rund']],
    floor: [[G.slab, 0, 0, 11, 9, 0.8, 0, 'rund'], [G.stone, 0, 0, 6, 5.4, 0, 0, 'rund'], [G.tile, 0, 0, 3.8, 3.6, 0, 0, 'rund']],
    tall: [['well', 0, 0, 0, 1.5, 0], ['house_ruin', -6.6, -7, 0.3, 0.72, 0], ['dune_tent', 6.6, -6, -0.3, 1.2, 1]],
    set: [['garden_bench', -8.4, 2.4, 1.3, 1, 0], ['garden_bench', 8.6, 2, -1.3, 1, 0], ['urn', 2.4, -6.6, 0, 1.3], ['urn', 3.6, -7.2, 0, 1.1], ['table', 9.2, -3, -0.8, 1, 1], ['cloth_line', 6.4, 6.8, 2.8, 1, 2], ...stapel(-6.4, 6.4, 0.2)],
  }, { stones: 2 }),
  // Zwei Räder drehten die Linse. Man musste sich nur einig sein, wohin
  raum('Halle der großen Linsen', {
    umriss: [[0, 0, 12.4, 9.4, 0], [0, 0, 9, 10.4, 0.785]],
    floor: [[G.slab, 0, 0, 12.4, 9.4, 0.4], [G.stone, 0, 0, 7, 6.4, 0, 0, 'rund'], [G.tile, 0, 0, 4.6, 4.2, 0, 0, 'rund'], [G.wood, 0, -7, 8, 1.6, 0]],
    tall: [['blind_mirror', 0, -6.6, 0, 2.2, 0], ['gearwork', -6, -6, 0.35, 1.2, 1], ['gearwork', 6, -6, -0.35, 1.2, 1]],
    set: [['drafting_table', -9.2, -1.4, 1.1, 1.1, 1], ['glass_orbs', 9.6, -1.4, -1.2, 1.05, 0], ['blind_mirror', 8.4, 4.8, -2, 1.3, 2], ['pillar_broken', -8.6, 5, 0.3, 1.1, 0], ['crate', -4.4, 7.4, 0.2, 1, 3], ['urn', 3.4, 7.6, 0, 1.3]],
  }, { stones: 2 }),
];

export const CAMPS: SandRoom[] = [
  raum('Unter der Zeltplane', {
    umriss: [[0, 0, 9.6, 7.8, 0, 'rund']],
    floor: [[G.path, 0, 0, 6, 5, 1, 0, 'rund'], [G.wood, 0, -5, 4.4, 1.8, 0.2]],
    tall: [['dune_tent', -4.4, -5, 0.4, 1.2, 0], ['dune_tent', 3.8, -5.4, -0.3, 1.2, 1]],
    set: [['fur_rug', -4.6, 2.4, 0.4, 0.95, 1020], ['urn', 6.4, -2.8, 0, 1.3], ['urn', 7, -1.8, 0, 1], ['brass_lamp', -0.2, -6.4, 0, 1.2, 0], ['crate', 6.4, 3.4, 0.4, 1, 2], ['cart', -7, 0.8, 1.2, 1, 1]],
  }),
  // Es gibt nur eine Sorte, und die ist seit hundert Jahren aus
  raum('Teestube der Karawane', {
    umriss: [[0, 0, 9.4, 7.4, 0]],
    floor: [[G.wood, 0, 0, 9, 7, 0.1], [G.path, 0, 0, 3.4, 3, 0.4, 0, 'rund'], [G.tile, 0, -5.6, 7, 1.4, 0]],
    tall: [['sail_tent', -5, -4.6, 0.5, 1.15, 0], ['hearth', 1.6, -6, 0, 1.05, 0], ['archive_shelf', 5.6, -5.4, -0.4, 0.9, 2]],
    set: [['long_table', 5.4, 2.6, -0.9, 1, 1], ['long_table', -5.6, 3, 0.9, 1, 0], ['urn', 3.4, -5.2, 0, 1.1], ['fur_rug', 1.6, 5.4, 0.2, 0.95, 1020], ['brass_lamp', 7.6, -2, 0, 1.15, 0]],
  }),
];

export const SECRETS: SandRoom[] = [
  // An der Wand brennt seit hundert Jahren ein Docht
  raum('Vergessene Lampenkammer', {
    umriss: [[0, 0, 6.4, 5.4, 0]],
    floor: [[G.tile, 0, 0, 6.4, 5.4, 0], [G.wood, -3, -3, 3.4, 2, 0]],
    tall: [['archive_shelf', -3.6, -4.4, 0.1, 0.9, 1], ['brass_lamp', 0, -4.6, 0, 1.2, 0]],
    set: [['table', 3.6, -3.8, -0.2, 1, 0], ['fur_rug', -3.8, 1, 0.5, 0.95, 1020], ['urn', 5, 0.6, 0, 1.2], ['urn', 4.6, 1.8, 0, 1], ['candles', 2, -4.6]],
  }),
  raum('Kammer der ungelesenen Briefe', {
    umriss: [[0, 0, 6.4, 5.4, 0, 'rund'], [0, -2, 4.4, 4, 0]],
    floor: [[G.wood, 0, 0, 6.4, 5.4, 0.1], [G.tile, 0, 0, 2.6, 2.4, 0, 0, 'rund']],
    tall: [['drafting_table', -2.8, -3.8, 0.3, 1, 0], ['statue', 2.6, -4.2, -0.2, 1.25, 2]],
    set: [['book_pile', -4.6, -1.4, 0.6, 0.9], ['book_pile', 4.6, -1.6, 1.4, 0.8], ['candles', 0, -4.4], ['lectern', 4.4, 1.6, -0.9, 1, 0]],
  }),
];

export const TREASURES: SandRoom[] = [
  raum('Verschüttete Vorratskammer', {
    umriss: [[0, 0, 8.4, 6.8, 0]], riss: [[SOLID.forest, 7, 5.4, 3, 2, 0.35, 0, 'rund']],
    floor: [[G.slab, 0, 0, 8, 6.4, 0.4], [G.wood, -4, -3.6, 4, 2.4, 0.1]],
    tall: [['cask', -6, -3.6, 0.6, 0.95, 0], ['prop_beam', 5.4, -4.4, -0.3, 1.1, 0]],
    set: [...reihe('urn', 4, -6.4, 3.4, -3.2, 5, 0, 1.3), ['barrel', -3.4, -5, 0, 1, 0], ['crate', 6.6, 0.6, 0.2, 1, 3], ['sacks', 2.6, 5.4, 0.3]],
  }),
  // Er hat alles mitgenommen, was er verkaufen wollte
  raum('Grabkammer eines Händlers', {
    umriss: [[0, 0, 8.6, 4.6, 0], [0, 0, 4.8, 7, 0]],
    floor: [[G.tile, 0, 0, 8.6, 7, 0], [G.stone, 0, -4.6, 3.4, 1.6, 0]],
    tall: [['statue', -3.2, -5.6, 0.2, 1.35, 0], ['pillar', 3.4, -5.6, 0, 1, 1]],
    set: [['coffin', -6.4, -1.4, 0.7, 1.1, 1], ['coffin', 6.4, -1.4, -0.7, 1.1, 2], ['candles', -4.6, -3.4], ['urn', 5.6, 2.6, 0, 1.4], ['urn', -5.8, 2.8, 0, 1.4], ['crate', 2.6, 5.4, 0.2, 1, 2]],
  }),
  raum('Boot unter der Düne', {
    umriss: [[0, 0, 8.8, 6.8, 0, 'rund']], riss: [[SOLID.forest, -7, -4.4, 3, 2, 0.35, 0.3, 'rund']],
    floor: [[G.dirt, 0, 0, 6.4, 4.6, 0.8, 0, 'rund']],
    tall: [['boat_wreck', -4.2, -2.4, 0.9, 1.3, 2], ['net_rack', 5, -4, -0.5, 1, 0]],
    set: [['anchor', 6.4, 1.8, -0.6, 1, 0], ['mooring', -4.6, 4, 0, 1.1, 0], ['driftwood', 1.4, 5.6, 0.3, 1, 0], ['barrel', 6.6, -1.6, 0, 1, 0]],
  }),
];

export const SHRINES: SandRoom[] = [
  raum('Gebetsstein der Reisenden', {
    umriss: [[0, 0, 8.4, 7, 0, 'rund']], floor: [[G.slab, 0, 0, 5.4, 4.6, 0.8, 0, 'rund'], [G.tile, 0, 0, 2.6, 2.4, 0.1, 0, 'rund']],
    tall: [['monolith', -4.4, -4.4, 0.4, 1.3, 2], ['dead_palm', 5.4, -3.8, 0.4, 1.3, 0]],
    set: [['gravestone', -6.6, -1.4, 0.9, 1.1], ['gravestone', -6.6, 0.8, 1.2, 1.1], ['candles', -3, -3.4], ['garden_bench', 6, 1.6, -1.2, 1, 0], ['urn', 4.4, 4.4, 0, 1.3]],
  }),
  raum('Andacht der Lichtwärter', {
    umriss: [[0, 0, 7.8, 6.6, 0]], floor: [[G.tile, 0, 0, 7.8, 6.6, 0.1], [G.stone, 0, 0, 3.4, 3.2, 0, 0, 'rund']],
    tall: [['blind_mirror', -4.6, -4.4, 0.4, 1.6, 0], ['blind_mirror', 4.6, -4.4, -0.4, 1.6, 0], ['pillar', -6.8, 0, 0, 1, 0], ['pillar', 6.8, 0, 0, 1, 1]],
    set: [['brass_lamp', -2.4, -5.4, 0, 1.15, 0], ['brass_lamp', 2.4, -5.4, 0, 1.15, 0], ['garden_bench', 4, 4.8, Math.PI, 1, 0], ['urn', -5, 4.4, 0, 1.3]],
  }),
];

export const STALLS: SandRoom[] = [
  spaet('Stand am Straßenrand', {
    umriss: [[0, 0, 9, 7, 0, 'rund']], floor: [[G.slab, 0, 0, 6, 4.8, 0.8, 0, 'rund'], [G.wood, 0, -3.4, 4, 2, 0.1]],
    tall: [['sail_tent', -6, -3.6, 0.7, 1.05, 0]],
    set: [['cart', 6.8, -2.8, -0.8, 1, 0], ['brass_lamp', 6, 2.6, 0, 1.15, 0], ['urn', -6.4, 1.6, 0, 1.3], ['crate', -5.6, 3.6, 0.3, 1, 2]],
  }),
];

export const PUZZLES: SandRoom[] = [
  spaet('Hof der sieben Lampen', {
    umriss: [[0, 0, 8.6, 7, 0]], floor: [[G.slab, 0, 0, 8.6, 7, 0.3], [G.stone, 0, 0, 4.6, 4, 0, 0, 'rund']],
    tall: [['pillar', -7, -4.4, 0, 1.05, 0], ['pillar', 7, -4.4, 0, 1.05, 1], ['statue', 0, -6.4, 0, 1.3, 0]],
    set: [['brass_lamp', -4, -5.8, 0, 1.1, 0], ['brass_lamp', 4, -5.8, 0, 1.1, 0], ['brass_lamp', -7.4, 1, 0, 1.1, 2], ['brass_lamp', 7.4, 1, 0, 1.1, 2], ['urn', -6.4, 4.6, 0, 1.3], ['urn', 6.4, 4.6, 0, 1.3]],
  }),
  spaet('Platz der Sonnenuhr', {
    umriss: [[0, 0, 8.8, 7.4, 0, 'rund']], floor: [[G.slab, 0, 0, 7, 6, 0.6, 0, 'rund'], [G.tile, 0, 0, 3.6, 3.4, 0, 0, 'rund']],
    tall: [['obelisk', -4.8, -5, 0.2, 1.15, 0], ['obelisk', 4.8, -5, -0.2, 1.15, 2]],
    set: [['sundial', 0, -6.2, 0, 1.4, 1], ['gravestone', -7.4, 1.4, 1.2, 1], ['gravestone', 7.4, 1.4, -1.2, 1], ['urn', 5.6, 4.6, 0, 1.2]],
  }),
];

/** Räume der Ereignisse: Was die Regel dort braucht (Steine, Kurbel, Spiegel), stellt das Ereignis selbst auf, und zwar zuerst. Mitte und Turmseite bleiben ihm frei. */
const heim = (home: string, m: SandRoom): SandRoom => ({ ...m, home });
export const EVENTS: SandRoom[] = [
  heim('light_mirrors', spaet('Reihe der drei Spiegel', { umriss: [[0, 0, 9, 7, 0]], floor: [[G.slab, 0, 0, 9, 7, 0.3], [G.tile, 0, 0, 8, 1.4, 0]], tall: [['statue', -7, -4.8, 0.5, 1.4, 0], ['pillar', 7, -5, 0, 1.1, 1]], set: [['pillar_broken', -7.4, 4, 0.3, 1.1, 0], ['urn', 7.4, 3.4, 0, 1.3], ['rubble', 4, 6, 0.3]] })),
  heim('light_caravan', spaet('Rast der verirrten Karawane', { umriss: [[0, 0, 9.4, 7, 0, 'rund']], floor: [[G.path, 0, 0, 6.4, 5, 1, 0, 'rund']], tall: [['dune_tent', -6, -4.2, 0.6, 1.1, 0]], set: [['cart', 6.4, -4, -0.6, 1.1, 0], ['cart', 7.6, 0.6, -1.2, 1.05, 1], ['mooring', -7.4, 0.6, 0, 1.1, 0], ['bones', -5, 5, 0.6, 1.2], ['sacks', 5, 5, 0.4]] })),
  heim('light_well', spaet('Der tiefe Brunnen', { umriss: [[0, 0, 8.8, 7.2, 0, 'rund']], floor: [[G.slab, 0, 0, 6.4, 5.4, 0.8, 0, 'rund'], [G.tile, 0, 0, 2.8, 2.6, 0.1, 0, 'rund']], tall: [['obelisk', -5.8, -4.8, 0.3, 1.1, 0], ['dead_palm', 6.6, -3.4, 0.4, 1.4, 0]], set: [['urn', 7, 1.4, 0, 1.3], ['urn', 6.6, 2.6, 0, 1.1], ['log', -6, 3.6, 0.9, 0.9, 0], ['barrel', -7.2, 0.6, 0, 1, 0]] })),
  heim('light_study', spaet('Karhaz’ Schreibstube', { umriss: [[0, 0, 8.6, 6.8, 0]], floor: [[G.tile, 0, 0, 8.6, 6.8, 0], [G.wood, 0, 0, 5, 3.6, 0.1]], tall: [['archive_shelf', -5.6, -5, 0.2, 1, 0], ['archive_shelf', 5.6, -5, -0.2, 1, 1]], set: [['drafting_table', -6.4, 0, 1.2, 1, 0], ['book_pile', 6.8, -1.4, 0.5, 0.9], ['book_pile', 6.4, 3, 1.4, 0.8], ['candles', -6.4, 3.4], ['lectern', 3, 5, 2.8, 1, 0]] })),
  heim('light_moths', spaet('Winkel der Lichtmotten', { umriss: [[0, 0, 9, 7, 0.1, 'rund']], floor: [[G.dirt, 0, 0, 6.6, 5.4, 1, 0, 'rund']], tall: [['dead_palm', -6, -4.4, 0.4, 1.5, 0], ['dead_palm', 5.4, -5, 2, 1.4, 1], ['dead_palm', 7.4, -2, 4, 1.3, 0]], set: [['stump', -7, 1.4, 0, 1.3], ['log', 5.6, 4, 0.4, 1, 0], ['brass_lamp', -4.4, 5, 0.4, 1.2, 2]] })),
  heim('light_gorge', spaet('Hohlweg unter dem Strahl', { umriss: [[0, 0, 10, 6, 0.1, 'rund'], [0, 0, 5, 7.4, 0, 'rund']], riss: [[SOLID.cliff, -8, 6, 3, 2, 0.35, 0, 'rund']], floor: [[G.slab, 0, 0, 9, 2, 1.2, 0.1]], tall: [['rock_large', -6.8, -4.4, 0.4, 1.2, 3], ['rock_large', 6, -5, 1.2, 1.2, 0]], set: [['giant_ribs', 0.6, -6.4, 0.2, 0.7, 2], ['rubble', 7.6, 2.6, 0.3], ['bones', -3.4, 5, 0.6, 1.2]] })),
  heim('light_statue', spaet('Ruheplatz des Standbilds', { umriss: [[0, 0, 8.8, 4.8, 0], [0, 0, 5, 7.4, 0]], floor: [[G.slab, 0, 0, 8.8, 7.4, 0.2], [G.stone, 0, 0, 3.4, 3.2, 0, 0, 'rund']], tall: [['pillar', -4, -5.6, 0, 1.1, 0], ['pillar', 4, -5.6, 0, 1.1, 0]], set: [['candles', -6.8, -2], ['candles', 6.8, -2], ['pillar_broken', -4.2, 5.4, 0.2, 1.1, 1], ['urn', 4.4, 5.4, 0, 1.4]] })),
  heim('light_stores', spaet('Kasimirs Vorratslager', { umriss: [[0, 0, 9, 7, 0.1]], floor: [[G.path, 0, 0, 8, 6, 0.8], [G.wood, 0, -4.8, 7, 1.6, 0.1]], tall: [['tent', -6, -4.4, 0.4, 1.1, 0], ['banner', -2.6, -6, 0.1, 1.15, 1]], set: [...stapel(4.6, -5, -0.1), ['weapon_rack', 7.8, 0.4, -1.3, 1], ['barrel', -7.6, 1, 0, 1, 0], ['fence', -5.4, 5, 0.4, 1, 0], ['torch', 6, 4.4, 0, 1.1]] })),
  heim('light_chain', spaet('Platz mit dem Kettenrest', { umriss: [[0, 0, 8.8, 7.2, 0, 'rund']], floor: [[G.stone, 0, 0, 6.4, 5.4, 0.6, 0, 'rund']], tall: [['chain_pillar', -6, -4.4, 0.7, 1.15, 0], ['chain_pillar', 6, -4.4, -0.7, 1.15, 2]], set: [['chain_link', -6.4, 3, 0.9, 1, 1], ['chain_link', 6.4, 3.4, -0.8, 0.9, 2], ['rubble', 0.6, -6.6, 0.3]] })),
  heim('light_pier', spaet('Nesrins alter Steg', { umriss: [[0, 0, 9.4, 7, 0, 'rund']], floor: [[G.dirt, 0, 0, 7.4, 5.4, 0.8, 0, 'rund'], [G.wood, 0, 0, 7.4, 1.4, 0, 0.1]], tall: [['boat_wreck', -5.8, -4, 0.8, 1.2, 0], ['net_rack', 6, -4.4, -0.5, 1, 0]], set: [['mooring', -4.6, 2.6, 0, 1.1, 0], ['mooring', 0, 3, 0, 1.1, 1], ['mooring', 4.6, 2.6, 0, 1.1, 0], ['driftwood', 2, 5.4, 0.3, 1, 1], ['bell_frame', 0.4, -6.4, 0, 0.8, 0]] })),
  spaet('Rastplatz im Windschatten', { umriss: [[0, 0, 9, 7, 0, 'rund']], riss: [[SOLID.forest, 7.6, 5, 3, 1.8, 0.35, 0.3, 'rund']], floor: [[G.path, 0, 0, 6, 5, 1, 0, 'rund']], tall: [['dune_tent', -5.6, -4.4, 0.4, 1.1, 2], ['dead_palm', 6, -4, 0.4, 1.4, 0]], set: [['cart', -7, 1.2, 1.1, 1, 1], ['urn', 6.8, -0.6, 0, 1.3], ['log', -3.4, 5.2, 0.3, 0.9, 0]] }),
  spaet('Ausgetrocknete Zisterne', { umriss: [[0, 0, 8.6, 7, 0], [0, 0, 7, 7.6, 0.785]], floor: [[G.stone, 0, 0, 8.6, 7.4, 0.2], [G.dirt, 0, 0, 4.6, 4, 0.6, 0, 'rund']], tall: [['pillar', -6.4, -4.4, 0, 1.1, 0], ['pillar', -2.2, -6.2, 0, 1.1, 1], ['pillar', 2.2, -6.2, 0, 1.1, 2], ['pillar', 6.4, -4.4, 0, 1.1, 0]], set: [['urn', -7, 1.6, 0, 1.4], ['pillar_broken', 6.6, 3.6, 0.3, 1.1, 0], ['rubble', -4.4, 5.4, 0.3]] }),
  spaet('Zwei Häuser im Sand', { umriss: [[0, 0, 9.4, 7, 0]], floor: [[G.path, 0, 0, 7.4, 5.4, 0.8, 0, 'rund'], [G.slab, 0, -4, 7, 1.6, 0.6]], tall: [['roof_buried', -5.8, -5, 0.3, 0.85, 0], ['roof_buried', 5.6, -5.2, -0.4, 0.85, 1]], set: [['fence', 7.6, 1.4, -1.4, 1, 0], ['fence', -7.6, 1.6, 1.4, 1, 1], ['urn', 0, -6, 0, 1.3], ['garden_bench', -4.4, 5.2, 2.7, 1, 0]] }),
];
export const LAMPERS_TENT = heim('light_lampers', spaet('Das Zelt der Lampenmacher', {
  umriss: [[0, 0, 9, 7, 0, 'rund']], floor: [[G.path, 0, 0, 6.4, 5, 0.8, 0, 'rund'], [G.wood, 0, -4, 5, 1.8, 0.1]],
  tall: [['dune_tent', -5.6, -4.2, 0.4, 1.2, 0], ['glass_orbs', 5.4, -4.6, -0.4, 1.1, 0]], set: [['brass_lamp', -2.4, -6, 0, 1.15, 0], ['brass_lamp', 7.4, -1.6, 0, 1.15, 1], ['table', -7, 0.8, 1.2, 1, 1], ['urn', 6.4, 3.4, 0, 1.3], ['crate', -5, 4.6, 0.3, 1, 3]],
}));
