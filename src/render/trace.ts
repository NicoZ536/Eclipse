/**
 * Leistungsschreiber: hält je Sekunde fest, wie flüssig gezeichnet wurde und was dabei lief. Bleibt im Gerät, bis der Spieler den Bericht selbst kopiert.
 * Auf dem Handy gibt es keine Messwerkzeuge; ohne diese Zahlen lässt sich nicht unterscheiden, ob das System bremst, die Grafikeinheit oder das eigene Programm.
 * Der Renderer führt ihn immer: Der Knopf „Leistungsbericht kopieren“ in den Einstellungen liest ihn. Mit dem Messblatt (`?messen`) kommen Teile, Auslöser, Ort und weitere Abschnitte dazu, siehe app/messen.ts.
 */
import type { PerfLog, PerfState } from '../contracts/app';
import type { Causes } from './causes';
export { GpuMeter } from './meter';

/** Ort der Sekunden, in denen die Grafikprobe läuft */ export const TRIAL_PLACE = 'Probe';
export type TraceState = PerfState;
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
  close(ms: number) { this.each?.(this.now, ms); this.last = ms > 8 ? this.parts : ''; for (const [k, v] of this.now) this.sum.set(k, (this.sum.get(k) ?? 0) + v); this.frames++; this.now.clear(); }
  /** bekommt die Teile jedes Bildes, vom Messblatt gesetzt */ each: ((parts: ReadonlyMap<string, number>, ms: number) => void) | null = null;
  /** Teile über 1 ms, größter zuerst */ private get parts(): string { return [...this.now].filter(([, v]) => v >= 1).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${num(v)}`).join(', '); }
  /** Mittel je Bild seit dem letzten Abholen, in ms */ take(): Map<string, number> { const out = new Map<string, number>(); for (const [k, v] of this.sum) out.set(k, v / Math.max(1, this.frames)); this.sum.clear(); this.frames = 0; return out; }
}
/** So lange (ms) nach der Probe zählen Bilder noch zu ihr: Dann entstehen die Bildziele neu */ const AFTER_TRIAL = 500;
/** Ab so vielen ms gilt eine Lücke als „ohne Bild“ */ export const BLANK = 1500;
/** Sekunden, die der Bericht zurückreicht; Minuten des Langzeitverlaufs; ab so vielen ms gilt ein Bild als Hänger, so viele der letzten und der längsten stehen im Bericht */ const KEEP = 600, KEEP_MIN = 180, HITCH = 24, HITCHES = 60, LONGEST = 30;
const num = (v: number, digits = 0) => (Number.isFinite(v) ? v.toFixed(digits) : '-');

const HITCH_HEAD = ['Zeit', 'ms', 'Rechnen', 'Teile', 'Ort', 'Auslöser'].join('\t');
interface Hitch { ms: number; line: string }

export class Trace implements PerfLog {
  readonly laps = new Laps();
  /** was seit dem letzten Bild entstand oder geschah, vom Messblatt gesetzt */ causes: Causes | null = null;
  /** genauer Ort zum Hänger, etwa das Gebiet */ where: ((place: string) => string) | null = null;
  /** Ort einer Sekunde genauer, etwa „Laufen“ statt „Welt“ */ ground: ((place: string) => string) | null = null;
  /** weitere Abschnitte am Ende des Berichts */ tail: (() => string[]) | null = null;
  /** ms, die noch zur Probe zählen */ private trialRest = 0; private longest: Hitch[] = [];
  /** zusätzliche Zähler je Minute, vom Messblatt gesetzt: Name und Wert */ extra: (() => [string, string][]) | null = null; private minutes: Minute[] = []; private minute: Minute | null = null; private hitches: string[] = []; private names = '';
  private rows: Row[] = []; private notes: string[] = []; private span = 0; private n = 0; private worst = 0; private cpu: number[] = []; private t = 0; private gpu = NaN;
  attach(gl: unknown) { this.causes?.attach(gl); }
  /** Anfang eines Bildes: Was bis hier geschah, gehört zum Abstand davor */
  begin() { this.causes?.cut(performance.now()); this.laps.start(); }
  /** Ein gezeichnetes Bild: Abstand zum vorigen und eigene Rechenzeit in ms, dazu das Ziel (bei 30 Bildern ist nicht jedes ein Hänger). `why` = was darin rechnete. true = eine Sekunde ist voll, `close` aufrufen */
  frame(ms: number, cpu: number, goal = 0, why = '', place = ''): boolean {
    const trial = this.inTrial(ms, place);
    if (ms > BLANK) { this.log(`${Math.round(ms / 1000)} s ohne Bild${this.causes ? `: ${this.causes.absence(ms)}` : ''}${trial ? ' (Probe)' : ''}`); this.t += ms / 1000; this.reset(); return false; }
    if (!trial && ms > Math.max(HITCH, goal * 1.6)) this.addHitch(ms, cpu, why, place);
    this.span += ms; this.n++; this.worst = Math.max(this.worst, ms); this.cpu.push(cpu); return this.span >= 1000;
  }
  /** Gehört der Abstand vor diesem Bild zur Probe? Beginnt oder endet sie, wird die angebrochene Sekunde abgelegt, damit sich nichts mischt */
  private inTrial(ms: number, place: string): boolean {
    const was = this.trialRest > 0; if (place === TRIAL_PLACE) this.trialRest = AFTER_TRIAL; else if (was) this.trialRest -= ms;
    const now = was || this.trialRest > 0; if (now !== this.trial) { this.trial = now; this.t += this.span / 1000; this.reset(); } return now;
  }
  private trial = false;
  private addHitch(ms: number, cpu: number, why: string, place: string) {
    this.hitch++; const line = [`${num(this.t + this.span / 1000)} s`, num(ms), num(cpu), why, (this.where?.(place) ?? place) || 'unbekannt', this.causes?.text() ?? 'unbekannt'].join('\t');
    this.hitches.push(line); if (this.hitches.length > HITCHES) this.hitches.shift();
    const { longest } = this; if (longest.length === LONGEST && ms <= longest[LONGEST - 1]!.ms) return;
    const at = longest.findIndex((h) => h.ms < ms); longest.splice(at < 0 ? longest.length : at, 0, { ms, line }); if (longest.length > LONGEST) longest.pop();
  }
  close(state: TraceState) {
    const s = this.trial ? { ...state, place: TRIAL_PLACE, fight: false } : { ...state, place: this.ground?.(state.place) ?? state.place };
    const sec = this.span / 1000; this.t += sec; const c = this.cpu.sort((a, b) => a - b);
    this.rows.push({ ...s, t: this.t, fps: this.n / sec, worst: this.worst, cpu: c[c.length >> 1] ?? 0, gpu: this.gpu }); if (this.rows.length > KEEP) this.rows.shift(); if (!this.trial) this.sum(s, sec, c[c.length >> 1] ?? 0); this.reset();
  }
  private hitch = 0;
  private sum(s: TraceState, sec: number, cpu: number) {
    const m = (this.minute ??= { t: this.t - sec, n: [0, 0], sec: [0, 0], worst: 0, slow: 0, cpu: 0, k: 0, gpu: 0, g: 0, last: s, extra: '' }), i = s.fight ? 0 : 1; m.n[i] += this.n; m.sec[i] += sec; m.worst = Math.max(m.worst, this.worst); m.slow += this.hitch; m.cpu += cpu; m.k++; if (Number.isFinite(this.gpu)) { m.gpu += this.gpu; m.g++; } m.last = { ...s };
    if (m.sec[0] + m.sec[1] < 60) return; const x = this.extra?.() ?? []; this.names = x.map(([k]) => k).join('\t'); m.extra = x.map(([, v]) => v).join('\t'); this.minutes.push(m); if (this.minutes.length > KEEP_MIN) this.minutes.shift(); this.minute = null;
  }
  /** gemessene Zeit, bis die Grafikeinheit ein Bild fertig hatte */ measured(ms: number) { this.gpu = ms; }
  /** Ereignis, vom Renderer gemeldet: Es zählt auch als Auslöser */ note(text: string) { this.causes?.note(text); this.log(text); }
  private log(text: string) { this.notes.push(`${num(this.t)} s: ${text}`); if (this.notes.length > 40) this.notes.shift(); }
  private reset() { this.hitch = 0; this.span = this.n = this.worst = this.cpu.length = 0; this.gpu = NaN; }
  /** Langzeitverlauf, eine Zeile je Minute */
  private long(): string[] {
    if (!this.minutes.length) return []; const rate = (n: number, sec: number) => (sec > 0.5 ? num(n / sec) : '-');
    return ['', 'Verlauf je Minute', ['Minute', 'Bilder/s Kampf', 'Bilder/s Ruhe', 'längstes ms', 'Hänger', 'Rechnen ms', 'Grafik ms', 'Hz', 'jeder', 'Schärfe', 'Aufrufe', 'Dreiecke k', 'Netze', 'Texturen', 'Programme', 'Ort', this.names].join('\t'),
      ...this.minutes.map((m) => { const s = m.last, k = s.stock ?? [NaN, NaN, NaN]; return [num(m.t / 60), rate(m.n[0], m.sec[0]), rate(m.n[1], m.sec[1]), num(m.worst), m.slow, num(m.cpu / m.k, 1), m.g ? num(m.gpu / m.g) : '-', num(s.hz), s.every, num(s.scale, 2), num(s.calls), num(s.tris / 1000), num(k[0]), num(k[1]), num(k[2]), s.place, m.extra].join('\t'); })];
  }
  private stalls(): string[] {
    if (!this.hitches.length) return [];
    return ['', `Hänger (Bilder über ${HITCH} ms), die letzten ${this.hitches.length}. Auslöser = was in dieser Zeit neu entstand oder geschah`, HITCH_HEAD, ...this.hitches, '', `Die ${this.longest.length} längsten Hänger`, HITCH_HEAD, ...this.longest.map((h) => h.line)];
  }
  /** Der Bericht als Text. Gleiche Sekunden hintereinander stehen in einer Zeile. */
  text(head: string[]): string {
    const lines: string[] = []; let from: Row | null = null, last: Row | null = null, fps = 0, k = 0, worst = 0, cpu = 0; const gpus: number[] = [];
    const flush = () => { if (!from || !last) return; lines.push([`${num(from.t)}-${num(last.t)}`, num(from.hz), from.every, num(fps / k), num(worst), num(cpu / k, 1), gpus.length ? num(gpus.reduce((a, b) => a + b, 0) / gpus.length) : '-', num(from.scale, 2), num(from.px, 2), from.held ? 'ja' : '', num(last.calls), num(last.tris / 1000), from.fight ? 'Kampf' : from.place].join('\t')); fps = k = worst = cpu = 0; gpus.length = 0; from = null; };
    const same = (a: Row, b: Row) => a.hz === b.hz && a.every === b.every && a.scale === b.scale && a.held === b.held && a.fight === b.fight && a.place === b.place && Math.abs(a.fps - b.fps) < Math.max(4, a.fps * 0.1);
    for (const r of this.rows) { if (from && (!same(from, r) || k >= 30)) flush(); from ??= r; last = r; fps += r.fps; k++; worst = Math.max(worst, r.worst); cpu += r.cpu; if (Number.isFinite(r.gpu)) gpus.push(r.gpu); } flush();
    return [...head, '', ['Sekunde', 'Anzeige Hz', 'jeder', 'Bilder/s', 'längstes ms', 'Rechnen ms', 'Grafik ms', 'Schärfe', 'Pixel/Punkt', 'gebremst', 'Aufrufe', 'Dreiecke k', 'Ort'].join('\t'), ...lines, ...this.long(), ...this.stalls(), ...(this.notes.length ? ['', 'Ereignisse', ...this.notes] : []), ...(this.tail?.() ?? [])].join('\n');
  }
}
