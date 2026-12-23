/** Klang der fünf Zwischengegner aus dem vorhandenen Vorrat: Ansage und Schlag je Fähigkeit, Auftritt, Wendung, Fall, dazu eigene Laute. */
import type { MidbossId } from '../contracts/ids';
import type { Actor, SimEvent } from '../contracts/sim';
import { PRIO, type Desk, type Prio, type Scene } from './desk';

interface Hit { name: string; db?: number; rate?: number; when?: number }
const H = (name: string, db = 0, rate = 1, when = 0): Hit => ({ name, db, rate, when });
/** Eigene Laute je Figur, gebaut von tools/audio/zwischen.py: keine Kehle aus dem übrigen Spiel. Worte und Ausholen, Schmerz bei schweren Treffern. */
export type Cry = 'intro' | 'attack' | 'hurt' | 'turn' | 'death';
export const CRY: Record<MidbossId, Record<Cry, string>> = {
  raven_hunter: { intro: 'mb_raven_intro', attack: 'mb_raven_attack', hurt: 'mb_raven_hurt', turn: 'mb_raven_turn', death: 'mb_raven_death' },
  wall_captain: { intro: 'mb_captain_intro', attack: 'mb_captain_attack', hurt: 'mb_captain_hurt', turn: 'mb_captain_turn', death: 'mb_captain_death' },
  high_priest: { intro: 'mb_priest_intro', attack: 'mb_priest_attack', hurt: 'mb_priest_hurt', turn: 'mb_priest_turn', death: 'mb_priest_death' },
  chain_smith: { intro: 'mb_smith_intro', attack: 'mb_smith_attack', hurt: 'mb_smith_hurt', turn: 'mb_smith_turn', death: 'mb_smith_death' },
  chain_master: { intro: 'mb_master_intro', attack: 'mb_master_attack', hurt: 'mb_master_hurt', turn: 'mb_master_turn', death: 'mb_master_death' },
};
/** Ein Mund: Ruf beim Ausholen und Schmerz höchstens so oft in s */ const BREATH = 2.6, ACHE = 1.8; /** Der erste Satz erscheint kurz nach dem Auftritt */ const FIRST = 0.55;
/** Klang einer Fläche, sobald sie scharf wird; `every` fasst Bahnen zusammen. Alle übrigen Flächen: zones.ts */
const LANDS: Record<string, { name: string; db: number; every: number }> = { iron_snare: { name: 'mb_snare_set', db: 0, every: 0.12 }, raven_dive: { name: 'mb_ravens_dive', db: 0, every: 0.3 }, chain_hand: { name: 'mb_chain_hit', db: 0, every: 0.2 } };
/** Sorgt fürs Vorladen: was ihm außer den Lauten gehört */ const GEAR: Partial<Record<MidbossId, string[]>> = { raven_hunter: ['mb_snare_set', 'mb_snare_snap', 'mb_ravens_dive'], chain_smith: ['mb_hook_throw'], chain_master: ['mb_chain_hit'] };
/** Fähigkeit -> beim Ausholen, beim Wirken. Die Warnung selbst kommt aus danger.ts, der Einschlag am Boden aus zones.ts. */
export const MID_CUES: Record<string, { say?: Hit[]; hit?: Hit[] }> = {
  rh_thrust: { hit: [H('swing_big', 0, 1.18)] }, rh_hook: { hit: [H('swing_big', 1, 0.95)] }, rh_rush: { hit: [H('swing_big', 3, 0.72)] }, rh_snares: { hit: [H('sp_throw', 2), H('hit_metal', -7, 1.2, 0.12)] }, rh_ravens: { say: [H('sig_ravens', 4)], hit: [H('sp_throw', 0, 0.75)] }, rh_flock: { say: [H('sig_ravens', 2, 1.12)] },
  wc_thrust: { hit: [H('swing_big', 0, 1.1)] }, wc_bash: { hit: [H('guard_hit', 2, 0.78)] }, wc_plant: { hit: [H('swing_big', 2, 0.78)] }, wc_salvo: { hit: [H('bow', 2, 0.9), H('bow', 0, 1, 0.07), H('bow', -2, 1.1, 0.15)] }, wc_hunt: { hit: [H('bow', 2), H('bow', -2, 1.12, 0.1)] }, wc_call: { hit: [H('gate_portcullis_open', -4, 1.1)] },
  hp_lances: { hit: [H('do_tear', 1, 0.9)] }, hp_staff: { hit: [H('do_whip', 0, 0.9)] }, hp_basins: { hit: [H('do_gurgle', 2)] }, hp_surge: { say: [H('do_gurgle', 3, 0.7)], hit: [H('slam', -4, 1.1)] }, hp_tide: { hit: [H('do_wave_go', 0)] }, hp_guard: { hit: [H('do_drown_up', -1, 1.05)] },
  cs_hammer: { hit: [H('boss_ash_tyrant_hammer', -3, 1.14)] }, cs_hammer2: { hit: [H('boss_ash_tyrant_hammer', -4, 1.22)] }, cs_back: { hit: [H('swing_big', 3, 0.8)] }, cs_hook: { hit: [H('mb_hook_throw')] }, cs_lay: { hit: [H('chain_break', 1, 0.82)] }, cs_mend: { hit: [H('foe_heal', 0, 0.9)] },
  cm_lash: { hit: [H('swing_big', -2, 1.05), H('mb_chain_hit', 0, 1.06, 0.03)] }, cm_whirl: { hit: [H('swing_big', 3, 0.74), H('mb_chain_hit', -2, 0.9)] }, cm_shackle: { hit: [H('sp_throw', 1, 0.9)] }, cm_cage: { hit: [H('gate_portcullis_close', -2, 1.15)] }, cm_clock: { hit: [H('chain_break', 0, 0.72)] }, cm_rain: { hit: [H('chain_break', 2, 0.6), H('slam', -2, 0.9)] },
};
/** Auftritt, Wendung, Fall */
export const MID_MOMENTS: Record<MidbossId, Record<'intro' | 'turn' | 'down', Hit[]>> = {
  raven_hunter: { intro: [H('sig_ravens', 6)], turn: [H('sig_ravens', 7, 0.9), H('foe_blink', 0, 0.8, 0.2)], down: [H('elite_death'), H('sig_ravens', 3, 1.05, 0.4)] },
  wall_captain: { intro: [H('gate_portcullis_close', 0, 0.9), H('guard_hit', 0, 0.7, 0.9)], turn: [H('guard_break', 2, 0.8), H('bow', 0, 0.9, 0.7)], down: [H('elite_death'), H('hit_metal', 0, 0.6, 0.5)] },
  high_priest: { intro: [H('do_drown_up', 1, 0.85)], turn: [H('boss_drowned_oracle_geyser', 0, 0.8), H('do_drown_up', 0, 0.75, 0.3)], down: [H('elite_death'), H('do_drain', -2, 1.1, 0.3)] },
  chain_smith: { intro: [H('forge_hammer', 4, 0.8), H('chain_break', -2, 0.8, 0.7)], turn: [H('at_white', 0, 1.1), H('forge_hammer', 5, 0.7, 0.4)], down: [H('elite_death', 0, 0.9), H('chain_break', 2, 0.7, 0.4)] },
  chain_master: { intro: [H('chain_break', 1, 0.66), H('chain_break', -3, 0.9, 0.8)], turn: [H('eclipse_blast', -6, 0.9), H('chain_break', 3, 0.55, 0.15)], down: [H('elite_death', 0, 0.9), H('chain_break', 3, 0.5, 0.3)] },
};
/** Jeder Hammerschlag beim Flicken: Beginn, Takt in s */ const MEND = { id: 'cs_mend', from: 0.35, gap: 0.55, cue: H('forge_hammer', 3, 0.92) };
const FELL = [{ key: 'midboss', every: 0.4 }];

