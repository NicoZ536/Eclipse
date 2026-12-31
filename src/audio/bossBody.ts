import type { BossId } from '../contracts/ids';
import type { Actor } from '../contracts/sim';
import { PRIO, type Desk, type Scene } from './desk';
import { LENDERS, bodyOf, byKin } from './wardens';

/**
 * Der Körper eines Bosses (docs/SOUNDDESIGN.md, 4): Atem, solange er kniet, leise Lebenszeichen zwischen zwei Angriffen, ein Laut auf
 * schwere Treffer. Beiwerk, das jedem Angriff weicht: Holt er aus, bricht der Atem ab.
 */
interface Sigh { name: string; rate: number; db: number }
const S = (name: string, rate = 1, db = 0): Sigh => ({ name, rate, db });
/** Solange er offen liegt: Laute im Wechsel … */
export const KNEEL: Partial<Record<BossId, Sigh[]>> = { fallen_guardian: [S('fg_breath', 0.9, 4), S('mt_plate', 0.66, 3)], frost_nurse: [S('do_breath', 0.8, 3), S('mt_cloth', 0.8, 3)], snow_warden: [S('fg_breath', 1.05, 4), S('mt_plate', 0.8, 3)], light_keeper: [S('do_breath', 0.7, 3), S('mt_cloth', 0.68, 3)], chain_marshal: [S('fg_breath', 0.98, 4), S('mt_plate', 0.7, 3)], fleet_captain: [S('fg_breath', 1.12, 4), S('mt_cloth', 0.75, 3)], net_master: [S('at_breath', 1.05, 3), S('mt_cloth', 0.8, 3)], fog_ringer: [S('do_breath', 0.86, 3), S('mt_cloth', 0.85, 3)], wreck_bosun: [S('at_breath', 0.92, 3), S('mt_wet', 0.75, 3)],
  house_steward: [S('fg_breath', 1.2, 2), S('mt_cloth', 0.7, 4)], cloth_weaver: [S('do_breath', 0.92, 2), S('mt_cloth', 0.9, 4)], councilman: [S('fg_breath', 0.9, 3), S('mt_cloth', 0.72, 3)], town_crier: [S('fg_breath', 1.15, 3), S('mt_cloth', 0.86, 3)] };
/** … oder eine Schleife der Anstrengung; dem Herzen versiegt die Leere. */
export const KNEEL_LOOP: Partial<Record<BossId, Sigh>> = { hollow_stag: S('hs_strain_loop'), drowned_oracle: S('do_strain_loop'), ash_tyrant: S('at_strain_loop'), eclipse_heart: S('eh_sealed_loop', 0.66, -8) };
/** Zwischen den Angriffen: ein eigener Atemzug rund alle 4 s, dazwischen kleine Regungen. */
export const IDLE: Partial<Record<BossId, Sigh[]>> = {
  hollow_stag: [S('hs_breath'), S('fw_beast', 0.74, -4), S('fw_beast', 0.68, -5)], fallen_guardian: [S('fg_breath'), S('mt_plate', 0.72, -3), S('fw_knight', 0.72, -4)],
  drowned_oracle: [S('do_idle'), S('fw_drowned', 0.8, -4), S('fw_drowned', 0.72, -5)], ash_tyrant: [S('at_breath'), S('mt_ember', 0.7, -1), S('fw_ember', 0.7, -4)],
  frost_nurse: [S('do_idle', 0.84), S('fw_drowned', 0.76, -5)], snow_warden: [S('fg_breath', 1.1), S('fw_knight', 0.8, -4)],
  light_keeper: [S('do_idle', 0.74), S('mt_cloth', 0.7, -4)], chain_marshal: [S('fg_breath', 1.02), S('mt_plate', 0.76, -3)],
  fleet_captain: [S('fg_breath', 1.14), S('fw_drowned', 0.8, -5)], net_master: [S('at_breath', 1.06), S('fw_drowned', 0.72, -5)], fog_ringer: [S('do_idle', 0.88), S('mt_cloth', 0.7, -2)], wreck_bosun: [S('at_breath', 0.9), S('fw_drowned', 0.66, -4)],
  house_steward: [S('fg_breath', 1.25, -2), S('mt_cloth', 0.76, 1), S('fw_knight', 0.92, -6)], cloth_weaver: [S('do_idle', 0.94, -2), S('mt_cloth', 0.86, 2)], councilman: [S('fg_breath', 0.96), S('fw_knight', 0.7, -5)], town_crier: [S('fg_breath', 1.2), S('mt_cloth', 0.9, -4)],
};
/** Das Herz hat seinen Schlag; dazwischen spannt sich selten seine Haut. */
export const SLOW: Partial<Record<BossId, Sigh>> = { eclipse_heart: S('eh_breath') };
/** Schwerer Treffer */
export const PAIN: Record<BossId, Sigh> = { house_steward: S('en_giant_hurt', 1.16, 4), cloth_weaver: S('mb_priest_hurt', 0.8, 4), hollow_stag: S('hs_hurt'), fallen_guardian: S('fg_hurt'), drowned_oracle: S('do_hurt'), ash_tyrant: S('at_hurt'), eclipse_heart: S('eh_hurt'), frost_nurse: S('en_caster_hurt', 0.72, 6), snow_warden: S('en_knight_hurt', 0.78, 6), light_keeper: S('en_lost_hurt', 0.66, 6), chain_marshal: S('en_demon_hurt', 0.7, 6), councilman: S('mb_master_hurt', 0.9, 4), town_crier: S('mb_captain_hurt', 1.2, 4), ...byKin((k, id) => S(k === 'drowned_oracle' ? 'en_caster_hurt' : 'en_knight_hurt', 0.74 + (LENDERS.indexOf(id) % 8) * 0.035 + (LENDERS.indexOf(id) >> 3) * 0.012, 6)) };
/** Alles, was ein Boss davon braucht */
export const bodySounds = (boss: BossId): string[] => { const id = bodyOf(boss); return [...(KNEEL[id] ?? []), ...(IDLE[id] ?? []), KNEEL_LOOP[id], SLOW[id], PAIN[id]].flatMap((x) => (x ? [x.name] : [])); };
/** Zeiten in s: erst fällt er, dann atmet er; Abstand der Atemzüge */ const FALLEN = 0.9, BREATH = 1.15; /** Ruhe nach einem Angriff, Abstand der Lebenszeichen, nie im Gleichmaß */ const REST = 0.3, SIGN = [0.9, 0.4] as const; /** … der Atemzüge des Herzens */ const CALM = 4; /** … zweier Schmerzlaute */ const ACHE = 1.6; /** Holt er aus, endet sein Atem so rasch */ const HUSH = 0.12; /** So lange gehört die Kehle seinem Laut */ const VOICE = 1.7;
const FLAT: never[] = [];

