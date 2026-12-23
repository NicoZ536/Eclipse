/** Klang der fünf Zwischengegner aus dem vorhandenen Vorrat: Ansage und Schlag je Fähigkeit, Auftritt, Wendung, Fall und eine geliehene Stimme. */
import type { MidbossId } from '../contracts/ids';
import type { Actor, SimEvent } from '../contracts/sim';
import { PRIO, type Desk, type Prio, type Scene } from './desk';

interface Hit { name: string; db?: number; rate?: number; when?: number }
const H = (name: string, db = 0, rate = 1, when = 0): Hit => ({ name, db, rate, when });
/** Bis eigene Aufnahmen da sind: vorhandene Stimme in anderer Tonhöhe. Liegt im Verzeichnis eine eigene, gilt sie. */
export const BORROWED: Record<MidbossId, { who: string; rate: number }> = {
  raven_hunter: { who: 'merchant', rate: 0.84 }, wall_captain: { who: 'ysolde', rate: 0.86 }, high_priest: { who: 'corvin', rate: 0.85 }, chain_smith: { who: 'ash_tyrant', rate: 1.13 }, chain_master: { who: 'fallen_guardian', rate: 1.1 },
};
/** Fähigkeit -> beim Ausholen, beim Wirken. Die Warnung selbst kommt aus danger.ts, der Einschlag am Boden aus zones.ts. */
export const MID_CUES: Record<string, { say?: Hit[]; hit?: Hit[] }> = {
  rh_thrust: { hit: [H('swing_big', 0, 1.18)] }, rh_hook: { hit: [H('swing_big', 1, 0.95)] }, rh_rush: { hit: [H('swing_big', 3, 0.72)] }, rh_snares: { hit: [H('sp_throw', 2), H('hit_metal', -7, 1.2, 0.12)] }, rh_ravens: { say: [H('sig_ravens', 4)], hit: [H('sp_throw', 0, 0.75)] }, rh_flock: { say: [H('sig_ravens', 2, 1.12)] },
  wc_thrust: { hit: [H('swing_big', 0, 1.1)] }, wc_bash: { hit: [H('guard_hit', 2, 0.78)] }, wc_plant: { hit: [H('swing_big', 2, 0.78)] }, wc_salvo: { hit: [H('bow', 2, 0.9), H('bow', 0, 1, 0.07), H('bow', -2, 1.1, 0.15)] }, wc_hunt: { hit: [H('bow', 2), H('bow', -2, 1.12, 0.1)] }, wc_call: { hit: [H('gate_portcullis_open', -4, 1.1)] },
  hp_lances: { hit: [H('do_tear', 1, 0.9)] }, hp_staff: { hit: [H('do_whip', 0, 0.9)] }, hp_basins: { hit: [H('do_gurgle', 2)] }, hp_surge: { say: [H('do_gurgle', 3, 0.7)], hit: [H('slam', -4, 1.1)] }, hp_tide: { hit: [H('do_wave_go', 0)] }, hp_guard: { hit: [H('do_drown_up', -1, 1.05)] },
  cs_hammer: { hit: [H('boss_ash_tyrant_hammer', -3, 1.14)] }, cs_hammer2: { hit: [H('boss_ash_tyrant_hammer', -4, 1.22)] }, cs_back: { hit: [H('swing_big', 3, 0.8)] }, cs_hook: { hit: [H('sp_throw', 3, 0.8), H('chain_break', -1, 1.2, 0.08)] }, cs_lay: { hit: [H('chain_break', 1, 0.82)] }, cs_mend: { hit: [H('foe_heal', 0, 0.9)] },
  cm_lash: { hit: [H('swing_big', 0, 1.05), H('chain_break', -4, 1.35, 0.05)] }, cm_whirl: { hit: [H('swing_big', 3, 0.74), H('chain_break', -4, 1.1)] }, cm_shackle: { hit: [H('sp_throw', 1, 0.9)] }, cm_cage: { hit: [H('gate_portcullis_close', -2, 1.15)] }, cm_clock: { hit: [H('chain_break', 0, 0.72)] }, cm_rain: { hit: [H('chain_break', 2, 0.6), H('slam', -2, 0.9)] },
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
export const midbossCues = (id: MidbossId, abilities: readonly string[]): string[] => [...new Set([...abilities.flatMap((a) => [...(MID_CUES[a]?.say ?? []), ...(MID_CUES[a]?.hit ?? []), ...(a === MEND.id ? [MEND.cue] : [])]), ...Object.values(MID_MOMENTS[id]).flat()].map((h) => h.name))];

export class Midbosses {
  /** nächster Hammerschlag je Schmied */ private strokes = new Map<number, number>();
  reset() { this.strokes.clear(); }
  private say(l: readonly Hit[], a: { x: number; z: number }, desk: Desk, prio: Prio = PRIO.own, limits: { key: string; every: number }[] = []) { for (const h of l) desk.play({ name: h.name, bus: 'boss', prio, at: { x: a.x, z: a.z }, db: h.db, rate: h.rate, when: h.when, limits }); }
  /** @returns wahr, wenn damit alles gesagt ist */
  handle(e: SimEvent, find: (id: number) => Actor | undefined, desk: Desk): boolean {
    if (e.type === 'midboss') { const a = find(e.actorId); if (a) this.say(MID_MOMENTS[e.midboss][e.what], a, desk, PRIO.key); if (e.what !== 'down') desk.duck.trigger('bossPhase'); return true; }
    if (e.type === 'death') return !!find(e.actorId)?.midboss; // der Fall ist schon erzählt
    if (e.type !== 'cast') return false; const a = find(e.actorId), c = a?.midboss && MID_CUES[e.ability]; if (!a || !c) return false;
    const l = e.phase === 'windup' ? c.say : c.hit; if (l) this.say(l, a, desk); return e.phase === 'active' && !!c.hit;
  }
  update(s: Scene, desk: Desk) {
    for (const a of s.g.state.actors) {
      if (!a.midboss || a.dead) continue; const act = a.action; if (act?.id !== MEND.id || act.phase !== 'windup') { this.strokes.delete(a.id); continue; }
      const next = this.strokes.get(a.id) ?? MEND.from; if (act.t < next) { if (!this.strokes.has(a.id)) this.strokes.set(a.id, next); continue; } this.strokes.set(a.id, next + MEND.gap); this.say([MEND.cue], a, desk, PRIO.own, FELL);
    }
  }
}
