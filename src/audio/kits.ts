import './standIns';
import { classKin, type Element, type StatusId } from '../contracts/ids';
import type { AbilityDef } from '../contracts/defs';
import type { Actor, SimEvent } from '../contracts/sim';
import { Abilities, Classes, Synergies } from '../sim/registry';
import { shapeHits } from '../sim/combat/shapes';
import { PRIO, type Cue, type Desk, type Limit, type Point, type Scene } from './desk';
import { impactSound } from './hits';
import { MANIFEST } from './manifest';

/**
 * Fähigkeiten, Ultimates und schwere Angriffe der Helden als Daten (docs/SOUNDDESIGN.md, 2.3): Ansage beim Ausholen, Zeichen beim Wirken, Ausklang über fx.
 * Vom Partner hört man nur das Zeichen, 5 dB leiser.
 */
export interface Step {
  name: string; db?: number; when?: number; rate?: number; /** nach so vielen s ausblenden */ len?: number; /** endet so viele s nach dem Auslöser */ end?: number; /** nur am eigenen Helden */ mine?: boolean; prio?: Cue['prio'];
}
type Entry = string | Step;
export interface Kit { /** ersetzt die Ansage der Klasse */ say?: Entry[]; /** Ansage läuft so viele s über das Wirken hinaus */ hang?: number; on: Entry[] }
const S = (name: string, o: Omit<Step, 'name'> = {}): Step => ({ name, ...o });
export const KITS: Record<string, Kit> = {
  // Wächter
  shield_bash: { on: ['ab_shield_bash'] }, earthsplitter: { on: ['gu_rift'] }, unyielding: { on: ['gu_unyielding'] }, challenge: { on: ['gu_challenge'] }, iron_charge: { on: ['gu_charge'] }, warding_banner: { on: ['gu_banner'] }, oath_link: { on: ['gu_oath'] }, judgement_leap: { on: ['gu_leap'] },
  bulwark: { on: ['gu_dome', S('ab_bulwark', { db: -6, mine: true })] }, wrath_of_oath: { on: ['ab_wrath_of_oath'] },
  sword_shield_h: { say: ['swing_big'], on: [S('gu_eid', { db: -4, rate: 1.08 })] }, hammer_h: { say: ['swing_big'], on: [S('gu_eid', { rate: 0.92, db: -1 })] }, greatsword_h: { say: ['swing_big'], on: [S('gu_eid', { db: -3 })] },
  // Schattenläuferin
  shadowstrike: { on: ['sh_step'] }, deathblades: { on: [] }, miststep: { on: ['ab_miststep'] }, markprey: { on: ['sh_mark'] }, venom_fan: { on: ['sh_fan'] }, shadow_snare: { on: ['sh_snare_set'] }, blade_storm: { on: ['ab_blade_storm'] }, execution: { on: [S('sh_step', { db: -4 })] },
  dance_of_darkness: { on: ['ab_dance_of_darkness'] }, night_of_knives: { on: ['sh_clone', S('ab_night_of_knives', { db: -3, when: 0.06, mine: true })] },
  daggers_h: { on: [S('sh_stab', { when: 0.07, db: -2 }), S('sh_stab', { when: 0.14 })] }, shortsword_h: { on: [S('sh_stab', { rate: 0.86, when: 0.08 })] }, shadowblades_h: { on: [S('sh_flurry_end', { db: -1 })] },
  // Arkanist
  arcane_missiles: { on: [] }, frost_nova: { on: ['ab_frost_nova'] }, void_rift: { on: ['ar_rift_open', S('ar_rift_pull', { when: 0.15, prio: PRIO.back, mine: true })] }, flame_circle: { on: ['ar_ring'] }, chain_lightning: { on: ['ab_chain_lightning'] }, phase_step: { on: ['ar_blink'] }, sky_tear: { on: ['ar_sky'] }, starfall: { on: [S('ar_star_fall', { end: 1.1 })] },
  eclipse_nova: { say: ['ar_nova_in'], hang: 0.8, on: [] }, absolute_zero: { on: ['ab_absolute_zero'] },
  staff_h: { on: ['ar_prism'] }, runefocus_h: { on: [S('ar_prism', { rate: 1.14 })] }, crystal_h: { on: [S('ar_prism', { rate: 0.88 })] },
  // Seelenruferin
  soul_spark: { on: ['so_spark'] }, spirit_guardian: { on: ['so_guard'] }, soul_bind: { on: ['so_bind'] }, life_return: { on: ['so_life'] }, lament: { on: ['so_lament', S('ab_lament', { db: -3, mine: true })] }, soul_well: { on: ['so_well'] }, grave_grasp: { on: ['so_grasp'] }, soul_exchange: { on: ['so_exchange'] },
  army_of_lost: { on: ['ab_army_of_lost'] }, requiem: { on: ['so_requiem_hit', S('ab_requiem', { db: -3, mine: true })] },
  soulstaff_h: { on: [S('so_drum', { rate: 1.1 })] }, totem_h: { on: [S('so_drum', { rate: 0.9 })] }, cursedbook_h: { on: ['so_drum'] },
  // Spezialwürfe
  sp_firebomb: { say: [], on: ['sp_throw'] }, sp_smoke: { say: [], on: ['sp_throw'] }, sp_frostflask: { say: [], on: ['sp_throw'] }, sp_ward: { say: [], on: ['sp_ward_set'] }, sp_soulbell: { say: [], on: ['sp_soulbell_hit'] },
};
interface Fx { /** Fähigkeit, deren letzter Anwender als Urheber gilt; leer = nächster Held */ of: string; name: string; db?: number; rate?: number; every?: number; /** Versatz je weiterem im selben Bild */ step?: number }
const F = (of: string, name: string, o: Omit<Fx, 'of' | 'name'> = {}): Fx => ({ of, name, ...o });
/** Folgezeichen einer Fähigkeit: Effekt -> Klang */
export const KIT_FX: Record<string, Fx> = {
  aftershock: F('earthsplitter', 'gu_rift', { rate: 0.85, db: -3 }), judgement_leap: F('judgement_leap', 'gu_land'), oath_fury: F('wrath_of_oath', 'gu_wrath_wave'),
  shadowstrike: F('shadowstrike', 'sh_stab'), shadow_cut: F('shadowstrike', 'sh_stab', { db: -3 }), deathblades: F('deathblades', 'sh_flurry', { every: 0.05 }), deathblades_end: F('deathblades', 'sh_flurry_end'), prey_claimed: F('markprey', 'sh_claimed'), snare_burst: F('shadow_snare', 'sh_snare_snap'),
  blade_storm: F('blade_storm', 'sh_flurry', { every: 0.12, db: -1 }), execution: F('execution', 'sh_exec'), execution_reset: F('execution', 'sh_exec_reset'), dance_cut: F('dance_of_darkness', 'sh_flurry', { every: 0.08 }), dance_finale: F('dance_of_darkness', 'sh_flurry_end', { db: 4 }),
  void_implosion: F('void_rift', 'ar_rift_shut'), chain_lightning: F('chain_lightning', 'ar_chain', { step: 0.07 }), phase_burst: F('phase_step', 'imp_arcane', { db: 3 }), meteor_impact: F('starfall', 'ar_star_hit', { every: 0.08 }), eclipse_nova: F('eclipse_nova', 'ar_nova_out'), absolute_zero: F('absolute_zero', 'ar_zero_out'),
  soul_link: F('soul_bind', 'so_bind', { db: -5, every: 0.5 }), soul_return: F('soul_spark', 'so_exchange', { db: -8, every: 0.8 }), soul_rise: F('army_of_lost', 'so_army_rise', { every: 0.05, step: 0.09 }), spirit_arrival: F('spirit_guardian', 'so_drum', { db: -7 }), summon_fade: F('', 'sum_out', { every: 0.2 }),
};
/** Fähigkeiten, deren Geister wieder vergehen */ const SUMMONS = ['night_of_knives', 'spirit_guardian', 'army_of_lost'];
/** Taktgeber in Flächen: Klang je so viele s, solange ein Held oder Gegner darin steht */
export const ZONE_TICK: Record<string, [name: string, every: number]> = { soul_well: ['so_well_tick', 1], grave_hands: ['so_grasp_tick', 0.5] };
/** Geschosse, die beim Entstehen klingen */ export const LAUNCH: Record<string, [name: string, rate: number]> = { arcane_missile: ['ar_missile', 1], arcane_comet: ['ar_missile', 0.8], /* dritter Vers: drei Sterne */ verse_star: ['ar_missile', 1.25], /* Fundstücke */ caught_net: ['swing_big', 1.3], crescent: ['wk_crescent', 1], dagger: ['sp_throw', 1.28] };

