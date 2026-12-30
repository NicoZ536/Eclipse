/** Zeitmessung auf der Grafikkarte. `stage`: 0 Schatten, 1 Bild, 2 Nachbearbeitung, ab 3 einzelne Zeichenaufrufe einer Untersuchung */
interface Ext { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number }
interface Open { q: WebGLQuery; frame: number; stage: number }
export class GpuTimer {
  private ext: Ext | null; private open: Open[] = []; private live: Open | null = null; private spare: WebGLQuery[] = []; /** noch offene Abfragen je Bild */ private left = new Map<number, number>(); readonly why: string;
  constructor(private gl: WebGL2RenderingContext, private done: (frame: number, stage: number, ms: number, complete: boolean) => void) {
    this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2') as Ext | null; this.why = this.ext ? '' : 'Dieser Browser gibt die Zeit der Grafikkarte nicht frei (EXT_disjoint_timer_query_webgl2 fehlt). In Chrome und Edge am Rechner ist sie meist verfügbar, in Safari und Firefox nicht.';
  }
  get supported() { return !!this.ext; }
  /** Beendet die laufende Messung und beginnt die nächste; es läuft immer nur eine. */
  begin(frame: number, stage: number) { const { gl, ext } = this; if (!ext || gl.isContextLost()) return; this.end(); const q = this.spare.pop() ?? gl.createQuery(); if (!q) return; gl.beginQuery(ext.TIME_ELAPSED_EXT, q); this.live = { q, frame, stage }; this.left.set(frame, (this.left.get(frame) ?? 0) + 1); }
  end() { const { gl, ext, live } = this; if (!ext || !live) return; gl.endQuery(ext.TIME_ELAPSED_EXT); this.open.push(live); this.live = null; }
  get running() { return this.live?.stage ?? -1; }
  /** Holt fertige Ergebnisse ab; sie kommen einige Bilder später. */
  poll() {
    const { gl, ext } = this; if (!ext || !this.open.length) return; if (gl.isContextLost()) { this.open = []; this.spare = []; this.left.clear(); return; } const bad = !!gl.getParameter(ext.GPU_DISJOINT_EXT); // Takt der Karte wechselte: Alles Offene ist ungültig
    while (this.open.length) { const o = this.open[0]!; if (!bad && !gl.getQueryParameter(o.q, gl.QUERY_RESULT_AVAILABLE)) return; this.open.shift(); const left = this.left.get(o.frame)! - 1; if (left) this.left.set(o.frame, left); else this.left.delete(o.frame); const ms = bad ? NaN : (gl.getQueryParameter(o.q, gl.QUERY_RESULT) as number) / 1e6; this.spare.push(o.q); this.done(o.frame, o.stage, ms, !left); }
  }
  dispose() { this.end(); for (const o of this.open) this.gl.deleteQuery(o.q); for (const q of this.spare) this.gl.deleteQuery(q); this.open = []; this.spare = []; this.left.clear(); }
}
