/** Räume der freien Aufträge des letzten Kapitels und des Wunschs. Grundrisse unter denselben Kennungen und Raumzeichen in gen/sections/morningland.ts. */
import { G, S, SOLID, T, arch, blob, bowl, court, hero, lake, rim, room, scenes, set, square, type RoomCtx, type ValeLook } from './morningland_kit';
import { BEACON, BELLS, NAMES, NAP } from './morningland_orte4';
import { SCARECROW, APPLES, DARK, SLEEPLESS } from './morningland_orte3';

const lay = (x: RoomCtx) => x.exits[0]! + Math.PI / 2;
// Vogelscheuche
const lostHat = set([G.field, 3], ['banner_torn', 0, -2], ['haystack', -2.2, -1.8, 0.3, 0.7], ['straw_mat', 1.4, -1.2, 0.7], ['fence', 3, -2, -0.3]);
const crowsNest = set([G.dirt, 3], ['tree_dead', 0, -2.6], ['bones', 1.8, -1.2, 0.5, 0.7], ['fence', -2.4, -2, 0.2], ['rock', 3, -1.8]);
// Obstwiesen
const ladder = set([G.grass, 3], ['apple_tree', 0, -2.6, 0, 1.1], ['crate', -1.8, -1.4, 0.2], ['crate', 1.9, -1.5, 0.5, 0.8], ['barrel', 3, -0.8, 0, 0.9]);
const jam = set([G.stone, 3], ['hearth', 0, -2.6, 0, 0.8], ['urn', -1.8, -2], ['urn', -2.6, -1.4, 0, 0.8], ['table', 2.2, -1.6, -0.2, 0.9]);
// Senke
const hollow = set([G.corrupted, 3], ['tree_dead', -1.2, -2.4], ['gravestone', 1.4, -1.8, 0.2], ['bones', 0, -0.8, 0.6, 0.8], ['rock', 3, -1, 0.4]);
const blownOut = set([G.dirt, 3], ['lantern', -1.6, -2], ['lantern', 0, -2.3], ['lantern', 1.6, -2], ['garden_bench', 0, -0.8, 0, 0.85], ['urn', 3.2, -1.2]);
// Schlafwiese
const hammock = set([G.moss, 3], ['laundry', 0, -2, 0], ['straw_mat', -2.2, -0.8, 0.4], ['flower_bed', 2.4, -1.2, -0.3, 0.8], ['urn', 3.4, -2]);
const wakeful = set([G.dirt, 3], ['campfire', 0, -1.4], ['log', -2, -1.8, 0.5, 0.75, 0], ['log', 2, -1.8, -0.5, 0.75, 0], ['urn', 0, -2.8, 0, 0.8]);
const shackle = set([G.stone, 3], ['chain_link', 0, -2.2, 0.4, 0.8], ['log', -2.4, -1.4, 0.3, 0.8, 0], ['rock', 2.6, -1.8, 0.5], ['crate', 2.2, -0.6, 0.3, 0.8]);
// Hügel
const logging = set([G.dirt, 3.2], ['log', -1.6, -2, 0.1, 0.9, 0], ['log', -1.5, -1, 0.05, 0.9, 0], ['firewood', 1.6, -2.2, 0.2], ['stump', 3, -0.8], ['cart', -3.4, -0.4, 1, 0.8]);
const outlook = set([G.stone, 3], ['garden_bench', 0, -2, 0], ['telescope', 2.2, -1.8, -0.4, 0.8], ['lantern', -2, -1.8], ['rock', -3.2, -0.8]);
// Säle der Diener
const cutlery = set([G.tile, 3], ['long_table', 0, -2, 0, 0.9], ['urn', -2.6, -1.4], ['candles', 2.6, -1.6], ['crate', 3.4, -0.6, 0.2, 0.8]);
const servantBeds = set([G.wood, 3], ['bunk', -1.6, -2.2, 0], ['bunk', 1.4, -2.2, 0], ['crate', 3.2, -1, 0.3, 0.8], ['candles', 0, -0.7, 0, 0.8]);
const cloakroom = set([G.wood, 3], ['pelt_rack', -1.4, -2.3, 0], ['cloth_line', 1.6, -2.4, 0, 0.85], ['garden_bench', 0, -0.8, 0, 0.85], ['urn', -3.2, -1]);
// Neue Namen
const chisel = set([G.stone, 3], ['gravestone', -1.6, -2, 0.1, 1.1], ['table', 1.4, -1.8, -0.1, 0.85], ['rubble', 3, -1, 0.4, 0.7], ['stump', 0, -0.6, 0, 0.7]);
const wreaths = set([G.moss, 3], ['flower_bed', -1.8, -2, 0.1, 0.85], ['flower_bed', 1.8, -2, -0.1, 0.85], ['candles', 0, -1.6], ['garden_bench', 0, -3, 0, 0.9]);
// Park
const softest = set([G.moss, 3], ['haystack', -1.8, -2, 0.2, 0.8], ['straw_mat', 0.4, -1.4, 0.1, 1.2], ['flower_bed', 2.4, -2, -0.2, 0.8], ['lantern', -3.2, -1]);
const picnic = set([G.grass, 3], ['fur_rug', 0, -1.4, 0.1, 1.1], ['urn', -1.8, -1.6, 0, 0.8], ['crate', 1.8, -1.8, 0.3, 0.7], ['apple_tree', 0, -3.2, 0, 0.9]);

export const FREE: Record<string, ValeLook> = {
  /* morningland_orte3 */ morning_scarecrow: SCARECROW,
  /* morningland_orte3 */ morning_apples: APPLES,
  /* morningland_orte3 */ morning_dark: DARK,
  /* morningland_orte3 */ morning_sleepless: SLEEPLESS,
  /* morningland_orte4 */ morning_beacon: BEACON,
  /* morningland_orte4 */ morning_bells: BELLS,
  /* morningland_orte4 */ morning_names: NAMES,
  /* morningland_orte4 */ morning_nap: NAP,
};
