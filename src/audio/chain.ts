/** Klang der Kette hinauf: vorerst vorhandene Dateien (Liste in docs/INHALTE.md, Abschnitt 6). Aufbau wie hunts.ts. */
import { ownName } from './stages';
import type { SmithId } from '../contracts/ids';
import type { Sign } from './danger';
/** Effekte: Name, dB, Mindestabstand in s, Rate */
export const CHAIN_FX: Record<string, [name: string, db: number, every: number, rate?: number]> = {
  chain_rattle: ['mb_chain_hit', 3, 1, 0.7], chain_yank: ['chain_break', 2, 0.8, 0.7], link_break: ['chain_break', 5, 0.6, 0.85], bolt_loose: ['lever', 3, 0.2, 0.85], bolt_tight: ['forge', 0, 0.3, 1.2], fix_spark: ['forge', -9, 0.3, 1.4],
  rivet_arc: ['sp_throw', -2, 0.15, 1.1], weld_beam: ['steam_hiss', -3, 0.4, 1.3], anvil_strike: ['at_land', 2, 0.2, 1.1], smith_fall: ['bd_heavy', 5, 0.5, 0.85],
};
export const CHAIN_LAID: Record<string, [name: string, every: number, db: number, rate?: number]> = { glow_plate: ['steam_hiss', 0.5, -4, 0.8] };
export const CHAIN_SIGNS: Partial<Record<Sign, string>> = {
  dg_red: 'ar_slam ar_rings wk_strike', dg_blade: 'crawler_lash mender_wrench wk_swing ar_sweep ar_whirl', dg_ground: 'mender_rivet wk_lanes ar_ingots', dg_shot: 'wk_throw', dg_pull: 'wk_tug ar_tug', dg_charge: 'crawler_spring wk_dash', dg_call: 'mender_weld mender_fix',
};
export const CHAIN_CUES: Record<string, [say: string, hit: string]> = {
  wk_swing: ['do_gasp', 'swing_big'], wk_strike: ['do_gasp', ''], wk_throw: ['do_gasp', 'foe_heave'], wk_dash: ['do_gasp', 'ab_hs_charge'], wk_lanes: ['do_gasp', ''], wk_tug: ['do_gasp', ''],
  ar_slam: ['at_lift', ''], ar_sweep: ['at_lift', 'swing_big'], ar_rings: ['at_lift', ''], ar_whirl: ['at_lift', 'mb_chain_hit'], ar_ingots: ['at_lift', 'foe_heave'], ar_tug: ['at_breath', ''],
};
const heard = (...fx: string[]) => [...new Set(fx.map((f) => ownName(f) ?? CHAIN_FX[f]?.[0] ?? CHAIN_LAID[f]?.[0] ?? f))];
export const SMITH_EXTRA: Record<SmithId, string[]> = { chain_daughter: heard('chain_rattle', 'chain_yank', 'imp_fire', 'hit_metal', 'anvil_strike', 'smith_fall', 'ab_hs_charge'), chain_father: heard('chain_rattle', 'chain_yank', 'glow_plate', 'anvil_strike', 'smith_fall') };
/** Klänge der Regel und der Aufgaben: gehören zu jedem Kampf auf der Kette */ export const CHAIN_RULE: string[] = heard('chain_rattle', 'chain_yank', 'link_break', 'bolt_loose', 'bolt_tight', 'fix_spark', 'rivet_arc', 'weld_beam', 'glow_plate', /* Ketten der Gegner */ 'mb_chain_hit');
