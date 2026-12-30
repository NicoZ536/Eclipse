/**
 * Anteil des äußeren Editors an der Bildzeit. Er teilt sich den Hauptfaden mit dem Spiel; ohne diese Messung sähe es so aus, als bremste das Spiel.
 * Gemessen werden Zeitgeber und Zeichenrückrufe der Editorseite. Stil und Layout seiner Fenster rechnet der Browser danach; das steht im Bild unter „Browser, Grafikkarte, Warten“.
 */
export class Share {
  private spent = 0; private depth = 0; active = false;
  constructor(w: Window & typeof globalThis = window, /** ms */ private clock = () => performance.now()) {
    const timed = (f: TimerHandler): TimerHandler => (typeof f !== 'function' ? f : (...a: unknown[]) => this.run(() => (f as (...x: unknown[]) => unknown)(...a)));
    const raf = w.requestAnimationFrame.bind(w), every = w.setInterval.bind(w), later = w.setTimeout.bind(w); w.requestAnimationFrame = (f) => raf((t) => this.run(() => f(t))); w.setInterval = ((f: TimerHandler, ms?: number, ...a: unknown[]) => every(timed(f), ms, ...a)) as typeof w.setInterval; w.setTimeout = ((f: TimerHandler, ms?: number, ...a: unknown[]) => later(timed(f), ms, ...a)) as typeof w.setTimeout;
  }
  /** Rechnet eine Arbeit dem Editor zu */
  run<T>(f: () => T): T { if (!this.active || this.depth) return f(); this.depth++; const t = this.clock(); try { return f(); } finally { this.depth--; this.spent += this.clock() - t; } }
  take(): number { const v = this.spent; this.spent = 0; return v; }
}
