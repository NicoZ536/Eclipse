/** Sekunden zwischen zwei Messungen der Grafikeinheit */ const EVERY = 1; /** ms zwischen zwei Nachfragen */ const ASK = 3;
/** Erst nach diesem Anteil der Zeit, die die letzten drei Messungen sicher brauchten, zum ersten Mal fragen: Davor lautete die Antwort ohnehin nein */ const START = 0.6;
/** ms: Liegt die Antwort in einer breiteren Lücke, ist sie grob */ const COARSE = 8;
/** Zeitgeber kommen „zu spät“, wenn sie so viele ms hinter dem Soll liegen; die letzten so vielen zählen, zwei Drittel davon müssen es sein */ const LATE = 8, TIMERS = 6;

/** Zwischen dem letzten Nein (`least`) und dem Ja (`ms`) liegt zu viel Zeit: Dann ist `ms` nur eine Obergrenze und `least` eine Untergrenze */
export const rough = (ms: number, least: number) => ms - least > COARSE;

/**
 * Misst nur dann, wenn das Bild ohnehin stockt: Schon die Nachfrage kostet in Safari einen Umweg über den Grafikprozess. Ergebnis auf rund 4 ms genau, einschließlich der Bilder davor.
 * Ist das iPhone warm oder im Stromsparmodus, rasten die Zeitgeber auf 30 ms ein. Darum fragt auch jeder Weckruf (`wake`), und jede Messung nennt dazu den letzten Zeitpunkt, zu dem die Grafikeinheit
 * sicher noch nicht fertig war. Zwei Nachfragen liegen nie dichter als `ASK` zusammen, gleich woher sie kommen.
 */
export class GpuMeter {
  private sync: WebGLSync | null = null; private next = 0; /** Sekunden zwischen zwei Messungen */ every = EVERY;
  /** Beginn der Messung, frühester Zeitpunkt der nächsten Nachfrage */ private began = 0; private due = 0; /** letztes Nein in ms nach dem Beginn, auch das der letzten drei Messungen */ private least = 0; private known: number[] = [];
  /** Es läuft schon ein Zeitgeber */ private waiting = false; /** Verspätung der letzten Zeitgeber in ms, Soll gegen Ist */ private late: number[] = [];
  constructor(private gl: WebGL2RenderingContext, private done: (ms: number, least: number) => void) {}
  /** Die Zeitgeber kommen anhaltend zu spät: Das Gerät ist warm oder spart Strom */
  get coarse() { return this.late.length >= TIMERS && this.late.filter((ms) => ms > LATE).length * 3 >= TIMERS * 2; }
  /** Gleich nach dem letzten Zeichenbefehl eines Bildes */
  after(now: number) {
    if (this.sync || now < this.next || !this.gl.fenceSync) return; this.next = now + this.every * 1000;
    const { gl } = this; this.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (!this.sync) return; gl.flush();
    this.began = now; this.least = 0; this.due = now + Math.max(ASK, this.known.length < 3 ? 0 : Math.round(Math.min(...this.known) * START)); this.plan();
  }
  /** Bei jedem Weckruf, vor aller Arbeit am neuen Bild */
  wake() { if (this.sync && performance.now() >= this.due) this.ask(); }
  private plan() {
    if (this.waiting) return; this.waiting = true; const at = this.due;
    setTimeout(() => {
      this.waiting = false; const now = performance.now(); this.late.push(now - at); if (this.late.length > TIMERS) this.late.shift();
      if (!this.sync) return; if (now >= this.due) this.ask(); else this.plan(); // ein Weckruf hat inzwischen schon gefragt
    }, Math.max(0, at - performance.now()));
  }
  private ask() {
    const { gl, sync } = this, now = performance.now(), ms = now - this.began, lost = gl.isContextLost(), ready = lost || gl.getSyncParameter(sync!, gl.SYNC_STATUS) === gl.SIGNALED;
    if (!ready) { this.least = ms; if (ms < 200) { this.due = now + ASK; this.plan(); return; } }
    gl.deleteSync(sync); this.sync = null; this.known.push(this.least); if (this.known.length > 3) this.known.shift(); if (!lost) this.done(ms, this.least);
  }
}
