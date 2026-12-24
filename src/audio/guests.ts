import { PRIO, type Desk, type Scene } from './desk';
import { stepSound, strideOf } from './steps';

/**
 * Andere Spieler in der eigenen Zuflucht: Man hört sie kommen, gehen und in der Nähe laufen, alles an ihrem Ort und leiser als die eigenen Schritte.
 * Wer beim Betreten schon da ist, war immer schon da und meldet sich nicht.
 */
/** Schritte bis zu dieser Entfernung, m */ const NEAR = 11; /** So viele laufen zugleich hörbar */ const FEET = 3; /** Eine größere Strecke in einem Bild ist ein Sprung, kein Schritt, m */ const HOP = 2; /** langsamer steht jemand, m/s */ const STILL = 0.8;
/** Kommen mehrere auf einmal, etwa nach einer Lücke im Netz, klingt nur der erste */ const TOGETHER = [{ key: 'guest', every: 1.2 }];
/** So lange nach dem Betreten trägt der Server noch nach, wer da ist, s */ const SETTLE = 3;
interface Seen { x: number; z: number; left: number }
export class Guests {
  private all: Map<number, Seen> | null = null; private since = 0;
  reset() { this.all = null; }
  update(s: Scene, desk: Desk) {
    const list = s.g.visitors, me = s.me; if (!list || !me || s.g.state.run?.phase !== 'hub') { this.all = null; return; }
    const was = this.all, now = new Map<number, Seen>(); this.all = now; let feet = 0; if (!was) this.since = s.now; const settled = s.now - this.since > SETTLE;
    for (const a of [...list].sort((p, q) => Math.hypot(p.x - me.x, p.z - me.z) - Math.hypot(q.x - me.x, q.z - me.z))) {
      const old = was?.get(a.id), at = { x: a.x, z: a.z }; if (settled && !old) desk.play({ name: 'vi_arrive', bus: 'ally', prio: PRIO.normal, at, limits: TOGETHER });
      const d = old ? Math.hypot(a.x - old.x, a.z - old.z) : 0, go = d < HOP && d > STILL * (s.dt || 0), pace = s.dt ? d / s.dt : 0; let left = old?.left ?? 0;
      if (go && (left -= d) <= 0) { left += strideOf(pace); if (feet++ < FEET && Math.hypot(a.x - me.x, a.z - me.z) < NEAR) desk.play({ name: stepSound(s.g.map, a.x, a.z), bus: 'ally', prio: PRIO.back, at, db: -5, fallback: 'foot_dirt' }); }
      now.set(a.id, { x: a.x, z: a.z, left: Math.max(0, left) });
    }
    if (was && settled) for (const [id, p] of was) if (!now.has(id)) desk.play({ name: 'vi_leave', bus: 'ally', prio: PRIO.back, at: { x: p.x, z: p.z }, limits: TOGETHER });
  }
}
