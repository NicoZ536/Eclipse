/**
 * Klänge der nachgelieferten Orte (Frostkrone, vereiste Türen), bis eigene Aufnahmen da sind: alles aus vorhandenen Dateien, je mit passender Höhe.
 * Klangliste: docs/INHALTE.md, Abschnitt 6.
 */
import { ownName } from './stages';
import type { WardenId } from '../contracts/ids';
/** Name, dB, Mindestabstand in s, Rate */ type Fx = [name: string, db: number, every: number, rate?: number];
export const WINTER_FX: Record<string, Fx> = {
  // Frostkrone
  /* Kälte, die er schickt, und Wärme, die er zieht */ frost_beam: ['foe_heal', 0, 0.3, 1.3], warmth_drain: ['foe_heal', -4, 0.8, 0.75],
  blizzard: ['wx_gust', 2, 0.6, 0.85], fire_stolen: ['steam_hiss', -2, 0.3], warmth_free: ['campfire_rest', -4, 0.4], light_burn: ['imp_fire', 2, 0.2, 1.15], ember_ring: ['imp_fire', 5, 0.3, 0.85], song_ends: ['do_mirror_off', 0, 0.5], ice_shell: ['imp_ice', 2, 0.2, 0.75], ice_slam: ['slam', -3, 0.12, 1.1],
  snow_burst: ['wall_crumble', -4, 0.15, 1.2], snow_load: ['swing_big', -4, 0.2, 0.8], snow_step: ['foe_blink', -8, 0.2, 0.7],
  // Tür und Mühle
  thaw: ['campfire_rest', 0, 0.8], mill_slam: ['slam', -2, 0.12, 0.9], mill_brake: ['gate_portcullis_close', -5, 0.5], millstone_throw: ['foe_heave', 2, 0.3, 0.8], millstone_back: ['foe_heave', -3, 0.3, 1.1], millstone_crack: ['wall_crumble', 0, 0.3], debt_chain: ['mb_chain_hit', 0, 0.2, 0.85],
  // Jagdhaus
  trap_toss: ['co_trap_set', -2, 0.2], trap_snap: ['co_trap_snap', 3, 0.1], snare_line: ['do_whip', -3, 0.2],
  // Archiv und Glockenturm
  snuff_throw: ['swing_light', 0, 0.2, 0.7], dark_glide: ['do_fade_out', -5, 0.3, 0.85], bell_strike: ['fg_ring', 1, 0.4, 0.7], clapper_slam: ['fg_ring', -4, 0.3, 0.85], clapper_throw: ['swing_big', -2, 0.2, 0.85],
  // Badehaus und Bootshaus
  bucket_throw: ['step_water', 8, 0.2, 0.8], ladle_smash: ['slam', -3, 0.12, 1.1], pump_open: ['do_gurgle', 0, 0.5], warden_slip: ['hs_skid', 0, 0.3], /* Eis reißt, kein Stein */ hole_open: ['td_thaw', 4, 0.2, 1.25], /* zurück aufs Eis, triefend */ ice_climb: ['step_water', 9, 0.3, 0.75], ice_plunge: ['flood_burst', -3, 0.3, 1.15], warden_sinks: ['flood_burst', 0, 0.4, 0.8], harpoon_reel: ['td_reel', 0, 0.4], net_throw: ['swing_light', 0, 0.2, 0.75],
  // Kettenschmiede und Köhlerhütte
  baton: ['ge_tap', 6, 0.15, 0.7], chain_smash: ['mb_chain_hit', 1, 0.12, 0.75], hammer_fall: ['eh_hammer_fall', -4, 0.3], hammer_hit: ['forge_hammer', 2, 0.15], bellows_blow: ['td_bellows', 0, 0.3], kettle_slam: ['slam', -2, 0.12, 0.85], coal_throw: ['swing_big', -4, 0.2, 0.9], soot_burst: ['sp_smoke_burst', -2, 0.2, 0.85],
};
/** Beim Legen der Fläche: Name, Mindestabstand, dB, Rate */
export const WINTER_LAID: Record<string, [name: string, every: number, db: number, rate?: number]> = {
  smoke_fill: ['sp_smoke_burst', 1.5, 0, 0.7], /* Docht fängt Feuer; das Brennen selbst gehört der Laterne */ lamp_light: ['campfire_rest', 0.4, -4, 1.2], mill_turn: ['gate_portcullis_open', 1, -3, 0.8], bath_ice: ['imp_ice', 0.3, 0, 0.85], warden_sunk: ['do_gurgle', 0.8, 0],
};
/** Zustände am eigenen Helden: Name, dB, Rate */
export const WINTER_STATUS = { cold: ['imp_ice', -9, 0.65], warm: ['campfire_rest', -10, 1.1], breathless: ['no_stamina', -4, 0.9] } as const;
const heard = (...fx: string[]) => [...new Set(fx.map((f) => ownName(f) ?? WINTER_FX[f]?.[0] ?? WINTER_LAID[f]?.[0] ?? f))];
/** Was zu jedem Wärter vor dem Kampf bereitliegen soll */
export const WARDEN_EXTRA: Record<WardenId, string[]> = {
  mill_warden: heard('mill_slam', 'mill_brake', 'millstone_throw', 'millstone_crack', 'debt_chain', 'mill_turn', 'at_land'), lodge_warden: heard('trap_toss', 'trap_snap', 'snare_line', 'at_land'),
  archive_warden: heard('snuff_throw', 'dark_glide', 'lamp_light', 'imp_dark', 'campfire_rest'), belfry_warden: heard('bell_strike', 'clapper_throw', 'at_land'),
  bath_warden: heard('bucket_throw', 'ladle_smash', 'pump_open', 'warden_slip', 'bath_ice', 'boss_drowned_oracle_tide'), boat_warden: heard('hole_open', 'ice_climb', 'ice_plunge', 'warden_sinks', 'harpoon_reel', 'net_throw', 'warden_sunk', 'fg_slab'),
  forge_warden: heard('baton', 'chain_smash', 'hammer_fall', 'hammer_hit', 'at_land', 'ab_hs_charge'), kiln_warden: heard('bellows_blow', 'kettle_slam', 'coal_throw', 'soot_burst', 'smoke_fill'),
};
