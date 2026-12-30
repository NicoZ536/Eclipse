import type { Ctx } from '../../core/module';
import { deckOf } from '../recorder/deck';
import { Tape } from '../recorder/tape';
import type { TestsPart } from './game';
import type { SilentRun } from './game/load';
import type { LoadOptions, LoadReport, LoadRun } from './shape';

/** Rechenzeit je Bild für bildlose Läufe, ms: Die Oberfläche bleibt dabei bedienbar. */ const SLICE = 40;
/** Belastungsläufe: viele Startwerte nacheinander, ohne Bild und viel schneller als Echtzeit. */
export class LoadCenter {
  report: LoadReport | null = null; running = false; now: { seed: number; tick: number; at: number } | null = null; readonly changed = new Set<() => void>(); private stop = false; private runs = new Map<number, SilentRun>();
  constructor(readonly ctx: Ctx) {}
  private tell() { for (const f of this.changed) f(); }
  cancel() { this.stop = true; }
  async start(options: LoadOptions): Promise<LoadReport> {
    if (this.running) throw new Error('Es laufen schon Belastungsläufe.'); const kit = this.ctx.game.need(), part = kit.part<TestsPart>('tests'), was = kit.clock.paused, from = performance.now(), runs: LoadRun[] = []; this.running = true; this.stop = false; this.runs.clear(); this.report = { options: structuredClone(options), runs, ms: 0 }; kit.clock.paused = true; this.tell();
    try {
      for (let i = 0; i < options.count && !this.stop; i++) {
        const seed = (options.seed + i) >>> 0; let run: SilentRun; await breath(); try { run = part.silent(options, seed); } catch (e) { runs.push({ seed, end: 'Fehler', minutes: 0, kills: 0, downs: 0, rooms: '', tick: 0, text: (e as Error).message, finds: [] }); continue; }
        while (!this.stop && !run.advance(SLICE)) { this.now = { seed, tick: run.world.state.tick, at: i + 1 }; this.report.ms = performance.now() - from; this.tell(); await breath(); } if (this.stop) break; runs.push(run.result()); this.runs.set(seed, run); if (this.runs.size > 60) this.runs.delete(this.runs.keys().next().value!); this.tell();
      }
    } finally { this.running = false; this.now = null; this.report.ms = performance.now() - from; if (this.ctx.game.kit) this.ctx.game.kit.clock.paused = was; this.tell(); } return this.report;
  }
  /** Lässt sich dieser Lauf im Bild ansehen? */ canWatch(seed: number) { return !!this.runs.get(seed) && this.report?.options.party === 1; }
  tape(seed: number): Tape { const f = this.runs.get(seed)?.file(); if (!f) throw new Error('Diesen Lauf gibt es nicht mehr im Speicher. Starte ihn noch einmal.'); return Tape.fromFile(f); }
  /** Spielt den Lauf im echten Spiel nach; `end` springt kurz vor sein Ende. */
  async watch(seed: number, end = false) { const t = this.tape(seed); this.ctx.dock.open('recorder'); await deckOf(this.ctx).play(t, end ? { to: Math.max(0, t.ticks - 600) } : { run: true }); }
}
const breath = () => new Promise<void>((ok) => setTimeout(ok));
