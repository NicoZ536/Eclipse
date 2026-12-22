import type { Actor } from '../contracts/sim';
import { keepsLock, nextLock, pickTarget, type TargetQuery } from './targeting';

const RELEASE_HOLD = 350, CYCLE_MEMORY = 2600;
/** Merkt sich das aktuelle und das vom Spieler festgelegte Ziel. */
export class TargetTracker {
  target: Actor | null = null; lockedId = 0;
  private visited = new Set<number>(); private lastPress = -1e9; private downAt = 0; private pending = false;
  get id() { return this.target?.id ?? 0; }

  set(id: number) { this.lockedId = id; this.visited.clear(); if (id) this.visited.add(id); }
  reset() { this.set(0); this.target = null; this.downAt = 0; this.pending = false; }
  /** Zieltaste: Druck wechselt sofort, längeres Halten löst die Festlegung. */
  key(down: boolean, now: number) { if (down) { this.pending = true; this.downAt = now; } else this.downAt = 0; }

  /** `hover`: Gegner unter dem Mauszeiger; undefined = selbst wählen. */
  update(q: TargetQuery, now: number, hover?: Actor | null) {
    const byId = (id: number) => q.actors.find((a) => a.id === id);
    if (this.lockedId && !keepsLock(byId(this.lockedId), q.me)) this.set(0);
    if (this.pending) {
      this.pending = false; if (now - this.lastPress > CYCLE_MEMORY) { this.visited.clear(); if (this.lockedId) this.visited.add(this.lockedId); }
      this.lastPress = now; const next = !this.lockedId && hover ? hover : nextLock(q, this.visited); this.lockedId = next?.id ?? 0; if (next) this.visited.add(next.id); else this.visited.clear();
    }
    if (this.downAt && now - this.downAt > RELEASE_HOLD) { this.downAt = 0; this.set(0); }
    this.target = this.lockedId ? byId(this.lockedId)! : hover !== undefined ? hover : pickTarget({ ...q, current: this.id });
  }
}
