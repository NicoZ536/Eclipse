import { performance } from 'node:perf_hooks';

const STEP = 1000 / 60, /** Schritte je Weckruf */ BURST = 3, /** Rückstand, der verfällt (ms) */ DROP = 100, IDLE = 250;

/** Ein Zeitgeber für alle Räume. Rückstand über 100 ms verfällt: Das Spiel läuft dann für alle gleich langsamer, statt zu springen. */
export class Clock {
  private timer: NodeJS.Timeout | null = null; private due = 0; private careAt = 0; private elu = performance.eventLoopUtilization(); private samples: { at: number; elu: ReturnType<typeof performance.eventLoopUtilization> }[] = [];
  /** verfallene Zeit (ms) und Wiederholung für das Protokoll */ dropped = 0;
  /** `step`: ein Schritt aller Räume, false = nichts lief · `care`: alle 250 ms */
  constructor(private step: () => boolean, private care: () => void, /** so viele Schritte sind eben verfallen */ private late: (steps: number) => void = () => {}) {}
  start() { if (!this.timer) { this.due = performance.now(); this.wake(); } }
  stop() { if (this.timer) clearTimeout(this.timer); this.timer = null; }
  /** Anteil der letzten 30 s, in dem der Hauptfaden beschäftigt war (0–1) */
  get load() { const o = this.samples[0]; return o ? performance.eventLoopUtilization(performance.eventLoopUtilization(), o.elu).utilization : performance.eventLoopUtilization(this.elu).utilization; }
  private wake = () => {
    const now = performance.now(); let idle = false;
    try {
      if (now - this.due > DROP) { const lost = now - this.due - STEP; this.dropped += lost; this.due = now - STEP; this.late(Math.round(lost / STEP)); }
      for (let n = 0; this.due <= now && n < BURST; n++) { this.due += STEP; if ((idle = !this.step())) break; }
      if (now - this.careAt >= IDLE) { this.careAt = now; this.care(); if (!this.samples.length || now - this.samples[this.samples.length - 1]!.at >= 3000) { this.samples.push({ at: now, elu: performance.eventLoopUtilization() }); while (this.samples.length > 1 && now - this.samples[1]!.at >= 30_000) this.samples.shift(); } }
    } finally { // Der Takt geht auch nach einem Fehler weiter.
      // Ruht jede Welt, genügt ein langsamer Takt: Der Dienst soll seinem Rechner nicht auffallen.
      if (idle) this.due = performance.now() + IDLE; this.timer = setTimeout(this.wake, Math.max(1, Math.min(IDLE, this.due - performance.now())));
    }
  };
}
