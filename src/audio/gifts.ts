import type { Actor, SimEvent } from '../contracts/sim';
import { PRIO, type Desk } from './desk';

/**
 * Was Talente, Segen, Fundstücke und Begleiter auslösen: Jede sichtbare Wirkung hat ihren Klang, am Ort der Wirkung und leiser als der Schlag, der sie auslöst.
 * Geladen wird nur, was die eigene Figur trägt oder ihr Begleiter kann; fehlt etwas, vertritt es ein Klang aus dem Kern.
 */
interface Coat { name: string; db?: number; rate?: number; when?: number }
interface Gift { /** Wirkungen, die es auslösen (setup.effects), oder Begleiter */ of: string[]; coats: Coat[]; every: number; /** Ersatz, bis es geladen ist */ instead: string; /** am Zielpunkt x2/z2 statt am Ausgang */ there?: boolean; /** Nebensache: weicht im Gedränge */ minor?: boolean }
const G = (of: string, every: number, instead: string, coats: (string | Coat)[], o: Partial<Gift> = {}): Gift => ({ of: of.split(' '), every, instead, coats: coats.map((c) => (typeof c === 'string' ? { name: c } : c)), ...o });
export const GIFTS: Record<string, Gift> = {
  // aufgeladen: Der nächste Angriff trägt mehr
  charge_ready: G('b_gathered_force lg_wanderer_boots lg_smoke_mirror lg_white_antlers lg_long_march set_white_trail_4', 0.4, 'st_boon', ['wk_ready'], { minor: true }), ambush_ready: G('s_ambush', 0.4, 'st_boon', ['wk_ready_dark']), surge_ready: G('a_surge', 0.4, 'st_boon', ['wk_ready_arc']), surge_cast: G('a_surge', 0.2, 'imp_arcane', ['wk_surge']),
  // Feuer springt über
  ember_oath: G('lg_ember_oath', 0.12, 'imp_fire', ['wk_ember_leap']), burning_death: G('a_deathfire', 0.12, 'imp_fire', [{ name: 'wk_ember_leap', rate: 0.88 }]), last_ember: G('b_last_ember', 0.5, 'ex_small', [{ name: 'wk_ember_leap', db: 3, rate: 0.78 }, { name: 'ex_small', when: 0.24, db: 1 }]),
  // Schatten
  shadow_echo_leap: G('lg_thousand_shadows', 0.2, 'imp_dark', ['wk_shade_leap'], { there: true }), first_shadow: G('lg_first_shadow', 0.5, 'st_curse', ['wk_first_shadow']), hunger: G('lg_hunger', 0.25, 'imp_dark', ['wk_hunger'], { minor: true }), eclipse_eye: G('lg_eclipse_eye', 0.2, 'imp_dark', ['wk_eye']),
  // Wucht
  king_shockwave: G('lg_fallen_king', 0.2, 'slam', ['wk_quake']), epicenter: G('g_epicenter', 0.3, 'slam', [{ name: 'wk_quake', db: 2, rate: 0.86 }]), wrath_wave: G('g_aura_wrath', 0.2, 'slam', [{ name: 'wk_quake', db: -3, rate: 1.12 }]), iron_answer: G('b_iron_answer', 0.3, 'slam', [{ name: 'wk_quake', rate: 0.95 }, { name: 'hit_metal', db: -4, rate: 0.8 }]),
  mirror_beam: G('lg_mirror_bulwark', 0.2, 'mt_ward', ['wk_mirror_beam']), thorns: G('g_thorns', 0.2, 'mt_bone', ['wk_thorns'], { minor: true }),
  // Beistand
  benediction: G('c_benediction', 0.5, 'heal', ['wk_bless']), oath_alone: G('', 0.5, 'st_boon', [{ name: 'st_boon', db: 2 }]), set_last_oath: G('set_last_oath', 0.5, 'st_boon', [{ name: 'wk_bless', db: 2, rate: 0.84 }]), soul_choir: G('c_choir', 1, 'imp_soul', ['wk_choir']), last_breath: G('c_last_breath', 0.15, 'imp_soul', [{ name: 'wk_choir', rate: 1.18 }]),
  // Fundstücke mit eigenem Fundort: Wurzeln, Wucht und Klinge
  oak_roots: G('lg_oak_oath', 0.3, 'st_root', ['wk_roots']), living_bark: G('lg_living_bark', 1, 'st_root', [{ name: 'wk_roots', db: -6, rate: 0.84 }], { minor: true }), death_knell: G('lg_death_knell', 0.5, 'slam', ['wk_knell']), kings_promise: G('lg_kings_promise', 0.5, 'slam', [{ name: 'gu_challenge', rate: 0.86 }, { name: 'wk_quake', when: 0.06 }]),
  needle_thread: G('lg_needle_thread', 0.2, 'by_sharp', [{ name: 'sh_stab', db: -3, rate: 1.2 }, { name: 'sh_stab', db: -5, rate: 1.34, when: 0.07 }]), last_word: G('lg_last_word', 0.4, 'imp_dark', [{ name: 'sh_claimed', db: -4, rate: 0.84 }]), white_trail_hoof: G('set_white_trail_4', 0.2, 'slam', [{ name: 'hoof_step', db: 6, rate: 0.74 }, { name: 'wk_quake', db: -2, rate: 1.14, when: 0.03 }]), kings_gate_stone: G('set_kings_gate_4', 0.5, 'mt_rock', [{ name: 'mt_rock', db: -3, rate: 0.72 }], { minor: true }),
  // Kette und Glut
  ash_chain: G('set_ash_chain_4', 0.5, 'hit_metal', [{ name: 'chain_break', db: -1, rate: 0.84 }, { name: 'swing_big', db: -4, rate: 0.7 }]), tyrants_chain: G('lg_tyrants_chain', 0.4, 'imp_fire', [{ name: 'chain_break', db: -5, rate: 1.3 }, { name: 'imp_fire', db: -3, when: 0.05 }], { there: true, minor: true }), final_link: G('lg_final_link', 0.5, 'imp_fire', [{ name: 'chain_break', db: 1, rate: 0.72 }, { name: 'wk_ember_leap', db: 2, rate: 0.76, when: 0.1 }]), oven_heart: G('lg_oven_heart', 1.8, 'imp_fire', [{ name: 'imp_fire', db: -8, rate: 0.66 }], { minor: true }), ember_apron: G('lg_ember_apron', 0.5, 'ex_small', [{ name: 'ex_small', db: 3, rate: 0.74 }, { name: 'wk_ember_leap', db: 1, rate: 0.84 }]),
  // Wasser, Eis und Perle
  water_burst: G('lg_flood_staff lg_flood_crown lg_deep_voice', 0.3, 'flood_burst', [{ name: 'flood_burst', db: -6, rate: 1.22 }]), frozen_tear: G('lg_frozen_tear', 0.12, 'imp_ice', [{ name: 'ar_frost_echo', db: -1, rate: 0.9 }]), pearl_coat: G('lg_pearl_coat', 0.5, 'sh_absorb', [{ name: 'sh_absorb', db: 1, rate: 1.12 }, { name: 'harvest_pearl', rate: 0.86, when: 0.05 }]),
  // Sterne, Uhr und Auge
  hollow_star: G('lg_hollow_star', 0.2, 'imp_arcane', [{ name: 'ar_rift_shut', db: -3, rate: 1.24 }, { name: 'ar_star_hit', db: -5, rate: 0.92, when: 0.08 }]), star_steps: G('lg_star_steps', 0.2, 'imp_arcane', [{ name: 'ar_blink', db: -4, rate: 1.26 }]), clockwork: G('lg_clockwork', 0.4, 'st_boon', ['wk_clock'], { minor: true }), borrowed_hour: G('lg_borrowed_hour', 0.5, 'st_boon', [{ name: 'wk_clock', db: 4, rate: 0.7 }]),
  open_eye: G('lg_open_eye', 0.5, 'st_boon', [{ name: 'wk_ready_arc', rate: 1.16 }], { minor: true }), open_eye_strike: G('lg_open_eye', 0.2, 'imp_arcane', [{ name: 'wk_eye', db: -2, rate: 1.18 }]), /* die Seite wechselt: Würfel, dahinter Klinge oder Schutz */ wager_blow: G('lg_wager', 0.5, 'st_boon', [{ name: 'dice', db: 1, rate: 1.12 }, { name: 'wk_ready', when: 0.2 }], { minor: true }), wager_ward: G('lg_wager', 0.5, 'st_boon', [{ name: 'dice', db: 1, rate: 0.9 }, { name: 'sh_gain', db: -5, when: 0.2 }], { minor: true }),
  // Seelen und Schatten
  ferryman: G('lg_ferryman', 0.5, 'imp_soul', [{ name: 'so_spark', db: -1, rate: 0.82 }]), ancestor_drum: G('lg_ancestor_drum', 0.3, 'imp_soul', [{ name: 'so_drum', rate: 0.76 }, { name: 'so_drum', db: -4, rate: 0.84, when: 0.17 }]), name_lantern: G('lg_name_lantern', 0.5, 'heal', [{ name: 'wk_bless', db: 2, rate: 0.92 }]), gravediggers: G('set_gravediggers_4', 0.5, 'imp_soul', [{ name: 'so_army_rise', db: -5, rate: 1.16 }]),
  black_sun: G('lg_black_sun b_black_sun', 0.4, 'imp_dark', [{ name: 'imp_dark', db: 2, rate: 0.6 }, { name: 'bd_low', db: -7, rate: 0.8 }]), unwritten_name: G('lg_unwritten_name', 0.5, 'imp_dark', ['wk_names']), half_dark: G('set_half_dark_4', 0.5, 'st_curse', [{ name: 'wk_first_shadow', db: 3, rate: 0.9 }]), two_shadows: G('lg_two_shadows', 0.4, 'st_curse', [{ name: 'wk_ready_dark', rate: 0.84 }], { minor: true }), one_light: G('lg_two_shadows', 0.4, 'st_boon', [{ name: 'wk_bless', db: -3, rate: 1.3 }], { minor: true }),
  // Frostkrone und die Orte hinter vereisten Türen
  snow_plough: G('lg_snow_shovel', 0.3, 'slam', [{ name: 'wk_quake', db: -4, rate: 1.22 }, { name: 'imp_ice', db: -1, rate: 0.8, when: 0.06 }]), lullaby_note: G('lg_lullaby', 0.1, 'st_boon', [{ name: 'wk_clock', db: -4, rate: 1.4 }], { minor: true }), lullaby: G('lg_lullaby', 0.5, 'imp_ice', [{ name: 'wk_clock', db: 3, rate: 1.06 }, { name: 'wk_bless', rate: 0.8, when: 0.05 }, { name: 'ar_frost_echo', db: 1, rate: 0.76, when: 0.14 }]),
  millrun: G('lg_millrun', 0.5, 'slam', [{ name: 'wk_quake', db: -2, rate: 0.72 }]), trap_bite: G('lg_bear_trap', 0.2, 'hit_metal', ['co_trap_snap']), clapper: G('lg_clapper', 0.5, 'hit_metal', [{ name: 'wk_knell', db: 1, rate: 0.8 }]), ladle_wave: G('lg_ladle', 0.3, 'flood_burst', [{ name: 'flood_burst', db: -5, rate: 1.1 }]),
  harpoon_haul: G('lg_harpoon', 0.3, 'by_sharp', [{ name: 'sh_stab', db: -1, rate: 0.78 }, { name: 'swing_big', db: -6, rate: 1.2, when: 0.05 }], { there: true }), hammer_beat: G('lg_hammer_beat', 0.5, 'hit_metal', [{ name: 'hit_metal', db: -7, rate: 1.5 }], { minor: true }), kettle_smoke: G('lg_smoke_kettle', 0.5, 'imp_dark', [{ name: 'steam_hiss', db: -5, rate: 0.8 }]),
  // Land im Morgen, aus vorhandenen Klängen
  thread_pull: G('lg_shuttle', 0.2, 'by_sharp', [{ name: 'swing_big', db: -7, rate: 1.4 }, { name: 'sh_stab', db: -5, rate: 1.3, when: 0.1 }], { there: true }), sun_falls: G('lg_straw_hat', 0.5, 'st_boon', [{ name: 'wk_bless', rate: 1.16 }]), key_turn: G('lg_key_bunch', 0.1, 'hit_metal', [{ name: 'wk_clock', db: -3, rate: 1.24 }], { minor: true }),
  locks_open: G('lg_key_bunch', 0.5, 'hit_metal', [{ name: 'chain_break', rate: 1.12 }, { name: 'wk_bless', rate: 0.88, when: 0.08 }]), apple_found: G('set_summer_garden_4', 0.5, 'heal', [{ name: 'harvest_pearl', db: -1, rate: 1.18 }, { name: 'wk_bless', db: -4, rate: 1.3, when: 0.06 }]),
  // Begleiter
  taunt: G('c_guardian', 0.5, 'hit_metal', ['co_taunt']), ward_beam: G('c_guardian c_healer', 0.4, 'sh_gain', ['co_ward'], { there: true }), mark: G('c_hunter', 0.4, 'by_sharp', ['co_mark']), bless: G('c_healer', 0.5, 'heal', [{ name: 'wk_bless', rate: 1.08 }]), heal_beam: G('c_healer', 0.5, 'heal', [{ name: 'wk_bless', db: -4, rate: 1.2 }], { there: true, minor: true }),
  /* Schutzrune: Der Wurf hat seinen Klang, hier schließt sich der Kreis */ ward: G('', 0.5, 'sh_gain', [{ name: 'sh_gain', db: 2, rate: 0.85, when: 0.1 }]),
};
/** Weitere Klänge hinter einer Wirkung oder einem Begleiter: Sog, Implosion, Fangeisen */
const MORE: Record<string, string[]> = { lg_void_heart: ['wk_pull_loop', 'ar_rift_shut'], g_split_pull: ['wk_pull_loop'], g_leap_pull: ['wk_pull_loop'], b_third_verse: ['ar_missile'], /* Welle, Messer, zweiter Mond */ lg_horizon: ['wk_crescent'], lg_juggler: ['sp_throw'], lg_second_moon: ['ar_ring'], /* Falle spannt, Harpune fliegt, Rauch quillt */ lg_bear_trap: ['co_trap_set'], lg_harpoon: ['pj_bow'], lg_smoke_kettle: ['sp_smoke_burst'], lg_shuttle: ['sp_throw'], c_hunter: ['co_trap_set', 'co_trap_snap'] };
const BY_EFFECT = new Map<string, string[]>(Object.entries(MORE)); for (const g of Object.values(GIFTS)) for (const id of g.of) if (id) BY_EFFECT.set(id, [...new Set([...(BY_EFFECT.get(id) ?? []), ...g.coats.map((c) => c.name)])]);
/** Klänge zu einer Wirkung oder einem Begleiter */ export const giftsOf = (id: string): string[] => BY_EFFECT.get(id) ?? [];
/** Was die eigenen Talente, Segen und Fundstücke und die Begleiter brauchen. Beim Koop-Gast fehlt setup: Dort lädt es beim ersten Mal nach. */
export const giftSounds = (me: Actor | undefined, team: readonly Actor[]): string[] => [...new Set([...(me?.setup?.effects ?? []).flatMap((e) => giftsOf(e.id)), ...team.filter((a) => a.kind === 'companion').flatMap((a) => giftsOf(a.defId))])];

/** So nah am eigenen Helden gilt es als eigenes, m */ const MINE = 1; const ALLY = -4, FLAT: never[] = [];
/** true, wenn der Effekt damit erledigt ist */
export function gift(e: Extract<SimEvent, { type: 'fx' }>, me: Actor | undefined, desk: Desk): boolean {
  const g = GIFTS[e.fx]; if (!g) return false; const mine = g.of.some((id) => me?.setup?.effects?.some((x) => x.id === id)); const own = !!me && (mine || Math.hypot(e.x - me.x, e.z - me.z) < MINE), at = g.there && e.x2 !== undefined && e.z2 !== undefined ? { x: e.x2, z: e.z2 } : { x: e.x, z: e.z };
  g.coats.forEach((c, i) => desk.play({ name: c.name, bus: own ? 'own' : 'ally', prio: g.minor ? PRIO.back : PRIO.normal, at, db: (c.db ?? 0) + (own ? 0 : ALLY), rate: c.rate, when: c.when, fallback: i ? undefined : g.instead, limits: i ? FLAT : [{ key: `gift:${e.fx}`, every: g.every }] })); return true;
}