const list = (l: Entry[]): Step[] => l.map((x) => (typeof x === 'string' ? { name: x } : x));
const COMPILED = new Map(Object.entries(KITS).map(([id, k]) => [id, { say: k.say && list(k.say), hang: k.hang ?? 0, on: list(k.on) }]));
const has = (n: string) => !!MANIFEST.sfx[n]?.length;
/** Klang eines leichten Angriffs: Waffe, sonst allgemein nach Art */
export function lightSound(d: Pick<AbilityDef, 'id' | 'anim'>): string { const w = /^(.+)_l\d+$/.exec(d.id)?.[1], n = `wp_${w === 'crystal' ? 'crystal2' : w}`; return w && has(n) ? n : d.anim === 'bow' ? 'bow' : 'swing_light'; }
/** Feuer trifft Eis oder Wasser: Es verdampft. */ const STEAM = 'steam_burst';
/** Alle Klänge einer Fähigkeit samt Folgezeichen, zum Vorladen */
export function kitOf(id: string): string[] {
  const k = COMPILED.get(id), d = Abilities.find(id); if (!k) return d?.slot === 'light' ? [lightSound(d)] : [];
  const cls = d?.classId ?? classOf(id); return [...(k.say ?? (cls ? [say(d!, cls)] : [])).map((x) => (typeof x === 'string' ? x : x.name)), ...k.on.map((x) => x.name), ...Object.values(KIT_FX).filter((f) => f.of === id).map((f) => f.name), ...(EXTRA[id] ?? [])];
}
/** Was vom Partner zu hören sein muss: das Zeichen, oder wo es keines gibt der erste Folgeklang. Der Rest kommt nach dem ersten Mal dazu. */
export function signsOf(id: string): string[] { const k = COMPILED.get(id), on = k?.on.filter((x) => !x.mine).map((x) => x.name) ?? []; if (k?.hang && k.say) on.push(...k.say.map((x) => x.name), ...Object.values(KIT_FX).filter((f) => f.of === id).map((f) => f.name)); return on.length ? on : [Object.values(KIT_FX).find((f) => f.of === id)?.name ?? EXTRA[id]?.[0]].filter((x): x is string => !!x); }
const EXTRA: Record<string, string[]> = { soul_well: ['so_well_tick', 'zl_ward'], grave_grasp: ['so_grasp_tick'], arcane_missiles: ['ar_missile'], frost_nova: ['ar_frost_echo'], absolute_zero: ['ar_frost_echo', 'zl_frost'], flame_circle: ['zl_fire'], iron_charge: ['zl_fire'], bulwark: ['zl_ward'], warding_banner: ['zl_ward'], sp_smoke: ['sp_smoke_burst', 'zl_dark'], sp_firebomb: ['ex_small'], night_of_knives: ['sum_out'], spirit_guardian: ['sum_out'], army_of_lost: ['sum_out'] };
const classOf = (id: string) => Classes.all().find((c) => c.abilities.some((a) => a.id === id) || c.ultimates.some((a) => a.id === id) || c.weapons.some((w) => w.heavy === id))?.id;
const say = (d: AbilityDef, cls: string) => (d.slot === 'ultimate' ? `cs_${classKin(cls)}_ult` : `cs_${classKin(cls)}`);

