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
  charge_ready: G('b_gathered_force lg_wanderer_boots', 0.4, 'st_boon', ['wk_ready'], { minor: true }), ambush_ready: G('s_ambush', 0.4, 'st_boon', ['wk_ready_dark']), surge_ready: G('a_surge', 0.4, 'st_boon', ['wk_ready_arc']), surge_cast: G('a_surge', 0.2, 'imp_arcane', ['wk_surge']),
  // Feuer springt über
  ember_oath: G('lg_ember_oath', 0.12, 'imp_fire', ['wk_ember_leap']), burning_death: G('a_deathfire', 0.12, 'imp_fire', [{ name: 'wk_ember_leap', rate: 0.88 }]), last_ember: G('b_last_ember', 0.5, 'ex_small', [{ name: 'wk_ember_leap', db: 3, rate: 0.78 }, { name: 'ex_small', when: 0.24, db: 1 }]),
  // Schatten
  shadow_echo_leap: G('lg_thousand_shadows', 0.2, 'imp_dark', ['wk_shade_leap'], { there: true }), first_shadow: G('lg_first_shadow', 0.5, 'st_curse', ['wk_first_shadow']), hunger: G('lg_hunger', 0.25, 'imp_dark', ['wk_hunger'], { minor: true }), eclipse_eye: G('lg_eclipse_eye', 0.2, 'imp_dark', ['wk_eye']),
  // Wucht
  king_shockwave: G('lg_fallen_king', 0.2, 'slam', ['wk_quake']), epicenter: G('g_epicenter', 0.3, 'slam', [{ name: 'wk_quake', db: 2, rate: 0.86 }]), wrath_wave: G('g_aura_wrath', 0.2, 'slam', [{ name: 'wk_quake', db: -3, rate: 1.12 }]), iron_answer: G('b_iron_answer', 0.3, 'slam', [{ name: 'wk_quake', rate: 0.95 }, { name: 'hit_metal', db: -4, rate: 0.8 }]),
  mirror_beam: G('lg_mirror_bulwark', 0.2, 'mt_ward', ['wk_mirror_beam']), thorns: G('g_thorns', 0.2, 'mt_bone', ['wk_thorns'], { minor: true }),
  // Beistand
  benediction: G('c_benediction', 0.5, 'heal', ['wk_bless']), oath_alone: G('', 0.5, 'st_boon', [{ name: 'st_boon', db: 2 }]), set_last_oath: G('set_last_oath', 0.5, 'st_boon', [{ name: 'wk_bless', db: 2, rate: 0.84 }]), soul_choir: G('c_choir', 1, 'imp_soul', ['wk_choir']), last_breath: G('c_last_breath', 0.15, 'imp_soul', [{ name: 'wk_choir', rate: 1.18 }]),
  // Begleiter
  taunt: G('c_guardian', 0.5, 'hit_metal', ['co_taunt']), ward_beam: G('c_guardian c_healer', 0.4, 'sh_gain', ['co_ward'], { there: true }), mark: G('c_hunter', 0.4, 'by_sharp', ['co_mark']), bless: G('c_healer', 0.5, 'heal', [{ name: 'wk_bless', rate: 1.08 }]), heal_beam: G('c_healer', 0.5, 'heal', [{ name: 'wk_bless', db: -4, rate: 1.2 }], { there: true, minor: true }),
  /* Schutzrune: Der Wurf hat seinen Klang, hier schließt sich der Kreis */ ward: G('', 0.5, 'sh_gain', [{ name: 'sh_gain', db: 2, rate: 0.85, when: 0.1 }]),
};
/** Weitere Klänge hinter einer Wirkung oder einem Begleiter: Sog, Implosion, Fangeisen */
const MORE: Record<string, string[]> = { lg_void_heart: ['wk_pull_loop', 'ar_rift_shut'], g_split_pull: ['wk_pull_loop'], g_leap_pull: ['wk_pull_loop'], b_third_verse: ['ar_missile'], c_hunter: ['co_trap_set', 'co_trap_snap'] };
const BY_EFFECT = new Map<string, string[]>(Object.entries(MORE)); for (const g of Object.values(GIFTS)) for (const id of g.of) if (id) BY_EFFECT.set(id, [...new Set([...(BY_EFFECT.get(id) ?? []), ...g.coats.map((c) => c.name)])]);
/** Klänge zu einer Wirkung oder einem Begleiter */ export const giftsOf = (id: string): string[] => BY_EFFECT.get(id) ?? [];
/** Was die eigenen Talente, Segen und Fundstücke und die Begleiter brauchen. Beim Koop-Gast fehlt setup: Dort lädt es beim ersten Mal nach. */
export const giftSounds = (me: Actor | undefined, team: readonly Actor[]): string[] => [...new Set([...(me?.setup?.effects ?? []).flatMap((e) => giftsOf(e.id)), ...team.filter((a) => a.kind === 'companion').flatMap((a) => giftsOf(a.defId))])];

/** So nah am eigenen Helden gilt es als eigenes, m */ const MINE = 1; const ALLY = -4, FLAT: never[] = [];
/** true, wenn der Effekt damit erledigt ist */
export function gift(e: Extract<SimEvent, { type: 'fx' }>, me: Actor | undefined, desk: Desk): boolean {
  const g = GIFTS[e.fx]; if (!g) return false; const own = !!me && (Math.hypot(e.x - me.x, e.z - me.z) < MINE || g.of.some((id) => me.setup?.effects?.some((x) => x.id === id))), at = g.there && e.x2 !== undefined && e.z2 !== undefined ? { x: e.x2, z: e.z2 } : { x: e.x, z: e.z };
  g.coats.forEach((c, i) => desk.play({ name: c.name, bus: own ? 'own' : 'ally', prio: g.minor ? PRIO.back : PRIO.normal, at, db: (c.db ?? 0) + (own ? 0 : ALLY), rate: c.rate, when: c.when, fallback: i ? undefined : g.instead, limits: i ? FLAT : [{ key: `gift:${e.fx}`, every: g.every }] })); return true;
}
