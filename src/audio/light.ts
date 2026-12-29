/**
 * Klänge der Wüste am Leuchtturm (sieben Gegner, Kasimir, Nesrin, Handspiegel), bis eigene Aufnahmen da sind: alles aus vorhandenen Dateien, je mit passender Höhe.
 * Licht klingt gläsern und hell, Sand und Stein dumpf. Namen und Bedeutung: docs/LEUCHTTURM-EFFEKTE.md.
 */
import { ownName } from './stages';
import type { EnemyId } from '../contracts/ids';
import type { Sign } from './danger';
/** Name, dB, Mindestabstand in s, Rate */ type Fx = [name: string, db: number, every: number, rate?: number];
export const LIGHT_FX: Record<string, Fx> = {
  // Turm und Arena
  stone_rise: ['wall_crumble', -3, 0.3, 0.75], tower_turn: ['gate_portcullis_open', 0, 1, 0.75], tower_glare: ['beam_ignite', -4, 0.15, 1.2], mirror_catch: ['pd_chime', -4, 0.15, 0.8], mirror_knock: ['hit_metal', -2, 0.15, 1.3],
  // Gegner
  jackal_howl: ['en_beast_attack', 3, 0.4, 0.75], glass_clink: ['guard_hit', -7, 0.2, 1.5], prism_catch: ['by_magic', 5, 0.3, 1.3], mirror_ping: ['hit_metal', 0, 0.1, 1.5], oil_ignite: ['imp_fire', 5, 0.15, 0.8],
  scythe_slam: ['slam', -1, 0.2, 0.8], tomb_wake: ['wall_crumble', 2, 0.4, 0.7], tomb_sleep: ['wall_crumble', -6, 0.6, 0.6],
  // Kasimir
  link_haul: ['mb_chain_hit', 0, 0.3, 1.05], jar_spill: ['sp_throw', -2, 0.12, 1.2], jar_fill: ['do_mirror_on', -8, 0.45, 1.4], jar_burst: ['mirror_break', 4, 0.5, 0.85], jar_shatter: ['mirror_break', 5, 0.5, 0.7], marshal_stomp: ['slam', 1, 0.2, 0.85], /* schlägt Eisen an Eisen: Hierher! */ marshal_call: ['co_taunt', 8, 0.6, 0.85],
  // Nesrin
  keeper_slam: ['slam', -2, 0.2, 1.1], keeper_dazzled: ['expose_in', 2, 0.5], lens_open: ['gate_portcullis_open', 2, 1, 0.6], dawn_burst: ['beam_ignite', 5, 0.6, 0.7], moths_come: ['foe_summon', -2, 0.5, 1.25], blindfold_off: ['cloak_land', 4, 1, 0.65],
  // Ereignis Spiegelreihe: ein Spiegel wirft das Licht weiter (oil_flare und home_bell stehen in worldCues.ts)
  light_lane: ['beam_ignite', -9, 0.6, 1.4],
  // Handspiegel
  mirror_raise: ['do_mirror_on', -1, 0.4, 1.25], mirror_strike: ['mirror_break', -9, 0.12, 1.5],
};
/** Wird die Fläche scharf: Name, Mindestabstand, dB, Rate */ type Zone = [name: string, every: number, db: number, rate?: number];
export const LIGHT_HIT: Record<string, Zone> = {
  prism_ray: ['beam_ignite', 0.3, 0, 1.3], mirror_glare: ['beam_ignite', 0.3, -1, 1.1], moth_dust: ['imp_poison', 0.15, 0, 1.3], oil_fire: ['imp_fire', 0.15, 4, 0.85], wake_ring: ['at_land', 0.3, -3], grave_crack: ['slam', 0.14, -5, 1.25],
  jar_beam: ['beam_ignite', 0.5, 0, 1.15], light_drop: ['imp_fire', 0.1, 4, 1.15], shard_line: ['beam_ignite', 0.15, -2, 1.35], wreath_ray: ['beam_ignite', 0.25, 0, 1.2], disc_flash: ['imp_arcane', 0.1, 4, 1.15], lens_spot: ['imp_fire', 0.1, 4, 1.2], hook_ring: ['at_land', 0.3, -5, 1.1],
};
/** Beim Legen der Fläche */
export const LIGHT_LAID: Record<string, Zone> = { oil_puddle: ['step_water', 0.3, 6, 0.6], shell_open: ['mirror_break', 0.4, -8, 0.7], mirror_ray: ['pd_chime', 0.3, -6, 1.1], jar_shard: ['by_sharp', 0.5, 2, 0.8], /* der Turmkopf dreht sich */ tower_sweep: ['li_turn', 1, 2, 0.9], open_lens: ['shrine', 2, -6, 0.8], mirror_shade: ['do_mirror_off', 2, -8, 0.8] };
/** Schleife, solange sie wirkt */ export const LIGHT_LOOP: Record<string, string> = { oil_fire: 'zl_fire', jar_beam: 'zl_beam', hand_mirror: 'zl_beam', moth_dust: 'zl_poison' };
/** Zeichen der Fähigkeiten */
export const LIGHT_SIGNS: Partial<Record<Sign, string>> = {
  dg_red: 'tg_slam ka_stomp lk_slam', dg_blade: 'dw_staff dw_crook sj_bite sj_leap gb_pincer mi_spear oc_ladle tg_scythe ka_chain ka_thrust lk_hook', dg_ground: 'oc_throw lm_dust gb_prism mi_flash ka_drops ka_links lk_rays lk_spots lk_dawn',
  dg_shot: 'lk_discs', dg_pull: 'ka_grab', dg_charge: 'gb_rush lm_dive', dg_beam: 'ka_jar lk_turn', dg_call: 'sj_howl tg_wake ka_call lk_moths',
};
/** Ohne Angriff, also ohne Zeichen */ export const LIGHT_CALM = ['dw_shade'];
/** Ansage beim Ausholen und Schlag beim Wirken; ein leerer Schlag heißt: Das übernimmt die Fläche, das Geschoss oder ein fx */
export const LIGHT_CUES: Record<string, [say: string, hit: string]> = {
  ka_chain: ['fg_draw', 'mb_chain_hit'], ka_thrust: ['fg_draw', 'mb_chain_hit'], ka_grab: ['fg_draw', 'mb_hook_throw'], ka_stomp: ['fg_draw', ''], ka_call: ['fg_draw', ''], ka_jar: ['fg_draw', ''], ka_drops: ['fg_draw', ''], ka_links: ['fg_draw', 'mb_chain_hit'],
  lk_hook: ['do_breath', 'swing_big'], lk_slam: ['do_breath', ''], lk_rays: ['do_breath', 'do_mirror_on'], lk_discs: ['do_breath', 'swing_big'], lk_spots: ['do_breath', 'do_mirror_on'], lk_moths: ['do_breath', ''], lk_turn: ['do_breath', ''], lk_dawn: ['do_drown_up', ''],
};
const heard = (...fx: string[]) => [...new Set(fx.map((f) => ownName(f) ?? LIGHT_FX[f]?.[0] ?? LIGHT_HIT[f]?.[0] ?? LIGHT_LAID[f]?.[0] ?? f))];
/** Was vor den beiden Kämpfen bereitliegen soll */
export const LIGHT_EXTRA: Record<'light_keeper' | 'chain_marshal', string[]> = {
  light_keeper: heard('stone_rise', 'tower_turn', 'tower_glare', 'mirror_catch', 'mirror_knock', 'keeper_dazzled', 'moths_come', 'blindfold_off', 'tower_sweep', 'open_lens', 'mirror_shade', 'hook_ring', 'zl_beam'),
  chain_marshal: heard('link_haul', 'jar_fill', 'jar_burst', 'jar_beam', 'jar_spill', 'jar_shard', 'marshal_call', 'mb_hook_throw', 'zl_beam'),
};
/** Eigenheiten der Gegner */
export const LIGHT_OWN: Partial<Record<EnemyId, string[]>> = { glass_beetle: heard('glass_clink', 'prism_catch', 'prism_ray', 'shell_open'), mirror_bearer: heard('mirror_ping', 'mirror_glare'), oil_carrier: heard('oil_puddle', 'oil_ignite', 'sp_throw'), tomb_guard: heard('tomb_wake', 'grave_crack', 'wake_ring') };
/** Geschosse: Abschuss (Name, Mindestabstand, dB, Rate) und Einschlag (Name, dB, Rate, Mindestabstand) */
export const LIGHT_SHOTS: { fired: Record<string, [name: string, every: number, db?: number, rate?: number]>; landed: Record<string, [name: string, db: number, rate: number, every: number]> } = { fired: { mirror_disc: ['swing_light', 0.1, 1, 0.8] }, landed: { mirror_disc: ['hit_metal', -6, 1.4, 0.1], link_hook: ['hit_metal', -3, 0.8, 0.2] } };