/** Fast Stille zwischen Ansage und Entladung eines Ultimates */ const GAP = 0.08;
const ALLY = -5; /** Luftschlag: getroffen, daneben, Geschoss */ const SWING = { hit: -1, miss: 4, shot: 1 } as const;
/** Zustand oder Element, aus dem eine Synergie besteht */
const OF_STATUS: Partial<Record<StatusId, Element>> = { freeze: 'ice', chill: 'ice', wet: 'ice', mark: 'shadow', weaken: 'shadow', soulbind: 'spirit', poison: 'poison', shock: 'lightning', burn: 'fire' };
export function synergyElements(id: string): string[] {
  const d = Synergies.find(id); if (!d) return []; const a = d.trigger.element?.length === 1 ? d.trigger.element[0]! : d.element, b = d.setup.status?.map((x) => OF_STATUS[x]).find(Boolean) ?? d.element; return [...new Set([a, b].map(impactSound))].filter((x): x is string => !!x);
}

export class Kits {
  /** letzter Anwender je Fähigkeit und Zeit */ private last = new Map<string, { id: number; at: number }>(); private said: string | null = null; private light: { d: AbilityDef; a: Actor } | null = null; private count = new Map<string, number>(); private time = 0;
  private pulse = new Map<number, number>();
  reset() { this.last.clear(); this.said = this.light = null; this.count.clear(); this.pulse.clear(); }

