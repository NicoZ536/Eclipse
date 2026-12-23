/**
 * Leistungsschreiber: hält je Sekunde fest, wie flüssig gezeichnet wurde und was dabei lief. Bleibt im Gerät, bis der Spieler den Bericht selbst kopiert.
 * Auf dem Handy gibt es keine Messwerkzeuge; ohne diese Zahlen lässt sich nicht unterscheiden, ob das System bremst, die Grafikeinheit oder das eigene Programm.
 */
export interface TraceState { /** Takt der Anzeige in Hz */ hz: number; /** gezeichnet wird jeder so vielte */ every: number; scale: number; px: number; tier: string; held: boolean; calls: number; tris: number; fight: boolean; place: string }
interface Row extends TraceState { t: number; fps: number; worst: number; cpu: number; gpu: number }
/** Sekunden, die der Bericht zurückreicht */ const KEEP = 600;
const num = (v: number, digits = 0) => (Number.isFinite(v) ? v.toFixed(digits) : '-');

export class Trace {
  private rows: Row[] = []; private notes: string[] = []; private span = 0; private n = 0; private worst = 0; private cpu: number[] = []; private t = 0; private gpu = NaN;
  /** Ein gezeichnetes Bild: Abstand zum vorigen und eigene Rechenzeit in ms. true = eine Sekunde ist voll, `close` aufrufen */
  frame(ms: number, cpu: number): boolean {
    if (ms > 1500) { this.note(`${Math.round(ms / 1000)} s ohne Bild`); this.t += ms / 1000; this.reset(); return false; }
    this.span += ms; this.n++; this.worst = Math.max(this.worst, ms); this.cpu.push(cpu); return this.span >= 1000;
  }
  close(s: TraceState) {
    const sec = this.span / 1000; this.t += sec; const c = this.cpu.sort((a, b) => a - b);
    this.rows.push({ ...s, t: this.t, fps: this.n / sec, worst: this.worst, cpu: c[c.length >> 1] ?? 0, gpu: this.gpu }); if (this.rows.length > KEEP) this.rows.shift(); this.reset();
  }
  /** gemessene Zeit, bis die Grafikeinheit ein Bild fertig hatte */ measured(ms: number) { this.gpu = ms; }
  note(text: string) { this.notes.push(`${num(this.t)} s: ${text}`); if (this.notes.length > 40) this.notes.shift(); }
  private reset() { this.span = this.n = this.worst = this.cpu.length = 0; this.gpu = NaN; }
  /** Der Bericht als Text. Gleiche Sekunden hintereinander stehen in einer Zeile. */
  text(head: string[]): string {
    const lines: string[] = []; let from: Row | null = null, last: Row | null = null, fps = 0, k = 0, worst = 0, cpu = 0; const gpus: number[] = [];
    const flush = () => { if (!from || !last) return; lines.push([`${num(from.t)}-${num(last.t)}`, num(from.hz), from.every, num(fps / k), num(worst), num(cpu / k, 1), gpus.length ? num(gpus.reduce((a, b) => a + b, 0) / gpus.length) : '-', num(from.scale, 2), num(from.px, 2), from.held ? 'ja' : '', num(last.calls), num(last.tris / 1000), from.fight ? 'Kampf' : from.place].join('\t')); fps = k = worst = cpu = 0; gpus.length = 0; from = null; };
    const same = (a: Row, b: Row) => a.hz === b.hz && a.every === b.every && a.scale === b.scale && a.held === b.held && a.fight === b.fight && a.place === b.place && Math.abs(a.fps - b.fps) < Math.max(4, a.fps * 0.1);
    for (const r of this.rows) { if (from && (!same(from, r) || k >= 30)) flush(); from ??= r; last = r; fps += r.fps; k++; worst = Math.max(worst, r.worst); cpu += r.cpu; if (Number.isFinite(r.gpu)) gpus.push(r.gpu); } flush();
    return [...head, '', ['Sekunde', 'Anzeige Hz', 'jeder', 'Bilder/s', 'längstes ms', 'Rechnen ms', 'Grafik ms', 'Schärfe', 'Pixel/Punkt', 'gebremst', 'Aufrufe', 'Dreiecke k', 'Ort'].join('\t'), ...lines, ...(this.notes.length ? ['', 'Ereignisse', ...this.notes] : [])].join('\n');
  }
}

/** Sekunden zwischen zwei Messungen der Grafikeinheit */ const EVERY = 1; /** ms zwischen zwei Nachfragen */ const ASK = 3;
/**
 * Misst nur dann, wenn das Bild ohnehin stockt: Schon die Nachfrage kostet in Safari einen Umweg über den Grafikprozess. Ergebnis auf rund 4 ms genau, einschließlich der Bilder davor.
 */
export class GpuMeter {
  private sync: WebGLSync | null = null; private next = 0;
  constructor(private gl: WebGL2RenderingContext, private done: (ms: number) => void) {}
  /** Gleich nach dem letzten Zeichenbefehl eines Bildes */
  after(now: number) {
    if (this.sync || now < this.next || !this.gl.fenceSync) return; this.next = now + EVERY * 1000; const { gl } = this, sync = (this.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)); if (!sync) return; gl.flush();
    const ask = () => { const ms = performance.now() - now, ready = gl.isContextLost() || gl.getSyncParameter(sync, gl.SYNC_STATUS) === gl.SIGNALED; if (!ready && ms < 200) { setTimeout(ask, ASK); return; } gl.deleteSync(sync); this.sync = null; if (!gl.isContextLost()) this.done(ms); };
    setTimeout(ask, ASK);
  }
}
