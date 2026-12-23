import type { GameSession } from '../../../contracts/app';
import type { Actor } from '../../../contracts/sim';

const RANGE = 17, STRIDE = 2.1, /** größter glaubhafter Weg je Bild; mehr ist ein Sprung (Blinzeln, Portal, Netzkorrektur) */ JUMP = 2, /** Schritte je Bild */ MOST = 3;
interface Track { id: number; x: number; z: number; left: number; seen: number }

/** Leitet Schritte sichtbarer Akteure aus der zurückgelegten Strecke ab: gilt für Host, Gast und Solo gleich, braucht kein Ereignis. */
export class Steps {
  private tracks = new Map<number, Track>(); private stamp = 0;
  update(s: GameSession, focus: { x: number; z: number }, skip: (a: Actor) => boolean, onStep: (a: Actor) => void) {
    this.stamp++; let n = 0;
    for (const a of s.state.actors) {
      if (a.dead || Math.abs(a.x - focus.x) > RANGE || Math.abs(a.z - focus.z) > RANGE) continue;
      const stride = STRIDE * Math.sqrt(Math.max(0.5, a.scale)); let t = this.tracks.get(a.id); if (!t) this.tracks.set(a.id, (t = { id: a.id, x: a.x, z: a.z, left: stride * ((a.id % 5) / 5), seen: 0 }));
      const d = Math.hypot(a.x - t.x, a.z - t.z); t.x = a.x; t.z = a.z; t.seen = this.stamp; if (!(d > 0) || d > JUMP || a.y > 0.3 || a.action || skip(a)) continue;
      if ((t.left -= d) <= 0) { t.left = Math.max(0, t.left + stride); if (n++ < MOST) onStep(a); }
    }
    for (const t of this.tracks.values()) if (t.seen !== this.stamp) this.tracks.delete(t.id);
  }
  reset() { this.tracks.clear(); }
}