  cast(e: Extract<SimEvent, { type: 'cast' }>, a: Actor, d: AbilityDef, me: Actor | undefined, desk: Desk) {
    const own = a.id === me?.id, k = COMPILED.get(d.id);
    if (e.phase === 'windup') { if (own && d.slot !== 'light') this.announce(a, d, k, desk); else if (!own && k?.hang) for (const s of k.say ?? []) desk.play({ name: s.name, bus: 'ally', prio: PRIO.own, at: { x: a.x, z: a.z }, db: ALLY, end: d.windup + k.hang - GAP, limits: STEP }); return; }
    this.last.set(d.id, { id: a.id, at: this.time });
    if (d.slot === 'light') { if (own) this.light = { d, a }; else desk.play({ name: lightSound(d), bus: 'ally', prio: PRIO.back, at: { x: a.x, z: a.z }, db: ALLY, limits: SWINGS }); return; }
    if (!k) { desk.play({ name: a.kind === 'summon' || a.kind === 'companion' ? friend(d) : 'swing_big', bus: own ? 'own' : 'ally', prio: a.ownerId === me?.id && me ? PRIO.own : PRIO.normal, at: { x: a.x, z: a.z }, db: ALLY, limits: GHOSTS }); return; }
    if (own && this.said !== d.id && !(d.windup > 0)) this.announce(a, d, k, desk); this.said = null; if (own && d.slot === 'ultimate') desk.duck.trigger('ultimate', 0.5 + k.hang);
    for (const s of k.on) if (own || !s.mine) this.step(s, own, a, d, desk);
  }
  /** Ansage der Klasse, auf das Ausholen geschnitten; vor der Entladung eines Ultimates bleibt eine Lücke. */
  private announce(a: Actor, d: AbilityDef, k: ReturnType<typeof COMPILED.get>, desk: Desk) {
    const big = d.slot === 'ultimate', wait = d.windup + (k?.hang ?? 0), names = k?.say ?? [{ name: say(d, a.defId) } as Step]; this.said = d.id; if (big) desk.duck.trigger('ultimate', wait + 0.5);
    for (const s of names) desk.play({ name: s.name, bus: 'own', prio: PRIO.own, db: s.db, id: 'say', limits: SAY, ...(big ? { end: wait - GAP } : { len: Math.max(0.1, wait) }) });
  }
  private step(s: Step, own: boolean, a: Point & { id?: number }, d: AbilityDef, desk: Desk) {
    desk.play({ name: s.name, bus: own ? 'own' : 'ally', prio: s.prio ?? (own ? PRIO.own : PRIO.normal), at: own ? undefined : { x: a.x, z: a.z }, db: (s.db ?? 0) + (own ? 0 : ALLY), rate: s.rate, when: s.when, len: s.len, end: s.end, send: d.slot === 'ultimate' ? 1 : own ? 0.6 : undefined, limits: STEP, fallback: impactSound(d.element) ?? 'swing_big' });
  }
  /** true, wenn der Effekt zu einer Fähigkeit gehört */
  fx(e: Extract<SimEvent, { type: 'fx' }>, me: Actor | undefined, desk: Desk): boolean {
    const f = KIT_FX[e.fx]; if (!f) return false; const by = this.last.get(f.of); if (f.of && !by) return false; const own = !!me && (f.of ? by!.id === me.id : Math.hypot(e.x - me.x, e.z - me.z) < 6); if (e.fx === 'summon_fade' ? !SUMMONS.some((id) => this.last.get(id)?.id === me?.id) : !own && f.of && !signsOf(f.of).includes(f.name)) return true; /* vom Partner nur das Zeichen; mehr liegt auch nicht bereit */ const n = f.step ? this.count.get(e.fx) ?? 0 : 0; if (f.step) { this.count.set(e.fx, n + 1); if (n > 5) return true; }
    desk.play({ name: f.name, bus: own ? 'own' : 'ally', prio: own ? (n ? PRIO.normal : PRIO.own) : PRIO.back, at: { x: e.x, z: e.z }, db: (f.db ?? 0) + (own ? 0 : ALLY) - n, rate: f.rate, when: f.step ? n * f.step : undefined, send: own ? 0.6 : undefined, limits: f.every ? [{ key: `fx:${e.fx}`, every: n ? 0 : f.every }] : STEP }); return true;
  }
  synergy(e: Extract<SimEvent, { type: 'synergy' }>, me: Actor | undefined, desk: Desk) {
    const mine = e.byId === me?.id || e.withId === me?.id, bus = mine ? 'own' : 'ally', at = { x: e.x, z: e.z }, db = mine ? 0 : ALLY;
    desk.play({ name: 'sy_core', bus, prio: PRIO.own, at, db, send: 0.8, limits: SPARK }); for (const n of synergyElements(e.id)) desk.play(e.id === STEAM && n === 'imp_fire' ? { name: 'steam_hiss', bus, prio: PRIO.normal, at, db: db + 3, when: 0.02, limits: STEP, fallback: n } : { name: n, bus, prio: PRIO.normal, at, db: db + 3, when: 0.02, limits: STEP });
    if (e.withId && e.withId !== e.byId && mine) desk.play({ name: 'sy_coop', bus, prio: PRIO.own, at, when: 0.05, send: 0.8, limits: COOP });
  }
  /** Nach allen Ereignissen des Bildes. `landed`: eigener Treffer in diesem Bild. */
  update(s: Scene, landed: boolean, desk: Desk) {
    this.time = s.now; this.count.clear(); const me = s.me;
    if (this.light) { const { d, a } = this.light, shot = !d.hits?.length; desk.play({ name: lightSound(d), bus: 'own', prio: PRIO.normal, db: shot ? SWING.shot : landed || reaches(d, a, s) ? SWING.hit : SWING.miss }); this.light = null; }
    if (this.said && me && me.action?.id !== this.said) { desk.stop('say', 0.04); this.said = null; } // abgebrochen
    for (const z of s.g.state.zones) {
      const t = ZONE_TICK[z.look]; if (!t || z.team !== 'heroes' || z.t < z.arm) continue; if (s.now < (this.pulse.get(z.id) ?? 0)) continue; this.pulse.set(z.id, s.now + t[1]); if (!s.g.state.actors.some((a) => !a.dead && (z.look === 'soul_well') === (a.team === 'heroes') && shapeHits(z.shape, z.x, z.z, z.rot, a.x, a.z, a.radius))) continue;
      const own = z.ownerId === me?.id; desk.play({ name: t[0], bus: own ? 'own' : 'ally', prio: PRIO.back, at: { x: z.x, z: z.z }, db: own ? 0 : ALLY, limits: STEP });
    }
    if (this.pulse.size > 40) for (const [id, t] of this.pulse) if (s.now - t > 5) this.pulse.delete(id);
  }
}
/** Leichte Hiebe der Partner zusammen */ const SWINGS = [{ key: 'swing:ally', every: 0.4 }], SPARK: Limit[] = [{ key: 'synergy', every: 0.3 }], SAY = [{ key: 'say', every: 0.05 }], STEP: never[] = [], COOP = [{ key: 'coop', every: 0.5 }], /** Schläge von Geistern und Begleitern */ GHOSTS = [{ key: 'ghosts', every: 0.2 }];
/** Trifft der Luftschlag gleich jemanden? */
const reaches = (d: AbilityDef, a: Actor, s: Scene) => s.g.state.actors.some((t) => t.team === 'foes' && !t.dead && d.hits!.some((h) => shapeHits(h.shape, a.x, a.z, a.facing, t.x, t.z, t.radius)));
/** Begleiter und Geister: leise nach Art */
const friend = (d: AbilityDef) => (d.anim === 'bow' ? 'bow' : impactSound(d.element) ?? 'swing_light');

