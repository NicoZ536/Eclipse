/**
 * Klänge des Landes im Morgen, bis eigene Aufnahmen da sind: alles aus vorhandenen Dateien, je mit passender Höhe.
 * Klangliste: docs/INHALTE.md, Abschnitt 6.
 */
import { ownName } from './stages';
import type { Sign } from './danger';
/** Name, dB, Mindestabstand in s, Rate */ type Fx = [name: string, db: number, every: number, rate?: number];
export const MORNING_FX: Record<string, Fx> = {
  // Licht und Schatten
  cloth_torn: ['ge_strap', 5, 0.1, 0.75], shutter_open: ['lever', 1, 0.15, 0.85], cover_closed: ['cloak_land', 5, 0.3, 0.7], laid_to_rest: ['soul_release', -7, 0.4, 0.85],
  // Gegner
  cloth_slam: ['cloak_land', 5, 0.15, 0.85], veil_torn: ['ge_strap', 6, 0.15, 0.9], shutter_slam: ['fg_slab', -3, 0.15, 1.25], shutter_lowered: ['harvest_wood', -1, 0.3, 0.75], moth_flutter: ['mt_cloth', 3, 0.2, 1.4], house_bell: ['pd_chime', 1, 0.3, 1.2],
  scarecrow_wakes: ['harvest_wood', 4, 0.5, 0.6], straw_slam: ['slam', -1, 0.12, 0.85], impact_crow: ['swing_light', 0, 0.12, 1.5],
  // Mechthild
  cloth_flap: ['swing_big', 1, 0.2, 0.6], weave_frays: ['ge_strap', 2, 0.6, 1.25],
  // Albrecht
  candle_slam: ['fg_ring', -2, 0.2, 0.9], keys_thrown: ['mb_chain_hit', 0, 0.3, 1.35], steward_kneels: ['shrine', 1, 1, 0.8], grief_burst: ['do_mirror_off', 1, 0.4, 0.75],
};
/** Beim Legen der Fläche: Name, Mindestabstand, dB, Rate */
export const MORNING_LAID: Record<string, [name: string, every: number, db: number, rate?: number]> = {
  daylight_pool: ['pt_light', 0.3, -4, 0.9], daylight_beam: ['pt_light', 0.3, -4, 1.1], /* hier wird gleich zugehängt */ shade_falling: ['mt_cloth', 0.6, 5, 0.65], curtain_pull: ['gate_veil_close', 0.6, -3, 0.75],
};
/** Beim Scharfwerden der Fläche: Name, Mindestabstand, dB, Rate */
export const MORNING_ZONE: Record<string, [name: string, every: number, db: number, rate?: number]> = {
  wing_dust: ['sp_smoke_burst', 0.15, -5, 1.35], wax_pool: ['imp_poison', 0.1, 1, 0.75], bell_tone: ['pd_chime', 0.1, 3, 0.8], straw_drop: ['slam', 0.12, -6, 1.2],
  thread_lane: ['swing_big', 0.12, 1, 1.15], floor_thread: ['co_trap_set', 0.2, -2, 1.2], thread_snap: ['by_sharp', 0.12, 5, 1.1], falling_cloth: ['slam', 0.12, -8, 0.7], cloth_gust: ['swing_big', 0.2, 0, 0.65],
  wax_run: ['imp_poison', 0.12, 1, 0.65], wax_drop: ['imp_poison', 0.1, 4, 0.6], carpet_run: ['swing_big', 0.3, 4, 0.5], keys_landing: ['hu_keys', 0.2, 4, 0.95], curtain_snap: ['swing_big', 0.3, 5, 0.6], blind_swing: ['swing_big', 0.15, 1, 0.75], grief_ring: ['imp_ice', 0.3, 5, 0.6],
};
/** Zustände am eigenen Helden: Name, dB, Rate */
export const MORNING_STATUS = { daylit: ['campfire_rest', -14, 1.25] } as const;
/** Zeichen der Fähigkeiten */
export const MORNING_SIGNS: Partial<Record<Sign, string>> = {
  dg_red: 'vk_smother ld_crush vs_slam al_slam', dg_blade: 'vk_grasp ld_shove nm_sting ks_pole bf_board vs_sweep me_sweep me_flap al_sweep al_thrust al_blind',
  dg_ground: 'ks_wax bf_chime me_lanes me_threads me_shroud al_rows al_wax al_keys al_grief', dg_shot: 'vs_crows me_shuttle', dg_magic: 'ks_smoke', dg_charge: 'nm_dive nm_dust', dg_pull: 'al_curtain', dg_call: 'bf_ring ks_snuff me_mend me_call al_close al_curfew al_staff',
};
/** Ansage beim Ausholen und Schlag beim Wirken; ein leerer Schlag heißt: Das übernimmt die Fläche, das Geschoss oder ein fx */
export const MORNING_CUES: Record<string, [say: string, hit: string]> = {
  me_sweep: ['do_breath', 'swing_big'], me_flap: ['do_breath', ''], me_shuttle: ['do_breath', 'foe_heave'], me_lanes: ['do_breath', 'sp_throw'], me_threads: ['do_breath', ''], me_shroud: ['do_breath', 'sp_throw'], me_mend: ['do_breath', ''], me_call: ['do_breath', 'do_mirror_on'],
  al_sweep: ['fg_draw', 'swing_big'], al_thrust: ['fg_draw', 'swing_big'], al_slam: ['fg_draw', ''], al_wax: ['fg_draw', ''], al_rows: ['fg_draw', ''], al_close: ['fg_draw', ''], al_curfew: ['fg_draw', 'fg_ring'], al_staff: ['fg_draw', 'pd_chime'], al_keys: ['fg_draw', ''], al_curtain: ['fg_draw', 'swing_big'], al_blind: ['fg_draw', 'swing_big'], al_grief: ['fg_draw', ''],
};
/** Wesen hinter dem Angriff */ export const MORNING_BEING: Record<string, string> = { veil_walker: 'lost', shutter_guard: 'knight', night_moth: 'beast', candle_snuffer: 'caster', bell_footman: 'caster', scarecrow: 'giant' };
/** Was ein Treffer trifft */ export const MORNING_MATERIAL: Record<string, string> = { veil_walker: 'mt_cloth', shutter_guard: 'mt_plate', night_moth: 'mt_hide', candle_snuffer: 'mt_cloth', bell_footman: 'mt_cloth', scarecrow: 'mt_straw', cloth_weaver: 'mt_cloth', house_steward: 'mt_cloth' };
const heard = (...fx: string[]) => [...new Set(fx.map((f) => ownName(f) ?? MORNING_FX[f]?.[0] ?? MORNING_ZONE[f]?.[0] ?? MORNING_LAID[f]?.[0] ?? f))];
/** Licht und Tücher klingen überall im Gebiet */ const LIGHT = ['cloth_torn', 'shutter_open', 'cover_closed', 'laid_to_rest', 'shade_falling', 'daylight_pool'];
/** Eigenheiten einzelner Gegner: was über Zeichen, Schlag und Laut hinaus bereitliegt */
export const MORNING_OWN: Record<string, string[]> = {
  veil_walker: heard(...LIGHT, 'cloth_slam', 'veil_torn', 'el_shield_pop', 'foe_shield_on'), shutter_guard: heard('shutter_slam', 'shutter_lowered', 'guard_hit'), night_moth: heard('moth_flutter', 'wing_dust'), candle_snuffer: heard('wax_pool', 'shade_falling'), bell_footman: heard('house_bell'), scarecrow: heard('scarecrow_wakes', 'straw_slam'),
};
export const STEWARD_EXTRA = heard(...LIGHT, 'candle_slam', 'keys_thrown', 'steward_kneels', 'grief_burst', 'wax_drop', 'carpet_run', 'curtain_pull', 'curtain_snap', 'blind_swing', 'house_bell'), WEAVER_EXTRA = heard(...LIGHT, 'cloth_flap', 'weave_frays', 'thread_lane', 'floor_thread', 'falling_cloth', 'cloth_gust', 'foe_heave', 'sp_throw');
