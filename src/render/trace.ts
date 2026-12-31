/**
 * Leistungsschreiber: hält je Sekunde fest, wie flüssig gezeichnet wurde und was dabei lief. Bleibt im Gerät, bis der Spieler den Bericht selbst kopiert.
 * Auf dem Handy gibt es keine Messwerkzeuge; ohne diese Zahlen lässt sich nicht unterscheiden, ob das System bremst, die Grafikeinheit oder das eigene Programm.
 */
export interface TraceState { /** Takt der Anzeige in Hz */ hz: number; /** gezeichnet wird jeder so vielte */ every: number; scale: number; px: number; tier: string; held: boolean; calls: number; tris: number; fight: boolean; place: string; /** Netze, Texturen und Programme auf der Grafikkarte */ stock?: readonly [number, number, number] }
interface Row extends TraceState { t: number; fps: number; worst: number; cpu: number; gpu: number }
/** Eine Minute Spiel: An ihr zeigt sich, ob etwas über die Zeit wächst oder langsamer wird */
interface Minute { t: number; /** Bilder und Sekunden im Kampf bzw. in Ruhe */ n: [number, number]; sec: [number, number]; worst: number; slow: number; cpu: number; k: number; gpu: number; g: number; last: TraceState; extra: string }
/** Rechenzeit eines Bildes nach Teilen, nur mit Messblatt (`?messen`). `lap` schlägt die Zeit seit der letzten Marke dem genannten Teil zu. */
export class Laps {
  /** ms des laufenden Bildes */ private now = new Map<string, number>(); private at = 0; /** Teile des letzten ganzen Bildes, größter zuerst */ last = ''; /** Summen seit dem letzten Abholen */ private sum = new Map<string, number>(); private frames = 0;
  start() { this.at = performance.now(); }
  lap(part: string) { const t = performance.now(); this.add(part, t - this.at); this.at = t; }
  add(part: string, ms: number) { this.now.set(part, (this.now.get(part) ?? 0) + ms); }
  /** Das Bild ist fertig und dauerte so viele ms */
  close(ms: number) { this.last = ms > 8 ? this.parts : ''; for (const [k, v] of this.now) this.sum.set(k, (this.sum.get(k) ?? 0) + v); this.frames++; this.now.clear(); }
  /** Teile über 1 ms, größter zuerst */ private get parts(): string { return [...this.now].filter(([, v]) => v >= 1).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${num(v)}`).join(', '); }
  /** Mittel je Bild seit dem letzten Abholen, in ms */ take(): Map<string, number> { const out = new Map<string, number>(); for (const [k, v] of this.sum) out.set(k, v / Math.max(1, this.frames)); this.sum.clear(); this.frames = 0; return out; }
}
/** Sekunden, die der Bericht zurückreicht; Minuten des Langzeitverlaufs; ab so vielen ms gilt ein Bild als Hänger, so viele davon stehen im Bericht */ const KEEP = 600, KEEP_MIN = 180, HITCH = 24, HITCHES = 60;
const num = (v: number, digits = 0) => (Number.isFinite(v) ? v.toFixed(digits) : '-');

export class Trace {
  /** zusätzliche Zähler je Minute, vom Messblatt gesetzt: Name und Wert */ extra: (() => [string, string][]) | null = null; private minutes: Minute[] = []; private minute: Minute | null = null; private hitches: string[] = []; private names = '';
  private rows: Row[] = []; private notes: string[] = []; private span = 0; private n = 0; private worst = 0; private cpu: number[] = []; private t = 0; private gpu = NaN;
  /** Ein gezeichnetes Bild: Abstand zum vorigen und eigene Rechenzeit in ms, dazu das Ziel (bei 30 Bildern ist nicht jedes ein Hänger). `why` = was darin rechnete. true = eine Sekunde ist voll, `close` aufrufen */
  frame(ms: number, cpu: number, goal = 0, why = ''): boolean {
    if (ms > 1500) { this.note(`${Math.round(ms / 1000)} s ohne Bild`); this.t += ms / 1000; this.reset(); return false; }
    if (ms > Math.max(HITCH, goal * 1.6)) { this.hitch++; this.hitches.push(`${num(this.t + this.span / 1000)} s\t${num(ms)}\t${num(cpu)}\t${why}`); if (this.hitches.length > HITCHES) this.hitches.shift(); }
    this.span += ms; this.n++; this.worst = Math.max(this.worst, ms); this.cpu.push(cpu); return this.span >= 1000;
  }
  close(s: TraceState) {
    const sec = this.span / 1000; this.t += sec; const c = this.cpu.sort((a, b) => a - b);
    this.rows.push({ ...s, t: this.t, fps: this.n / sec, worst: this.worst, cpu: c[c.length >> 1] ?? 0, gpu: this.gpu }); if (this.rows.length > KEEP) this.rows.shift(); this.sum(s, sec, c[c.length >> 1] ?? 0); this.reset();
  }
  private hitch = 0;
  private sum(s: TraceState, sec: number, cpu: number) {
    const m = (this.minute ??= { t: this.t - sec, n: [0, 0], sec: [0, 0], worst: 0, slow: 0, cpu: 0, k: 0, gpu: 0, g: 0, last: s, extra: '' }), i = s.fight ? 0 : 1; m.n[i] += this.n; m.sec[i] += sec; m.worst = Math.max(m.worst, this.worst); m.slow += this.hitch; m.cpu += cpu; m.k++; if (Number.isFinite(this.gpu)) { m.gpu += this.gpu; m.g++; } m.last = { ...s };
    if (m.sec[0] + m.sec[1] < 60) return; const x = this.extra?.() ?? []; this.names = x.map(([k]) => k).join('\t'); m.extra = x.map(([, v]) => v).join('\t'); this.minutes.push(m); if (this.minutes.length > KEEP_MIN) this.minutes.shift(); this.minute = null;
  }
  /** gemessene Zeit, bis die Grafikeinheit ein Bild fertig hatte */ measured(ms: number) { this.gpu = ms; }
  note(text: string) { this.notes.push(`${num(this.t)} s: ${text}`); if (this.notes.length > 40) this.notes.shift(); }
  private reset() { this.hitch = 0; this.span = this.n = this.worst = this.cpu.length = 0; this.gpu = NaN; }
  /** Langzeitverlauf, eine Zeile je Minute */
  private long(): string[] {
    if (!this.minutes.length) return []; const rate = (n: number, sec: number) => (sec > 0.5 ? num(n / sec) : '-');
    return ['', 'Verlauf je Minute', ['Minute', 'Bilder/s Kampf', 'Bilder/s Ruhe', 'längstes ms', 'Hänger', 'Rechnen ms', 'Grafik ms', 'Hz', 'jeder', 'Schärfe', 'Aufrufe', 'Dreiecke k', 'Netze', 'Texturen', 'Programme', 'Ort', this.names].join('\t'),
      ...this.minutes.map((m) => { const s = m.last, k = s.stock ?? [NaN, NaN, NaN]; return [num(m.t / 60), rate(m.n[0], m.sec[0]), rate(m.n[1], m.sec[1]), num(m.worst), m.slow, num(m.cpu / m.k, 1), m.g ? num(m.gpu / m.g) : '-', num(s.hz), s.every, num(s.scale, 2), num(s.calls), num(s.tris / 1000), num(k[0]), num(k[1]), num(k[2]), s.place, m.extra].join('\t'); })];
  }
  /** Der Bericht als Text. Gleiche Sekunden hintereinander stehen in einer Zeile. */
  text(head: string[]): string {
    const lines: string[] = []; let from: Row | null = null, last: Row | null = null, fps = 0, k = 0, worst = 0, cpu = 0; const gpus: number[] = [];
    const flush = () => { if (!from || !last) return; lines.push([`${num(from.t)}-${num(last.t)}`, num(from.hz), from.every, num(fps / k), num(worst), num(cpu / k, 1), gpus.length ? num(gpus.reduce((a, b) => a + b, 0) / gpus.length) : '-', num(from.scale, 2), num(from.px, 2), from.held ? 'ja' : '', num(last.calls), num(last.tris / 1000), from.fight ? 'Kampf' : from.place].join('\t')); fps = k = worst = cpu = 0; gpus.length = 0; from = null; };
    const same = (a: Row, b: Row) => a.hz === b.hz && a.every === b.every && a.scale === b.scale && a.held === b.held && a.fight === b.fight && a.place === b.place && Math.abs(a.fps - b.fps) < Math.max(4, a.fps * 0.1);
    for (const r of this.rows) { if (from && (!same(from, r) || k >= 30)) flush(); from ??= r; last = r; fps += r.fps; k++; worst = Math.max(worst, r.worst); cpu += r.cpu; if (Number.isFinite(r.gpu)) gpus.push(r.gpu); } flush();
    return [...head, '', ['Sekunde', 'Anzeige Hz', 'jeder', 'Bilder/s', 'längstes ms', 'Rechnen ms', 'Grafik ms', 'Schärfe', 'Pixel/Punkt', 'gebremst', 'Aufrufe', 'Dreiecke k', 'Ort'].join('\t'), ...lines, ...this.long(), ...(this.hitches.length ? ['', `Hänger (Bilder über ${HITCH} ms)`, ['Zeit', 'ms', 'Rechnen', 'Teile'].join('\t'), ...this.hitches] : []), ...(this.notes.length ? ['', 'Ereignisse', ...this.notes] : [])].join('\n');
  }
}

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
