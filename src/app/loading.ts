/**
 * Laden hinter dem Ladebild. Reihenfolge: Das Bild wird aufgezogen und wirklich gezeichnet, dann läuft der Aufbau in Schritten, zwischen denen der Browser
 * Luft bekommt, und erst mit den ersten fertigen Bildern des Neuen geht es wieder auf. Scheitert etwas, geht es ebenfalls auf.
 * Ohne Vorhang (Tests, Werkzeuge) läuft alles sofort und am Stück.
 */
import type { Curtain, LoadView } from '../contracts/app';
import { finishSteps } from '../render/figures/core/tables';

/** Aufbau in Schritten; jedes `yield` ist eine Stelle, an der der Browser drankommen darf. */
/** `'wait'`: Gerade rechnet ein anderer, der Hauptfaden legt sich kurz hin. */ export type LoadSteps = Generator<void | 'wait', void, void>;
/** So lange am Stück (ms) wird höchstens gerechnet, wo sich der Aufbau teilen lässt */ const SLICE = 16; /** … und hinter einem Film, der weiterlaufen soll */ const SLICE_QUIET = 8; /** Pause (ms), wenn der Aufbau auf andere wartet */ const NAP = 4;
/** Ab hier (ms) fällt ein Standbild auf und braucht ein Ladebild */ export const STILL = 200;
/** So viele fertige Bilder müssen gezeichnet sein: Das erste wärmt noch vor und ruckelt */ const FRAMES = 2;
/** So lange (ms) wartet das Ladebild höchstens auf ein fertiges Bild */ export const PATIENCE = 6000;
const nap = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));
/** Den Browser einmal drankommen lassen. Über eine Nachricht, denn verkettete `setTimeout(0)` dauern je mindestens 4 ms, das wäre ein Sechstel der Ladezeit. */
const breathe = (() => {
  if (typeof MessageChannel === 'undefined' || typeof window === 'undefined') return () => nap(0); const { port1, port2 } = new MessageChannel(), due: (() => void)[] = []; port1.onmessage = () => due.shift()?.();
  return () => new Promise<void>((ok) => { due.push(ok); port2.postMessage(0); });
})();

/** Zwei Bilder weiter steht das Ladebild auf dem Schirm und blendet auf */ const painted = () => new Promise<void>((ok) => { if (typeof requestAnimationFrame !== 'undefined') requestAnimationFrame(() => requestAnimationFrame(() => ok())); });

interface Job { steps: LoadSteps | null; running: boolean }
export class Loader {
  curtain: Curtain | null = null; private job: Job | null = null; /** Aufbau fertig, das erste Bild fehlt noch: seit wann */ private since = 0; private frames = 0;
  /** Es wird aufgebaut: Welt und Bild ruhen, ein zweiter Druck zählt nicht. */ get busy() { return !!this.job; }
  /** Ohne Ladebild im Hintergrund: Ein Film ist zu sehen und läuft weiter. */ quiet = false;
  /** Das Ladebild deckt ganz ab. Bis dahin blendet es auf: Rechnen darf der Aufbau schon, aber nichts anfassen, was noch zu sehen ist. */ covered = true;
  /** Das Ladebild verdeckt noch, was dahinter geschieht. */ get veiled() { return !!this.curtain?.up; }
  /** Zieht das Ladebild schon auf, der Aufbau (`run`) folgt gleich. null = ohne Ladebild, sofort weiter */
  announce(view: LoadView): Promise<void> | null { const c = this.curtain; if (!c) return null; this.halt(); this.quiet = false; this.job = { steps: null, running: false }; return c.raise(view); }
  /** Baut hinter dem Ladebild auf, mit `quiet` hinter einem Film. Ein neuer Auftrag ersetzt den laufenden. `early`: Der Aufbau achtet selbst auf `covered` und darf schon beginnen, während das Ladebild noch aufblendet. */
  run(view: LoadView, make: () => LoadSteps, fail: (e: unknown) => void, quiet = false, early = false) {
    const c = this.curtain; if (!c) { finishSteps(make()); return; }
    this.halt(); this.quiet = quiet; const job: Job = (this.job = { steps: null, running: false });
    void this.work(job, c, view, make, early).catch((e) => { if (this.job !== job) return console.error('Laden', e); this.job = null; this.since = 0; c.lower(); fail(e); });
  }
  private async work(job: Job, c: Curtain, view: LoadView, make: () => LoadSteps, early: boolean) {
    if (!this.quiet) { const up = c.raise(view); this.covered = false; void up.then(() => { this.covered = true; }); await (early ? Promise.race([up, painted()]) : up); } if (this.job !== job) return; const steps = (job.steps = make());
    for (let from = performance.now(); ; ) {
      job.running = true; let r: IteratorResult<void | 'wait', void>; try { r = steps.next(); } finally { job.running = false; }
      if (this.job !== job) { steps.return(); return; } if (r.done) break; const idle = r.value === 'wait'; if (idle || performance.now() - from > (this.quiet || !this.covered ? SLICE_QUIET : SLICE)) { await (idle ? nap(NAP) : breathe()); from = performance.now(); if (this.job !== job) return; }
    }
    this.job = null; this.since = performance.now(); this.frames = 0;
  }
  /** Bricht ab, was noch gebaut wird; was schon halb steht, räumt der Aufbau selbst weg. */
  private halt() { const j = this.job; this.job = null; this.since = 0; if (j?.steps && !j.running) j.steps.return(); }
  /** Das Laden hat sich erledigt: Das Ladebild geht wieder auf. */
  drop() { this.halt(); this.curtain?.lower(); }
  /** Vor jedem Bild, auch wenn das vorige scheiterte: Länger als `PATIENCE` bleibt das Ladebild nach dem Aufbau nie stehen. */
  tick() { if (this.since && performance.now() - this.since > PATIENCE) this.reveal(); }
  /** Nach jedem Bild. `whole`: Es zeigt schon alles, was es zeigen soll. */
  drawn(whole: boolean) { if (this.since && whole && ++this.frames >= FRAMES) this.reveal(); }
  private reveal() { this.since = 0; this.curtain?.lower(); }
}
