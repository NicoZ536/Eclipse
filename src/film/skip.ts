/** Überspringen durch Halten: Der Ring füllt sich in 0,7 s und läuft beim Loslassen schnell zurück. Rein, damit es prüfbar ist. */
export const HOLD = 0.7;
export class SkipHold {
  /** 0..1 */ k = 0; private held = new Set<string>(); /** Restzeit, in der der Hinweis zu sehen ist */ hint = 0;
  /** Taste, Finger oder Knopf `who` geht herunter bzw. hoch */
  press(who: string) { this.held.add(who); this.hint = 3; } release(who: string) { this.held.delete(who); } clear() { this.held.clear(); this.k = 0; } /** Der volle Ring hat gegolten: Das nächste Mal muss neu gedrückt werden. */ spend() { this.clear(); }
  get holding() { return this.held.size > 0; }
  /** true, sobald der Ring voll ist */
  step(dt: number): boolean { this.hint = Math.max(0, this.hint - dt); this.k = this.holding ? Math.min(1, this.k + dt / HOLD) : Math.max(0, this.k - dt * 4); return this.k >= 1; }
}
