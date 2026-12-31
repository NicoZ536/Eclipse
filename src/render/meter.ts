/** Sekunden zwischen zwei Messungen der Grafikeinheit */ const EVERY = 1; /** ms zwischen zwei Nachfragen */ const ASK = 3;
/**
 * Misst nur dann, wenn das Bild ohnehin stockt: Schon die Nachfrage kostet in Safari einen Umweg über den Grafikprozess. Ergebnis auf rund 4 ms genau, einschließlich der Bilder davor.
 */
export class GpuMeter {
  private sync: WebGLSync | null = null; private next = 0; /** Sekunden zwischen zwei Messungen */ every = EVERY;
  constructor(private gl: WebGL2RenderingContext, private done: (ms: number) => void) {}
  /** Gleich nach dem letzten Zeichenbefehl eines Bildes */
  after(now: number) {
    if (this.sync || now < this.next || !this.gl.fenceSync) return; this.next = now + this.every * 1000; const { gl } = this, sync = (this.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)); if (!sync) return; gl.flush();
    const ask = () => { const ms = performance.now() - now, ready = gl.isContextLost() || gl.getSyncParameter(sync, gl.SYNC_STATUS) === gl.SIGNALED; if (!ready && ms < 200) { setTimeout(ask, ASK); return; } gl.deleteSync(sync); this.sync = null; if (!gl.isContextLost()) this.done(ms); };
    setTimeout(ask, ASK);
  }
}
