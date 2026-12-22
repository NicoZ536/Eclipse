import type { BossId } from '../contracts/ids';
import type { Actor } from '../contracts/sim';
import { PRIO, type Desk, type Scene } from './desk';

/**
 * Der Körper eines Bosses (docs/SOUNDDESIGN.md, 4): Atem und Rüstung, solange er kniet, leise Lebenszeichen zwischen zwei Angriffen, ein Laut auf
 * schwere Treffer. Alles aus vorhandenen Klängen, tiefer gespielt; Beiwerk, das jedem Angriff weicht.
 */
interface Sigh { name: string; rate: number; db: number }
const S = (name: string, rate: number, db: number): Sigh => ({ name, rate, db });
/** Solange er offen liegt: Laute im Wechsel … */
export const KNEEL: Partial<Record<BossId, Sigh[]>> = { hollow_stag: [S('fw_beast', 0.72, 2), S('hs_hoof_w', 0.76, -6)], fallen_guardian: [S('fw_knight', 0.68, 2), S('mt_plate', 0.66, 3)] };
/** … oder eine Schleife: leises Weinen, erschöpfter Blasebalg, versiegende Leere */
export const KNEEL_LOOP: Partial<Record<BossId, Sigh>> = { drowned_oracle: S('do_weep', 0.92, -5), ash_tyrant: S('at_bellows', 0.62, -6), eclipse_heart: S('eh_sealed_loop', 0.66, -8) };
/** Zwischen den Angriffen; das Herz hat seinen Schlag. */
export const IDLE: Partial<Record<BossId, Sigh[]>> = { hollow_stag: [S('fw_beast', 0.74, -2)], fallen_guardian: [S('fw_knight', 0.72, -2), S('mt_plate', 0.72, -3)], drowned_oracle: [S('fw_drowned', 0.8, -3)], ash_tyrant: [S('fw_ember', 0.7, -2), S('mt_ember', 0.7, -1)] };
/** Schwerer Treffer. Orakel und Herz haben keinen passenden Laut. */
export const PAIN: Partial<Record<BossId, Sigh>> = { hollow_stag: S('en_beast_hurt', 0.7, 3), fallen_guardian: S('en_knight_hurt', 0.72, 3), ash_tyrant: S('en_demon_hurt', 0.7, 3) };
/** Alles, was ein Boss davon braucht */
export const bodySounds = (id: BossId): string[] => [...(KNEEL[id] ?? []), ...(IDLE[id] ?? []), KNEEL_LOOP[id], PAIN[id]].flatMap((x) => (x ? [x.name] : []));
/** Zeiten in s: erst fällt er, dann atmet er; Abstand der Atemzüge */ const FALLEN = 0.9, BREATH = 1.15; /** Ruhe nach einem Angriff, Abstand der Lebenszeichen, nie im Gleichmaß */ const REST = 0.3, SIGN = [1.15, 0.45] as const; /** … zweier Schmerzlaute */ const ACHE = 1.6;
const FLAT: never[] = [];

export class BossBody {
  private next = 0; private turn = 0; private open = false; private ache = -9;
  reset() { this.next = this.turn = 0; this.open = false; this.ache = -9; }
  hurt(a: Actor, now: number, desk: Desk) {
    const p = PAIN[a.boss!.id]; if (!p || now - this.ache < ACHE || a.boss!.transition > 0) return; this.ache = now; this.next = Math.max(this.next, now + REST + 0.5); this.say(p, a, desk);
  }
  update(b: Actor, s: Scene, open: boolean, desk: Desk) {
    const { id, transition } = b.boss!, act = b.action; if (open !== this.open) { this.open = open; this.next = s.now + (open ? FALLEN : REST); this.turn = 0; }
    if (open) {
      const l = KNEEL_LOOP[id]; if (l && s.now >= this.next) desk.loop('kneel', { name: l.name, bus: 'boss', at: { x: b.x, z: b.z }, range: 34, rate: l.rate, db: l.db, fade: 0.5, send: 0.3 });
    } else if (transition > 0 || (act && act.phase !== 'recover')) { this.next = s.now + REST; return; }
    const list = (open ? KNEEL : IDLE)[id]; if (!list || s.now < this.next) return; this.say(list[this.turn++ % list.length]!, b, desk); this.next = s.now + (open ? BREATH : SIGN[0]) + SIGN[1] * ((this.turn * 0.618) % 1) * (open ? 0.5 : 1);
  }
  private say(x: Sigh, a: Actor, desk: Desk) { desk.play({ name: x.name, bus: 'boss', prio: PRIO.back, at: { x: a.x, z: a.z }, far: true, rate: x.rate, db: x.db, limits: FLAT }); }
}
