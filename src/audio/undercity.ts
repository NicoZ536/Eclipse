/**
 * Klänge der Unterstadt, bis eigene Aufnahmen da sind: alles aus vorhandenen Dateien, je mit passender Höhe.
 * Klangliste: docs/INHALTE.md, Abschnitt 6.
 */
import { ownName } from './stages';
import type { Sign } from './danger';

type Fx = [name: string, db: number, every: number, rate?: number];
export const UNDER_FX: Record<string, Fx> = {
  chime_ring: ['fg_ring', 1, 0.3, 1.18], hand_bell: ['fg_ring', -11, 0.5, 1.9], shriek: ['en_caster_hurt', 6, 0.5, 1.35], dirt_spray: ['harvest_stone', -2, 0.15, 1.25], dirt_burst: ['wall_crumble', -2, 0.15, 1.1],
  crowd_grab: ['ambush_hit', 3, 0.5, 0.8], chains_open: ['chain_break', 4, 0.5, 0.75], door_slam: ['at_land', 2, 0.5, 0.8],
};
/** Beim Legen der Fläche: Name, Mindestabstand, dB, Rate */
export const UNDER_LAID: Record<string, [name: string, every: number, db: number, rate?: number]> = { earth_mound: ['wall_crumble', 0.8, -7, 1.3] };
export const UNDER_SIGNS: Partial<Record<Sign, string>> = {
  dg_red: 'td_pick td_erupt bc_ram os_gavel', dg_blade: 'cd_grope cd_clutch wl_poke td_shovel bb_yoke cb_bite bc_sweep os_keys wz_bell wz_staff', dg_shot: 'wl_throw bc_hurl os_decree',
  dg_ground: 'bb_toll os_locks wz_toll wz_plaster', dg_magic: 'bb_wave wz_shout', dg_charge: 'cb_swoop', dg_call: 'wl_shriek os_witness wz_gather',
};
/** Rituale mit eigener Dramaturgie, Eingraben ohne Treffer */ export const UNDER_CALM = ['td_dive', 'os_hush', 'os_crowd', 'os_shut', 'wz_proclaim'];
/** Ansage beim Ausholen und Schlag beim Wirken; ein leerer Schlag heißt: Das übernimmt die Fläche, das Geschoss oder ein fx */
export const UNDER_CUES: Record<string, [say: string, hit: string]> = {
  os_gavel: ['fg_draw', 'slam'], os_keys: ['fg_draw', 'mb_chain_hit'], os_decree: ['fg_draw', 'swing_light'], os_locks: ['fg_draw', 'ge_strap'], os_hush: ['fg_draw', ''], os_crowd: ['at_lift', 'wall_crash'], os_witness: ['fg_draw', 'foe_summon'], os_shut: ['at_lift', ''],
  wz_bell: ['fg_draw', 'fg_ring'], wz_staff: ['fg_draw', 'swing_big'], wz_shout: ['at_breath', 'fg_ring'], wz_toll: ['fg_draw', 'fg_ring'], wz_plaster: ['fg_draw', 'slam'], wz_gather: ['at_breath', 'foe_summon'], wz_proclaim: ['at_breath', 'fg_ring'],
};
const heard = (...fx: string[]) => [...new Set(fx.map((f) => ownName(f) ?? UNDER_FX[f]?.[0] ?? UNDER_LAID[f]?.[0] ?? f))];
/** Was vor dem Kampf bereitliegen soll */
export const UNDER_EXTRA = { councilman: heard('fg_fade_in', 'chime_ring', 'crowd_grab', 'chains_open', 'door_slam', 'fg_slab', 'wall_crash', 'fg_seal_done', 'lock_snap', 'crowd_run', 'gavel_fall'), town_crier: heard('chime_ring', 'sound_ring', 'wall_crumble') };
/** Eigenheiten der Gegner */
export const UNDER_OWN: Record<string, string[]> = { wall_listener: heard('shriek', 'sound_ring'), tunnel_digger: heard('dirt_spray', 'dirt_burst'), bell_bearer: heard('chime_ring', 'sound_ring'), beam_carrier: heard('dirt_burst', 'foe_heave') };