/** Alles, was ein Zwischengegner außer Zeichen, Material und Familie braucht */
export const midbossCues = (id: MidbossId, abilities: readonly string[]): string[] => [...new Set([...Object.values(CRY[id]), ...(GEAR[id] ?? []), ...abilities.flatMap((a) => [...(MID_CUES[a]?.say ?? []), ...(MID_CUES[a]?.hit ?? []), ...(a === MEND.id ? [MEND.cue] : [])].map((h) => h.name)), ...Object.values(MID_MOMENTS[id]).flat().map((h) => h.name)])];

export class Midbosses {
  /** nächster Hammerschlag je Schmied */ private strokes = new Map<number, number>();
  /** Flächen, die schon geklungen haben oder noch warnen */ private zones = new Map<number, boolean>();
  reset() { this.strokes.clear(); this.zones.clear(); }
  private cry(a: Actor, c: Cry, desk: Desk, every = 0, when = 0) { if (!every) desk.stop(`cry:${a.id}`, 0.06); desk.play({ name: CRY[a.midboss!.id][c], bus: 'boss', prio: every ? PRIO.own : PRIO.key, at: { x: a.x, z: a.z }, when, id: `cry:${a.id}`, limits: every ? [{ key: `cry:${a.id}`, every }] : [] }); }
  /** Schwerer Treffer: er schreit auf, wenn er nicht gerade ruft */ struck(a: Actor, desk: Desk) { if (a.midboss && a.midboss.transition <= 0) this.cry(a, 'hurt', desk, ACHE); }
  private say(l: readonly Hit[], a: { x: number; z: number }, desk: Desk, prio: Prio = PRIO.own, limits: { key: string; every: number }[] = []) { for (const h of l) desk.play({ name: h.name, bus: 'boss', prio, at: { x: a.x, z: a.z }, db: h.db, rate: h.rate, when: h.when, limits }); }
  /** @returns wahr, wenn damit alles gesagt ist */
  handle(e: SimEvent, find: (id: number) => Actor | undefined, desk: Desk): boolean {
    if (e.type === 'midboss') { const a = find(e.actorId); if (a) { this.say(MID_MOMENTS[e.midboss][e.what], a, desk, PRIO.key); this.cry(a, e.what === 'down' ? 'death' : e.what, desk, 0, e.what === 'intro' ? FIRST : 0); } if (e.what !== 'down') desk.duck.trigger('bossPhase'); return true; }
    if (e.type === 'death') return !!find(e.actorId)?.midboss; // der Fall ist schon erzählt
    if (e.type === 'fx' && e.fx === 'snare_snap') { desk.play({ name: 'mb_snare_snap', bus: 'foe', prio: PRIO.key, at: { x: e.x, z: e.z }, limits: [] }); return true; }
    if (e.type !== 'cast') return false; const a = find(e.actorId), c = a?.midboss && MID_CUES[e.ability]; if (!a || !c) return false;
    if (e.phase === 'windup' && e.ability !== MEND.id) this.cry(a, 'attack', desk, BREATH);
    const l = e.phase === 'windup' ? c.say : c.hit; if (l) this.say(l, a, desk); return e.phase === 'active' && !!c.hit;
  }
  update(s: Scene, desk: Desk) {
    for (const z of s.g.state.zones) { // gelesen am Zustand: So hört es auch der Koop-Gast
      const l = LANDS[z.look]; if (!l || this.zones.get(z.id)) continue; if (z.t < z.arm) { this.zones.set(z.id, false); continue; } if (this.zones.has(z.id)) desk.play({ name: l.name, bus: 'foe', prio: PRIO.own, at: { x: z.x, z: z.z }, db: l.db, limits: [{ key: `zone:${l.name}`, every: l.every }] }); this.zones.set(z.id, true);
    }
    if (this.zones.size > 80) for (const id of this.zones.keys()) if (!s.g.state.zones.some((z) => z.id === id)) this.zones.delete(id);
    for (const a of s.g.state.actors) {
      if (!a.midboss || a.dead) continue; const act = a.action; if (act?.id !== MEND.id || act.phase !== 'windup') { this.strokes.delete(a.id); continue; }
      const next = this.strokes.get(a.id) ?? MEND.from; if (act.t < next) { if (!this.strokes.has(a.id)) this.strokes.set(a.id, next); continue; } this.strokes.set(a.id, next + MEND.gap); this.say([MEND.cue], a, desk, PRIO.own, FELL);
    }
  }
}
