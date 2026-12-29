/**
 * Klänge des Nebelmeers, bis eigene Aufnahmen da sind: alles aus vorhandenen Dateien, je mit passender Höhe.
 * Klangliste: docs/INHALTE.md, Abschnitt 6.
 */
import { OAR, ownName } from './stages';
import type { Sign } from './danger';
import { PRIO, type Desk, type Scene } from './desk';
/** Name, dB, Mindestabstand in s, Rate */ type Fx = [name: string, db: number, every: number, rate?: number];
/** Name, Mindestabstand, dB, Rate */ type Laid = [name: string, every: number, db: number, rate?: number];

export const SEA_FX: Record<string, Fx> = {
  // Boot und Gezeiten
  boat_push: ['step_water', 9, 0.5, 0.7], boat_lands: ['break_barrel', -4, 0.5, 0.75], boat_hit: ['wall_crash', -3, 0.4, 0.9], boat_sinks: ['flood_burst', 1, 1, 0.7],
  ebb_horn: ['sig_ravens', 4, 4, 0.55], flood_horn: ['sig_ravens', 6, 4, 0.42], washed: ['step_water', 9, 0.4, 0.65], sea_back: ['boss_drowned_oracle_tide', -4, 1, 0.75], salvage: ['harvest_pearl', 2, 0.2, 0.85], signal_lit: ['campfire_rest', 5, 1, 0.8],
  // Gegner
  shell_clang: ['guard_hit', -3, 0.15, 0.7], lure_throw: ['sp_throw', -2, 0.2, 0.85], lure_flare: ['co_trap_snap', 0, 0.3, 0.9], gull_cry: ['sig_ravens', 1, 0.6, 1.35], eel_burst: ['flood_burst', -3, 0.3, 1.2],
  // Sönke und Gesche
  mud_stuck: ['do_gurgle', 3, 0.6, 0.8], bell_ring: ['fg_ring', 0, 0.25, 0.9], bell_swing: ['fg_ring', -8, 0.4, 1.3], bell_toll: ['fg_ring', 4, 0.8, 0.6],
  // Harm und Runa
  hull_wash: ['flood_burst', -3, 0.6, 0.85], hull_break: ['break_barrel', 3, 0.3, 0.7], splinter_hail: ['break_object', 3, 0.3, 0.8], broadside: ['ex_small', 4, 0.3, 0.7], fireflies: ['foe_shield_on', -9, 1.2, 1.6], fog_beam: ['foe_shield_on', -4, 0.4, 1.2], deck_tilt: ['wall_crumble', 2, 1, 0.65], fog_step: ['foe_blink', -2, 0.3, 0.8],
};
/** Beim Legen der Fläche */ export const SEA_LAID: Record<string, Laid> = { sea_back: ['do_gurgle', 1, 2, 0.7], sound_lee: ['co_ward', 0.8, -5] };
/** Beim Einschlag der Fläche */
export const SEA_HIT: Record<string, Laid> = {
  anchor_fall: ['at_land', 0.15, 0, 0.9], anchor_drag: ['ch_yank', 0.3, 3, 0.9], /* viele Stiefel, keine Hufe */ boarding_rush: ['un_crowd', 0.4, -2, 1.1], cannon_fall: ['ex_small', 0.08, 2, 0.8], barrel_run: ['sea_barrels', 0.3, 0],
  /* Holz, kein Mauerwerk */ mast_fall: ['sea_hull', 0.2, 9, 0.7], net_row: ['slam', 0.15, -5, 1.2], lure_snap: ['co_trap_snap', 0.2, 0, 0.9], sound_burst: ['fg_ring', 0.15, -4, 1.15], sound_crack: ['fg_slab', 0.18, -1], sound_ring: ['fg_ring', 0.25, -4, 0.95],
};
export const SEA_LOOP: Record<string, string> = { whirlpool: 'wk_pull_loop', fog_song: 'wk_pull_loop', sea_lure: 'wk_pull_loop' };
/** Zeichen der Gefahr je Fähigkeit */
export const SEA_SIGNS: Partial<Record<Sign, string>> = {
  dg_red: 'ah_slam fr_drop wb_split fc_fogstep ee_burst', dg_blade: 'ws_slash sc_pinch sc_slam sg_peck ah_sweep lf_whip ee_bite nm_hook nm_swing fr_swing wb_chop fc_saber fc_lunge',
  dg_ground: 'ah_throw lf_cast nm_net nm_rows fr_rings fr_echo wb_masts fc_salvo fc_board', dg_shot: 'wb_hail', dg_magic: 'fs_wisp fr_notes', dg_charge: 'sc_scuttle sg_dive nm_drag wb_ram', dg_pull: 'ws_hook ah_drag fs_song', dg_call: 'sg_cry fs_veil wb_crew fc_crew',
};
/** Ohne Angriff oder mit eigener Ansage, also ohne Zeichen */ export const SEA_CALM = ['lf_slip', 'ee_dive', 'fr_toll', 'fc_tilt'];
/** Ansage beim Ausholen und Schlag beim Wirken; leer heißt: Das übernimmt die Fläche, das Geschoss oder ein fx */
export const SEA_CUES: Record<string, [say: string, hit: string]> = {
  nm_hook: ['at_breath', 'swing_big'], nm_swing: ['at_breath', 'swing_big'], nm_net: ['at_breath', 'swing_light'], nm_drag: ['at_breath', 'hs_skid'], nm_rows: ['at_breath', 'mb_chain_hit'],
  fr_swing: ['do_breath', 'swing_big'], fr_drop: ['do_breath', 'slam'], fr_rings: ['do_breath', ''], fr_notes: ['do_breath', 'fg_ring'], fr_toll: ['do_breath', ''], fr_echo: ['do_breath', ''],
  wb_chop: ['at_lift', 'swing_big'], wb_split: ['at_lift', 'slam'], wb_ram: ['at_lift', 'ab_hs_charge'], wb_hail: ['at_lift', ''], wb_masts: ['at_lift', 'wall_crash'], wb_crew: ['at_lift', 'hs_call2'],
  fc_saber: ['fg_draw', 'swing_light'], fc_lunge: ['fg_draw', 'swing_big'], fc_salvo: ['fg_draw', ''], fc_board: ['fg_draw', ''], fc_tilt: ['fg_draw', ''], fc_crew: ['fg_draw', 'hs_call2'], fc_fogstep: ['fg_draw', 'swing_big'],
};
/** Wesen hinter dem Angriff */ export const SEA_BEING: Record<string, string> = { wreck_sailor: 'drowned', shell_crab: 'beast', storm_gull: 'beast', anchor_hauler: 'giant', fog_singer: 'caster', lure_fisher: 'lost', creek_eel: 'beast' };
/** Woraus jemand ist */
export const SEA_MATERIAL: Record<string, string> = {
  wreck_sailor: 'mt_wet', shell_crab: 'mt_rock', storm_gull: 'mt_hide', anchor_hauler: 'mt_wet', fog_singer: 'mt_cloth', lure_fisher: 'mt_cloth', creek_eel: 'mt_wet', net_master: 'mt_cloth', fog_ringer: 'mt_cloth', wreck_bosun: 'mt_wet', fleet_captain: 'mt_plate', boat_hull: 'mt_bone',
};
const heard = (...fx: string[]) => [...new Set(fx.map((f) => ownName(f) ?? SEA_FX[f]?.[0] ?? SEA_HIT[f]?.[0] ?? SEA_LAID[f]?.[0] ?? f))];
/** Was zu jedem Boss vor dem Kampf bereitliegen soll */
export const SEA_EXTRA = {
  net_master: heard('net_row', 'mud_stuck', 'hs_skid', 'mb_chain_hit'), fog_ringer: heard('bell_ring', 'sound_crack', 'sound_lee', 'at_land'), wreck_bosun: heard('hull_wash', 'hull_break', 'splinter_hail', 'mast_fall', 'wall_crash', 'ab_hs_charge', 'hs_call2', 'at_land'),
  fleet_captain: heard('broadside', 'deck_tilt', 'barrel_run', 'fog_step', 'fog_beam', 'boarding_rush', 'hs_call2'),
};
/** Eigenheiten einzelner Gegner */
export const SEA_OWN: Record<string, string[]> = {
  wreck_sailor: ['mb_hook_throw'], shell_crab: heard('shell_clang'), storm_gull: heard('gull_cry'), anchor_hauler: heard('anchor_fall', 'anchor_drag'), fog_singer: ['wk_pull_loop', 'foe_shield_on'], lure_fisher: heard('lure_throw', 'lure_flare'), creek_eel: heard('eel_burst'),
};
/** Mit dem Gebiet geladen: Fahrt und Gezeiten */ export const SEA_SOUNDS = heard('boat_push', 'boat_lands', 'boat_hit', 'boat_sinks', 'flood_horn', 'salvage', 'signal_lit', 'wk_pull_loop');

/** Ruderschlag im Takt der Riemen (render/environment/objects/seaKinds.ts) */ const STROKE = (Math.PI * 2) / 2.4;
/** Hört dem Boot zu: Jeder Zug der Riemen platscht, schnelle Fahrt etwas heller. */
export class Rowing {
  private beat = 0; private n = 0;
  reset() { this.beat = this.n = 0; }
  update(s: Scene, desk: Desk) {
    const i = (s.g.state.interactables ?? []).find((o) => o.kind === 'boat'); if (!i || i.state !== 1) { this.beat = this.n = 0; return; }
    const v = Number(i.data?.v) || 0; this.beat += s.dt * (0.6 + v * 0.62); const n = Math.floor(this.beat / STROKE); if (n === this.n) return; this.n = n; if (v < 0.4) return;
    desk.play({ name: OAR, bus: 'world', prio: PRIO.back, at: { x: i.x, z: i.z }, db: Math.min(3, v * 0.5), rate: (n % 2 ? 0.95 : 1.02) + Math.min(0.12, v * 0.015) });
  }
}