export class BossBody {
  private next = 0; private turn = 0; private open = false; private ache = -9; /** ein Lebenszeichen kann noch laufen */ private sighs = false;
  reset() { this.next = this.turn = 0; this.open = this.sighs = false; this.ache = -9; }
  hurt(a: Actor, now: number, desk: Desk) {
    const p = PAIN[bodyOf(a.boss!.id)]; if (now - this.ache < ACHE || a.boss!.transition > 0) return; this.ache = now; this.next = Math.max(this.next, now + REST + 0.5); this.say(p, a, desk, 'ache');
  }
  /** Er macht einen Laut zu seiner Zeile (utter.ts): Atem, Regung und Schmerz schweigen so lange, sonst hätte er zwei Kehlen. */
  speak(now: number, desk: Desk) { this.sighs = false; desk.stop('sigh', HUSH); desk.stop('ache', HUSH); this.next = Math.max(this.next, now + VOICE); this.ache = now + VOICE - ACHE; }
  update(b: Actor, s: Scene, open: boolean, desk: Desk) {
    const { transition } = b.boss!, id = bodyOf(b.boss!.id), act = b.action; if (open !== this.open) { this.open = open; this.next = s.now + (open ? FALLEN : REST); this.turn = 0; }
    if (open) {
      const l = KNEEL_LOOP[id]; if (l && s.now >= this.next) desk.loop('kneel', { name: l.name, bus: 'boss', at: { x: b.x, z: b.z }, range: 34, rate: l.rate, db: l.db, fade: 0.5, send: 0.3 });
    } else if (transition > 0 || (act && act.phase !== 'recover')) { if (this.sighs) { this.sighs = false; desk.stop('sigh', HUSH); } this.next = s.now + REST; return; }
    const slow = open ? undefined : SLOW[id]; if (slow && s.now >= this.next) { this.sighs = true; this.say(slow, b, desk, 'sigh'); this.next = s.now + CALM + SIGN[1] * ((this.turn++ * 0.618) % 1) * 2; return; }
    const list = (open ? KNEEL : IDLE)[id]; if (!list || s.now < this.next) return; this.sighs = !open; this.say(list[this.turn++ % list.length]!, b, desk, 'sigh'); this.next = s.now + (open ? BREATH : SIGN[0]) + SIGN[1] * ((this.turn * 0.618) % 1) * (open ? 0.5 : 1);
  }
  private say(x: Sigh, a: Actor, desk: Desk, id: string) { desk.play({ name: x.name, bus: 'boss', prio: PRIO.back, at: { x: a.x, z: a.z }, far: true, rate: x.rate, db: x.db, id, limits: FLAT }); }
}
