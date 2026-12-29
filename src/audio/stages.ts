/**
 * Eigene Klänge der Etappen 1 bis 8. Die Zweige der Etappen kommen mit Leihgaben (winter.ts, hunts.ts, light.ts, chain.ts, sea.ts, undercity.ts, morning.ts); was dort nicht passte,
 * etwa ein Rabe als Nebelhorn, hat hier einen eigenen Klang. Ersetzt wird nur, was es in den Tabellen schon gibt: Ohne die Etappe ändert sich nichts, mit ihr greift es von selbst.
 * Umgebung (`bed_*`, `sc_*`) geht über den Dateinamen vor. Liste und Handgriffe: docs/befunde/klang-etappen.md.
 */
import { GROUND } from '../contracts/ids';
/** Klang, dB, Rate */ export type Own = readonly [name: string, db?: number, rate?: number];
/** Effekte (FOE_FX, WORLD_FX) */
export const STAGE_FX: Record<string, Own> = {
  blizzard: ['fr_storm'], bowl_lit: ['fr_bowl_on'], bowl_out: ['fr_bowl_off'], snow_burst: ['fr_snowfall'], snow_load: ['fr_snowfall', -3, 0.85], thaw: ['td_thaw'], bell_strike: ['bell_tower'],
  clapper_slam: ['bell_knock'], mill_brake: ['mill_grind', 0, 1.2], hound_whistle: ['hu_whistle'], reload_start: ['hu_crank'], drum_beat: ['hu_kettle', 0, 1.15], drum_wave: ['hu_kettle_low', 0, 1.1], kettle_boom: ['hu_kettle_low', -5],
  mirror_ping: ['li_ping'], mirror_catch: ['li_ping', 0, 0.84], light_lane: ['li_ping', -5, 0.8], tower_turn: ['li_turn'], lens_open: ['li_turn', 2, 0.85], crank_turn: ['li_crank'], mirror_turn: ['li_crank', -1, 1.15],
  home_bell: ['bell_tower', -8, 1.2], chain_rattle: ['ch_rattle'], chain_yank: ['ch_yank'], link_break: ['ch_free'], bolt_loose: ['ch_bolt'], bolt_tight: ['ch_bolt', -4, 0.9], fix_spark: ['ch_anvil_hi'],
  anvil_strike: ['ch_anvil_lo'], ebb_horn: ['sea_horn_ebb'], flood_horn: ['sea_horn_flood'], bell_ring: ['sea_bell'], house_bell: ['mo_bell'], bell_swing: ['sea_bell', -8, 1.2], bell_toll: ['sea_bell_low'], gull_cry: ['sea_gull'],
  hull_break: ['sea_hull', 0, 0.9], boat_hit: ['sea_hull', 6], boat_lands: ['sea_hull', -7, 1.15], signal_lit: ['sea_fire'], chime_ring: ['un_chime'], dirt_burst: ['un_dig'], door_slam: ['un_door'],
  cloth_torn: ['mo_tear'], veil_torn: ['mo_tear', 1, 1.1], shutter_open: ['mo_shutter'], shutter_slam: ['mo_shutter', 0, 0.85], shutter_lowered: ['mo_shutter', -4, 0.7], keys_thrown: ['hu_keys'],
  /* Handglocke im Geleit: klein, bei jedem dritten Schritt */ hand_bell: ['un_chime', -9, 1.35], /* Dolle und Wasser statt eines Schritts */ boat_push: ['sea_oar', 3, 0.85], /* Planken statt Mauerwerk */ deck_tilt: ['sea_hull', -5, 0.75],
};
/** Flächen, die einschlagen (ZONE_SOUND) */
export const STAGE_ZONE: Record<string, Own> = { bell_toll: ['bell_tower', 2], sound_ring: ['sea_bell', -4], sound_burst: ['sea_bell', -4, 1.15], crowd_run: ['un_crowd'], gavel_fall: ['un_gavel'], lock_snap: ['un_lock'], bell_tone: ['mo_bell'] };
/** Flächen, die daliegen (LAID) */
export const STAGE_LAID: Record<string, Own> = { mill_turn: ['mill_grind', 1], reload_crank: ['hu_crank', -4, 1.1], earth_mound: ['un_dig', -5, 1.1], daylight_pool: ['mo_light'], daylight_beam: ['mo_light', 0, 1.1] };
/** Schlag einer Fähigkeit (BOSS_CUES, zweiter Platz) */
export const STAGE_HIT: Record<string, string> = { ot_keys: 'hu_keys', os_keys: 'hu_keys', os_gavel: 'un_gavel', wz_bell: 'un_chime', wz_toll: 'un_chime', wz_shout: 'un_chime', wz_proclaim: 'un_chime', fr_notes: 'sea_bell', al_curfew: 'mo_bell', al_staff: 'mo_bell' };
/** Böden, die mit der Frostkrone kommen */ const STAGE_STEP: Record<string, string> = { snow: 'step_snow', ice: 'step_ice' };
/** Für zwei Stellen im Code der Etappen, die ihren Klang selbst nennen: Pauke des Trommlers (Schlag 1 bis 3, Schlag 4) und Riemenschlag */
export const KETTLE = ['hu_kettle', 'hu_kettle_low'] as const, OAR = 'sea_oar';

