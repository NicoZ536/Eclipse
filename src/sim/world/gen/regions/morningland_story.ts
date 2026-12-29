/** Räume der fünf Schritte des letzten Kapitels und des Wegs zu Albrecht. Grundrisse unter denselben Kennungen und Raumzeichen in gen/sections/morningland.ts. */
import { G, S, SOLID, T, arch, blob, bowl, court, hero, lake, rim, room, scenes, set, square, type ValeLook } from './morningland_kit';
import { BELL, LANTERN, ALBRECHT } from './morningland_orte2';

import { TRAIL, LOOMS, WITNESS } from './morningland_orte1';

// Felder: Hier haben Verlorene übernachtet und morgens aufgeräumt
const shoes = set([G.moss, 2.8], ['straw_mat', -1.8, -1.8, 0.1], ['straw_mat', 0, -1.9, -0.05], ['straw_mat', 1.8, -1.8, 0.05], ['urn', 3, -1.4, 0, 0.7], ['lantern', -3.2, -1.2]);
const scythes = set([G.field, 3], ['weapon_rack', 0, -2.4, 0, 0.9], ['haystack', -2.6, -1.8, 0.4, 0.8], ['barrel', 2.4, -1.9], ['crate', 3, -0.9, 0.3, 0.8]);
const oldShelter = set([G.dirt, 3], ['tent', 0, -2, 0, 0.95], ['straw_mat', -2.4, -1, 0.5], ['log', 2.4, -1, 1.2, 0.8, 0], ['barrel', 3.4, -2]);
// Weberdorf: Garn, Tuch und noch mehr Tuch
const spinning = set([G.wood, 3], ['loom', 0, -2.2, 0, 0.9], ['urn', -2, -1.8], ['crate', 2, -1.8, 0.3, 0.8], ['garden_bench', -3.2, -0.8, 0.8, 0.8]);
const wool = set([G.dirt, 3], ['sacks', -1.6, -2, 0.3], ['sacks', 0, -2.3, 0.8, 0.9], ['cart', 2.2, -1.6, 0.6, 0.85], ['crate', -3.2, -0.9, 0.3, 0.8]);
const bolts = set([G.wood, 3], ['bookshelf', -1.4, -2.6, 0, 0.9], ['bookshelf', 1.2, -2.6, 0, 0.9], ['table', 0, -0.9, 0.05], ['crate', 3, -1.4, 0.4, 0.8]);
// Gesindehof
const stalls = set([G.dirt, 3.4], ['fence', -1.8, -1.4, 1.57], ['fence', 1.8, -1.4, 1.57], ['haystack', 0, -2.5, 0.3, 0.9], ['barrel', 3, -2], ['urn', -3, -1]);
const washday = set([G.tile, 3], ['bath_tub', -1.6, -1.9, 0.1], ['bath_tub', 1.2, -2.1, -0.1], ['cloth_line', 0, -3.1, 0], ['crate', 3, -1, 0.3, 0.8]);
const larder = set([G.tile, 3], ['bookshelf', 0, -2.6, 0, 0.9], ['barrel', -2, -2], ['flour_sacks', 2.2, -2, 0.2], ['urn', 3.2, -0.9], ['urn', -3.2, -0.9]);
const tack = set([G.wood, 3], ['weapon_rack', -1.4, -2.4, 0, 0.9], ['log', 1.6, -2, 0.1, 0.8, 0], ['cart', 3.2, -0.8, 1, 0.8], ['crate', -3, -0.9, 0.3, 0.8]);
// Kapelle
const hymn = set([G.tile, 3], ['lectern', 0, -2, 0], ['garden_bench', -2, -1.2, 0.2, 0.85], ['garden_bench', 2, -1.2, -0.2, 0.85], ['candles', 3.2, -2.2]);
const millrace = set([G.stone, 3], ['millstone', -1.4, -2, 0.3], ['barrel', 1.2, -2.3], ['flour_sacks', 2.6, -1.8, 0.4, 0.9], ['fence', 0, -3.2, 0]);
// Weg der Laternen
const lamps = set([G.path, 2.8], ['lantern', -1.4, -2], ['lantern', 1.4, -2], ['garden_bench', 0, -2.4, 0], ['flower_bed', 0, -0.9, 0, 0.7]);
const waited = set([G.moss, 3], ['garden_bench', -1.4, -1.8, 0.1], ['garden_bench', 1.4, -1.8, -0.1], ['straw_mat', 0, -0.4, 0.2], ['urn', 3, -1.2, 0, 0.8]);
// Garten des Sommerhauses
const toyCorner = set([G.path, 3], ['swing', 0, -2.4, 0, 0.9], ['blocks', -2.2, -1, 0.4, 0.8], ['garden_bench', 2.6, -1.2, -0.5, 0.85], ['flower_bed', -3.2, -2.2, 0.4, 0.8]);
const lemon = set([G.tile, 3], ['urn', -2.2, -1.8], ['apple_tree', 0, -2.4, 0, 0.7], ['urn', 2.2, -1.8], ['garden_bench', 0, -0.6, 0, 0.85]);

export const STORY: Record<string, ValeLook> = {
  /* morningland_orte1 */ morning_trail: TRAIL,
  /* morningland_orte1 */ morning_looms: LOOMS,
  /* morningland_orte1 */ morning_witness: WITNESS,
  /* morningland_orte2 */ morning_bell: BELL,
  /* morningland_orte2 */ morning_lantern: LANTERN,
  /* morningland_orte2 */ morning_albrecht: ALBRECHT,
};
