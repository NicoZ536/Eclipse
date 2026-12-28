/**
 * Programmteil, der erst nach dem Titel gebraucht wird. `fetch` holt ihn, so oft man will; scheitert ein Abruf (Netz weg, Server startet neu), folgt nach einer Pause der nächste.
 * Nach mehreren Fehlschlägen gilt er als `failed`, und der Aufrufer weicht aus; versucht wird es trotzdem weiter.
 */
const AGAIN = 1500, AGAIN_MOST = 30_000;
export class Late<T> {
  /** da, sonst null */ now: T | null = null; private busy = false; private from = 0; /** gescheiterte Versuche in Folge */ tries = 0; private done: (() => void)[] = [];
  constructor(readonly name: string, private load: () => Promise<T>) {}
  /** Mehrmals gescheitert */ get failed() { return !this.now && this.tries >= 3; }
  fetch(at = performance.now()): T | null {
    if (this.now || this.busy || at < this.from) return this.now; this.busy = true;
    this.load().then((x) => { this.now = x; this.tries = 0; for (const f of this.done.splice(0)) f(); }, (e) => { console.warn('Programmteil fehlt:', this.name, e); this.from = performance.now() + Math.min(AGAIN_MOST, AGAIN * 2 ** this.tries++); }).finally(() => { this.busy = false; });
    return null;
  }
  /** Sobald er da ist; scheitert der laufende Abruf, kommt nichts */
  next(): Promise<void> { return this.now ? Promise.resolve() : new Promise((ok) => { this.done.push(ok); }); }
  /** Wartet, bis er da ist; für Werkzeuge und Tests */
  async whole(): Promise<T> { while (!this.now) { this.fetch(); await new Promise<void>((ok) => { this.done.push(ok); setTimeout(ok, 100); }); } return this.now; }
}
