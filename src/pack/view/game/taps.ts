/** Gehaltene Tasten. Wer kürzer drückt, als ein Bild dauert, hat trotzdem gedrückt: Solche Tasten gelten noch für den nächsten Schritt aller Mitspieler. */
export class Taps<K> {
  private down = new Set<K>(); /** seit dem letzten Schritt gedrückt */ private fresh = new Set<K>(); /** schon wieder los, aber noch nicht gesehen */ private brief = new Set<K>();
  has(k: K): boolean { return this.down.has(k); }
  press(k: K) { this.down.add(k); this.fresh.add(k); }
  release(k: K) { if (this.down.delete(k) && this.fresh.has(k)) this.brief.add(k); }
  /** Gilt sie in diesem Schritt? */ counts(k: K): boolean { return this.down.has(k) || this.brief.has(k); }
  /** Der Schritt hat alle Mitspieler gefragt */ seen() { this.fresh.clear(); this.brief.clear(); }
  clear() { this.down.clear(); this.seen(); }
  [Symbol.iterator](): IterableIterator<K> { return this.down[Symbol.iterator](); }
}