/** Umgebung: nah, mittel, fern. standIns.ts leiht nur, was hier nicht schon liegt. */
export const STAGE_AIR: Record<string, [near: string, mid: string, far: string]> = {
  frostcrown: ['sc_frostcrown_near', 'sc_frostcrown_mid', 'sc_frostcrown_far'], lightsands: ['sc_lightsands_near', 'sc_lightsands_mid', 'sc_lightsands_far'], skychain: ['sc_skychain_near', 'sc_skychain_mid', 'sc_skychain_far'], mistsea: ['sc_mistsea_near', 'sc_mistsea_mid', 'sc_mistsea_far'], undercity: ['sc_undercity_near', 'sc_undercity_mid', 'sc_undercity_far'], morningland: ['sc_morningland_near', 'sc_morningland_mid', 'sc_morningland_far'],
};

/** Wer braucht was? Gebiet, Boss oder Gegner -> Klänge, die mit ihm geladen werden */
const NEEDS: Record<string, string> = {
  frostcrown: 'fr_storm fr_bowl_on fr_bowl_off fr_snowfall td_thaw', frost_nurse: 'fr_storm fr_snowfall', snow_warden: 'fr_snowfall fr_storm', mill_warden: 'td_thaw mill_grind', belfry_warden: 'td_thaw bell_tower bell_knock', boat_warden: 'td_thaw td_reel', kiln_warden: 'td_bellows',
  sol_drum: 'hu_kettle hu_kettle_low', sol_crossbow: 'hu_crank', snow_lurker: 'fr_snowfall', glacier: 'fr_snowfall', cap_drummer: 'hu_kettle hu_kettle_low', cap_houndmaster: 'hu_whistle', cap_watcher: 'hu_crank', cap_quarter: 'hu_keys',
  lightsands: 'li_ping li_turn li_crank', light_keeper: 'li_ping li_turn', mirror_bearer: 'li_ping', skychain: 'ch_rattle ch_yank ch_free ch_bolt ch_anvil_hi', chain_daughter: 'ch_rattle ch_yank ch_free ch_bolt ch_anvil_hi ch_anvil_lo', chain_father: 'ch_rattle ch_yank ch_free ch_bolt ch_anvil_hi ch_anvil_lo',
  mistsea: 'sea_horn_ebb sea_horn_flood sea_hull sea_fire sea_oar sea_barrels', anchor_hauler: 'ch_yank', fleet_captain: 'un_crowd sea_barrels sea_hull', fog_ringer: 'sea_bell sea_bell_low', wreck_bosun: 'sea_hull', storm_gull: 'sea_gull',
  undercity: 'un_chime', tunnel_digger: 'un_dig', beam_carrier: 'un_dig', bell_bearer: 'un_chime', councilman: 'un_chime un_crowd un_gavel un_lock un_door hu_keys', town_crier: 'un_chime',
  morningland: 'mo_tear mo_shutter mo_light', shutter_guard: 'mo_shutter', bell_footman: 'mo_bell', house_steward: 'mo_tear mo_shutter mo_light mo_bell hu_keys', cloth_weaver: 'mo_tear mo_shutter mo_light',
};
/** Schritte auf Schnee und Eis, sobald es solche Böden gibt; Karten mischen Böden, darum überall */ export const stageSteps = (): string[] => Object.entries(STAGE_STEP).flatMap(([g, n]) => (g in GROUND ? [n] : []));
export const stageSounds = (id: string): string[] => NEEDS[id]?.split(' ') ?? [];
/** Alle, die jemandem mitgegeben werden */ export const STAGE_NEEDED = new Set([...Object.values(STAGE_STEP), ...Object.values(NEEDS).flatMap((l) => l.split(' '))]);

/** Eigener Klang zu einem Effekt oder einer Fläche, für die Ladelisten der Etappen */ export const ownName = (k: string): string | undefined => (STAGE_FX[k] ?? STAGE_ZONE[k] ?? STAGE_LAID[k])?.[0];
/** Setzt die eigenen Klänge in eine Tabelle aus Tupeln [Klang, dB, X, Rate]; X bleibt, wie die Etappe es bestimmt. */
export function ownFx<T extends [string, number, unknown?, number?]>(table: Record<string, T>, own: Record<string, Own> = STAGE_FX) { for (const [k, [name, db = 0, rate = 1]] of Object.entries(own)) { const t = table[k]; if (t) { t[0] = name; t[1] = db; t[3] = rate; } } }
export function ownZones(table: Record<string, { name: string; db?: number; rate?: number }>, own: Record<string, Own>) { for (const [k, [name, db = 0, rate = 1]] of Object.entries(own)) if (table[k]) table[k] = { ...table[k], name, db, rate }; }
export function ownHits(table: Record<string, [say: string, hit: string]>) { for (const [k, hit] of Object.entries(STAGE_HIT)) if (table[k]) table[k] = [table[k][0], hit]; }
export function ownSteps(table: Record<number, string>) { for (const [ground, name] of Object.entries(STAGE_STEP)) { const g = (GROUND as Record<string, number>)[ground]; if (g !== undefined && g in table) table[g] = name; } }
