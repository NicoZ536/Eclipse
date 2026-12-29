/**
 * Klänge des Jagdbretts (Hauptleute und Soldaten), bis eigene Aufnahmen da sind: alles aus vorhandenen Dateien, je mit passender Höhe.
 * Klangliste: docs/INHALTE.md, Abschnitt 6.
 */
import { KETTLE, ownName } from './stages';
import type { CaptainId } from '../contracts/ids';
import type { Sign } from './danger';
/** Name, dB, Mindestabstand in s, Rate */ type Fx = [name: string, db: number, every: number, rate?: number];
export const HUNT_FX: Record<string, Fx> = {
  // Ablauf der Jagd
  track_read: ['lore_read', 0, 0.5], captain_flee: ['hs_leap', 2, 0.5, 0.9], chain_link: ['chain_break', 2, 0.5, 0.8], bandage_beam: ['ge_strap', -3, 0.4, 1.2],
  // Soldaten
  drum_beat: ['so_drum', -5, 0.4, 1.2], drum_wave: ['so_drum', 3, 0.3, 0.75], raise_broken: ['do_whip', -4, 0.3, 1.3], raise_up: ['revive', -6, 0.4, 0.9], hound_heel: ['en_beast_attack', -3, 0.3],
  // Rurik und Gerlind
  leash_crack: ['do_whip', 1, 0.15], leash_fan: ['do_whip', -1, 0.1, 1.2], hound_whistle: ['sig_ravens', 2, 0.6, 1.5], hound_mourn: ['hs_hurt', -2, 0.6, 0.8],
  banner_plant: ['gu_banner', 1, 0.4, 0.9], banner_sweep: ['swing_big', 1, 0.2, 0.75], banner_back: ['ge_strap', 3, 0.4], banner_fall: ['cloak_land', 5, 0.5, 0.7], pennant_throw: ['sp_throw', 0, 0.15, 0.85],
  // Baldur
  gate_clang: ['guard_hit', -4, 0.15, 0.8], gate_slam: ['fg_slab', 0, 0.3, 1.1], gate_swing: ['swing_big', 1, 0.2, 0.7], gate_stuck: ['guard_break', 1, 0.5, 0.8],
  // Tjark: der Takt selbst steht in foes.ts (kettle_beat), er muss immer zu hören sein
  kettle_boom: ['wk_quake', 0, 0.4], kettle_hit: ['pd_chime', 0, 0.2], kettle_broken: ['expose_in', 1, 0.5],
  // Imke
  anchor_throw: ['mb_hook_throw', 1, 0.3, 0.8], anchor_haul: ['mb_chain_hit', 0, 0.3, 0.9], ferry_fall: ['hs_skid', 3, 0.5, 0.9],
  // Veit
  ether_throw: ['sp_throw', -2, 0.2], flask_set: ['ge_tap', 4, 0.1, 1.3], flask_heal: ['foe_heal', -8, 0.8], flask_break: ['break_urn', 3, 0.2, 1.3], flask_gulp: ['potion', 2, 0.4, 0.8], flask_empty: ['well_drop', -4, 0.4],
  // Alma
  barrel_toss: ['foe_heave', -1, 0.2, 1.1], barrel_knock: ['break_barrel', -5, 0.15, 1.3], powder_blast: ['ex_small', 4, 0.1, 0.85], powder_backfire: ['ex_small', 6, 0.3, 0.7], powder_hop: ['ex_small', 0, 0.3, 1.2],
  // Bodo
  shackle_throw: ['mb_hook_throw', 1, 0.3], chain_strain: ['mb_chain_hit', -5, 0.5, 1.2], chain_trip: ['bd_heavy', 5, 0.4, 0.8], shackle_break: ['chain_break', 1, 0.4, 1.2], bodo_haul: ['mb_chain_hit', 1, 0.3, 0.8], chain_stomp: ['slam', 1, 0.2, 0.8],
  // Selma
  /* Pfahlreihe der Soldaten: Holz */ stakes_hit: ['break_object', -7, 0.2, 1.25], stakes_break: ['break_barrel', 0, 0.2, 0.85], /* Faden, an dem ein Gefallener aufsteht */ raise_thread: ['foe_heal', -6, 0.7, 0.8],
  gabion_drop: ['harvest_stone', 0, 0.15, 0.8], gabion_hit: ['wall_crumble', -4, 0.2, 1.2], gabion_break: ['wall_crumble', 1, 0.2], scope_glint: ['by_magic', 4, 0.4, 1.4], tower_shot: ['pj_bow', 5, 0.2, 0.6], reload_start: ['lever', 1, 0.5],
  // Hanno
  mirror_split: ['do_mirror_on', 0, 0.5, 1.1], mirror_shatter: ['mirror_break', 1, 0.2], mirror_crack: ['mirror_break', -6, 0.2, 1.3], mirror_fade: ['do_mirror_off', -6, 0.4, 1.2], twin_found: ['expose_in', 2, 0.5], mirror_step: ['foe_blink', 1, 0.3, 1.1],
  // Ottmar
  fur_on: ['cloak_land', 4, 0.4, 0.8], fur_off: ['ge_strap', 5, 0.3, 0.8], fur_puff: ['mt_cloth', 3, 0.15, 0.8], quarter_shiver: ['do_gasp', -2, 0.8, 0.7], ladle_slam: ['slam', -2, 0.2, 1.2], belly_flop: ['slam', 3, 0.3, 0.7], stores_toss: ['sp_throw', 0, 0.12, 0.7],
};
/** Der Takt des Trommlers: Schlag 1 bis 3 gleich, der vierte tief und laut. Name, dB, Rate */
export const kettleBeat = (nth: number): [name: string, db: number, rate: number] => (nth >= 4 ? [KETTLE[1], 0, 1] : [KETTLE[0], 0, 0.94 + nth * 0.05]);
/** Beim Legen der Fläche: Name, Mindestabstand, dB, Rate */
export const HUNT_LAID: Record<string, [name: string, every: number, db: number, rate?: number]> = { field_dressing: ['ge_strap', 0.4, 0, 1.1], stakes: ['harvest_wood', 0.3, -2, 0.9], reload_crank: ['lever', 0.8, -3, 1.3] };
/** Zeichen der Fähigkeiten */
export const HUNT_SIGNS: Partial<Record<Sign, string>> = {
  dg_red: 'gl_plant sapper_hammer kn_stomp ot_ladle bd_gate vt_saw',
  dg_blade: 'pike_lunge pike_shaft pike_thrust shield_edge shield_shove xbow_kick drum_boom medic_knife hook_lash sapper_spade hound_heel hound_snap ap_poke kn_swing tw_butt ha_lunge ha_bow ha_feint ot_keys rk_leash rk_three tj_mallet im_pole im_sweep im_anchor gl_pole gl_wave gl_sabre bd_bash bd_swing vt_scalpel',
  dg_ground: 'gl_pennant gl_vault tj_roll tj_march im_tide vt_ether ap_barrel ap_crackers ap_fuse ap_roll kn_lash ot_belly ot_stores sapper_stakes tw_baskets',
  dg_shot: 'bd_planks tj_throw vt_syringe tw_aim tw_snap tw_volley xbow_bolt', dg_magic: 'ha_shards ha_swap', dg_pull: 'rk_snare kn_shackle kn_haul im_haul hook_throw',
  dg_charge: 'rk_run bd_ram bd_shove tj_belly im_glide kn_charge ot_tumble', dg_fuse: 'ap_hop', dg_call: 'rk_whistle rk_fetch vt_flasks ha_split drum_march medic_raise medic_salve',
};
/** Ohne Angriff, also ohne Zeichen */ export const HUNT_CALM = ['vt_step', 'tw_shift', 'ot_dress', 'xbow_reload'];
/** Ansage beim Ausholen und Schlag beim Wirken; ein leerer Schlag heißt: Das übernimmt die Fläche, das Geschoss oder ein fx */
export const HUNT_CUES: Record<string, [say: string, hit: string]> = {
  rk_leash: ['hs_breath', ''], rk_three: ['hs_breath', ''], rk_whistle: ['hs_breath', ''], rk_fetch: ['hs_breath', 'en_beast_attack'], rk_snare: ['hs_breath', ''], rk_run: ['hs_breath', 'ab_hs_charge'],
  gl_pole: ['fg_draw', 'swing_big'], gl_wave: ['fg_draw', ''], gl_plant: ['fg_draw', 'slam'], gl_sabre: ['fg_draw', 'swing_light'], gl_pennant: ['fg_draw', ''], gl_vault: ['fg_draw', 'at_leap_up'],
  bd_bash: ['at_lift', 'swing_big'], bd_gate: ['at_lift', ''], bd_ram: ['at_lift', 'ab_hs_charge'], bd_shove: ['at_lift', 'ab_hs_charge'], bd_swing: ['at_lift', ''], bd_planks: ['at_lift', 'swing_big'],
  tj_mallet: ['at_breath', 'swing_big'], tj_belly: ['at_breath', 'swing_big'], tj_roll: ['at_breath', 'so_drum'], tj_throw: ['at_breath', 'swing_big'], tj_march: ['at_breath', 'so_drum'],
  im_pole: ['do_breath', 'swing_big'], im_sweep: ['do_breath', 'swing_big'], im_anchor: ['do_breath', ''], im_haul: ['do_breath', ''], im_glide: ['do_breath', 'hs_skid'], im_tide: ['do_breath', 'flood_burst'],
  vt_scalpel: ['fg_draw', 'swing_light'], vt_saw: ['fg_draw', 'swing_big'], vt_syringe: ['fg_draw', ''], vt_ether: ['fg_draw', ''], vt_flasks: ['fg_draw', ''], vt_step: ['', 'foe_blink'],
  ap_poke: ['do_gasp', 'swing_light'], ap_barrel: ['do_gasp', 'foe_heave'], ap_crackers: ['do_gasp', 'sp_throw'], ap_fuse: ['do_gasp', 'steam_hiss'], ap_hop: ['do_gasp', ''], ap_roll: ['do_gasp', 'foe_heave'],
  kn_swing: ['at_lift', 'mb_chain_hit'], kn_lash: ['at_lift', 'mb_chain_hit'], kn_shackle: ['at_lift', ''], kn_haul: ['at_lift', ''], kn_charge: ['at_lift', 'ab_hs_charge'], kn_stomp: ['at_lift', ''],
  tw_aim: ['fg_draw', ''], tw_snap: ['fg_draw', ''], tw_volley: ['fg_draw', ''], tw_butt: ['fg_draw', 'swing_big'], tw_shift: ['', 'at_leap_up'], tw_baskets: ['fg_draw', 'foe_heave'],
  ha_lunge: ['fg_draw', 'swing_light'], ha_bow: ['fg_draw', 'swing_big'], ha_shards: ['fg_draw', ''], ha_split: ['fg_draw', ''], ha_feint: ['fg_draw', 'swing_light'], ha_swap: ['fg_draw', ''],
  ot_keys: ['at_breath', 'mb_chain_hit'], ot_ladle: ['at_breath', ''], ot_belly: ['at_breath', 'at_leap_up'], ot_stores: ['at_breath', 'sp_throw'], ot_tumble: ['at_breath', 'hs_skid'], ot_dress: ['', 'cloak_land'],
};
const heard = (...fx: string[]) => [...new Set(fx.map((f) => ownName(f) ?? HUNT_FX[f]?.[0] ?? HUNT_LAID[f]?.[0] ?? f))];
/** Was zu jedem Hauptmann vor dem Kampf bereitliegen soll */
export const CAPTAIN_EXTRA: Record<CaptainId, string[]> = {
  cap_houndmaster: heard('leash_crack', 'hound_whistle', 'hound_mourn', 'co_trap_snap'), cap_banner: heard('banner_plant', 'banner_sweep', 'banner_fall', 'banner_back', 'at_land'),
  cap_shield: heard('gate_clang', 'gate_slam', 'gate_swing', 'gate_stuck', 'ab_hs_charge'), cap_drummer: heard('drum_beat', 'kettle_boom', 'kettle_hit', 'kettle_broken'),
  cap_ferryman: heard('anchor_throw', 'anchor_haul', 'ferry_fall', 'step_water'), cap_surgeon: heard('flask_set', 'flask_heal', 'flask_break', 'flask_gulp', 'ether_throw', 'pool_poison'),
  cap_powder: heard('barrel_toss', 'barrel_knock', 'powder_blast', 'sh_snare_set'), cap_chainer: heard('shackle_throw', 'chain_strain', 'chain_trip', 'shackle_break', 'chain_stomp', 'ab_hs_charge'),
  cap_watcher: heard('gabion_drop', 'gabion_hit', 'scope_glint', 'tower_shot', 'reload_start'), cap_twins: heard('mirror_split', 'mirror_shatter', 'mirror_fade', 'twin_found', 'mirror_step'),
  cap_quarter: heard('fur_on', 'fur_off', 'fur_puff', 'quarter_shiver', 'belly_flop', 'stores_toss', 'at_land'),
};
