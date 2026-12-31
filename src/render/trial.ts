/**
 * Grafikprobe des Messblatts (`?messen`): Was kostet welcher Teil des Bildes am echten Gerät? Im gewöhnlichen Spiel wird diese Datei nicht geladen.
 *
 * Ein einzelnes Bild lässt sich in Safari nicht genau stoppen: Die Uhr geht in ganzen Millisekunden, und ob die Grafikeinheit fertig ist, erfährt die Seite nur in groben Schritten. Darum entsteht jedes Bild
 * abwechselnd ein-, zwei- und dreimal hintereinander. Alles Feste (Umweg zum Grafikprozess, Warten, Uhr) steckt in jedem Bild gleich oft; der Anstieg von einem zu drei Durchgängen ist die Zeit je Durchgang.
 * Gewartet wird, indem ein Bildpunkt zurückgelesen wird: Das kehrt erst zurück, wenn alles davor gezeichnet ist.
 * Die Zahl der Durchgänge wechselt von Bild zu Bild, damit der Takt des Grafikchips für alle derselbe ist. Jeder Teil kommt auf dem Hin- und auf dem Rückweg dran, damit Erwärmung keinen bevorzugt.
 */
import type * as THREE from 'three';
import type { RenderApi, TrialDraw, TrialPart } from '../contracts/app';

/** Teile der Reihe nach; der erste ist das volle Bild, an dem alle anderen gemessen werden */
export const TRIAL: readonly (readonly [TrialPart, string])[] = [['voll', 'volles Bild'], ['punkte', 'halb so viele Bildpunkte'], ['schatten', 'ohne neue Schattenkarte'], ['leuchthof', 'ohne Leuchthof'], ['figuren', 'ohne Figuren'], ['leer', 'leere Szene']];
/** Sekunden je Abschnitt; die ersten davon zählen nicht (Umstellen der Bildziele) */ const HOLD = 3.2, SETTLE = 0.5;
/** Dauer der ganzen Probe in Sekunden */ export const TRIAL_SECONDS = Math.ceil(2 * TRIAL.length * HOLD);
/** Durchgänge je Bild, reihum: hin und zurück, damit eine langsame Drift herausfällt */ const TURNS = [1, 2, 3, 3, 2, 1] as const;
/** So viele Reihen braucht ein Teil mindestens */ const ENOUGH = 4;

/** Ein Bild zeichnen, ohne den Teil. Danach ist alles wieder wie zuvor */
export function without(part: TrialPart, gl: THREE.WebGLRenderer, scene: THREE.Scene, figures: Iterable<THREE.Object3D>, draw: () => void) {
  const hidden: THREE.Object3D[] = [], hide = (o: THREE.Object3D) => { if (o.visible) { o.visible = false; hidden.push(o); } }, auto = gl.shadowMap.autoUpdate;
  if (part === 'figuren') for (const f of figures) hide(f); if (part === 'leer') for (const o of scene.children) if (!(o as THREE.Light).isLight) hide(o); if (part === 'schatten') { gl.shadowMap.autoUpdate = false; gl.shadowMap.needsUpdate = false; }
  try { draw(); } finally { for (const o of hidden) o.visible = true; gl.shadowMap.autoUpdate = auto; }
}

/** Eine Reihe aus sechs Bildern: ms je Durchgang, fester Anteil, Rechenzeit je Durchgang und wie krumm der Anstieg ist (0 = gerade) */
export interface Series { pass: number; fixed: number; cpu: number; bend: number }
const slope = (t: readonly number[]) => (t[2]! + t[3]! - t[0]! - t[5]!) / 4;
/** Ausgleichsgerade durch die sechs Zeiten einer Reihe */
export function seriesOf(ms: readonly number[], cpu: readonly number[]): Series {
  const pass = slope(ms), mean = ms.reduce((a, b) => a + b, 0) / ms.length; return { pass, fixed: mean - 2 * pass, cpu: slope(cpu), bend: (ms[2]! + ms[3]! - 2 * (ms[1]! + ms[4]!) + ms[0]! + ms[5]!) / 2 };
}

/** Zeichnet und stoppt die Bilder eines Abschnitts */
export class PassMeter {
  readonly series: Series[] = []; /** Bilder der ersten halben Sekunde zählen nicht */ counts = false; private ms: number[] = []; private cpu: number[] = []; private pixel = new Uint8Array(4);
  constructor(private part: TrialPart, private clock = () => performance.now()) {}
  /** Erst wenn alles Aufgetragene gezeichnet ist, kommt dieser eine Bildpunkt zurück */
  private finish(gl: THREE.WebGLRenderer, ctx: WebGL2RenderingContext) { gl.setRenderTarget(null); ctx.readPixels(0, 0, 1, 1, ctx.RGBA, ctx.UNSIGNED_BYTE, this.pixel); }
  readonly draw: TrialDraw = (renderer, scene, figures, paint) => {
    const gl = renderer as THREE.WebGLRenderer, ctx = gl.getContext() as WebGL2RenderingContext, turns = TURNS[this.ms.length]!, { clock } = this;
    this.finish(gl, ctx); const from = clock(); let cpu = 0;
    // Jeder Durchgang geht sofort hinüber: So rechnet die Grafikeinheit schon, während der nächste entsteht, und der Anstieg enthält nicht beides hintereinander
    without(this.part, gl, scene as THREE.Scene, figures as THREE.Object3D[], () => { for (let i = 0; i < turns; i++) { paint(i > 0); ctx.flush(); } }); cpu = clock() - from; this.finish(gl, ctx); const ms = clock() - from;
    if (!this.counts) return ms; this.ms.push(ms); this.cpu.push(cpu); if (this.ms.length === TURNS.length) { this.series.push(seriesOf(this.ms, this.cpu)); this.ms = []; this.cpu = []; } return ms;
  };
}

/** Mittel ohne das kleinste und das größte Viertel: Einzelne Hänger fallen heraus, die Auflösung bleibt feiner als die Uhr */
export function middle(list: readonly number[]): number { const l = [...list].sort((a, b) => a - b), cut = Math.floor(l.length / 4), kept = l.slice(cut, l.length - cut); return kept.length ? kept.reduce((a, b) => a + b, 0) / kept.length : NaN; }
/** Unsicherheit (rund 95 %) des gestutzten Mittels nach Tukey und McLaughlin: Streuung, nachdem die Ränder auf den letzten behaltenen Wert gesetzt sind. Wenige Reihen machen sie größer */
function spread(list: readonly number[]): number {
  const l = [...list].sort((a, b) => a - b), n = l.length, cut = Math.floor(n / 4), kept = n - 2 * cut, free = kept - 1, student = 1.96 + 2.4 / free + 8.3 / free ** 3 /* Näherung der t-Verteilung */; if (kept < 2) return NaN;
  const pulled = l.map((v) => Math.min(l[n - 1 - cut]!, Math.max(l[cut]!, v))), mean = pulled.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(pulled.reduce((a, v) => a + (v - mean) ** 2, 0) / (n - 1));
  return (student * sd) / ((kept / n) * Math.sqrt(n));
}
/** Unsicherheit eines Teils: Streuung aller Reihen oder halber Abstand der beiden Runden, je nachdem, was größer ist */
function doubt(rounds: readonly (readonly number[])[]): number {
  const [a = [], b = []] = rounds; return Math.max(spread([...a, ...b]), a.length && b.length ? Math.abs(middle(a) - middle(b)) / 2 : 0);
}
const n2 = (v: number) => (Number.isFinite(v) ? v.toFixed(2) : '-');

/** Bericht aus den Reihen je Teil (in der Folge von TRIAL) und Runde */
export function trialText(rounds: readonly (readonly Series[])[][], stopped = ''): string {
  const cells = rounds.map((parts) => {
    const all = parts.flat(), of = (k: keyof Series) => middle(all.map((s) => s[k])); return { n: all.length, pass: of('pass'), cpu: of('cpu'), fixed: of('fixed'), bend: of('bend'), err: doubt(parts.map((p) => p.map((s) => s.pass))), split: parts.map((p) => n2(middle(p.map((s) => s.pass)))).join(' / ') };
  }), full = cells[0]!, enough = (c: typeof full) => c.n >= ENOUGH;
  const verdict = (c: typeof full, i: number) => {
    if (!enough(c)) return 'zu wenige Messungen'; const bound = c.pass <= c.cpu * 1.15 ? ' (vom Prozessor begrenzt, die Grafikeinheit braucht höchstens so lange)' : ''; if (!i) return bound.trim(); if (!enough(full)) return 'kein Vergleich'; const saves = full.pass - c.pass, err = Math.hypot(full.err, c.err);
    return `${Math.abs(saves) <= err ? 'nicht messbar, ' : ''}${saves < 0 ? 'mehr' : 'spart'} ${n2(Math.abs(saves))} ± ${n2(err)}${bound}`;
  };
  return ['Grafikprobe: ms je Durchgang, aus dem Anstieg von einem zu drei Durchgängen je Bild', ...(stopped ? [stopped] : []), ['Teil', 'ms', '±', 'Runde 1 / 2', 'Rechnen', 'fest', 'krumm', 'Reihen', 'gegen das volle Bild'].join('\t'),
    ...cells.map((c, i) => { const ok = enough(c); return [TRIAL[i]![1], ...(ok ? [n2(c.pass), n2(c.err), c.split, n2(c.cpu), n2(c.fixed), n2(c.bend)] : ['-', '-', '-', '-', '-', '-']), c.n, verdict(c, i)].join('\t'); }),
    'fest = kostet jedes Bild einmal (Warten, Umweg, Uhr). krumm = Abweichung vom geraden Anstieg in ms: nahe 0 heißt, der dritte Durchgang kostet so viel wie der zweite.'].join('\n');
}

/** Uhr in Sekunden und Warten, für Tests austauschbar */ export interface TrialTime { now(): number; wait(sec: number): Promise<void> }
const realTime: TrialTime = { now: () => performance.now() / 1000, wait: (sec) => new Promise((ok) => { setTimeout(ok, sec * 1000); }) };
export interface TrialStep { /** Sekunden bis zum Ende */ left: number; name: string }
let running = false; export const trialRuns = () => running;
/** Die Probe, rund 40 Sekunden. Abbrechen über `signal`; danach ist auf jedem Weg alles wie zuvor. Eine zweite daneben gibt es nicht. */
export async function graphicsTrial(render: Pick<RenderApi, 'trial'>, tell: (step: TrialStep) => void, signal?: AbortSignal, time: TrialTime = realTime, meter = (part: TrialPart) => new PassMeter(part)): Promise<string> {
  if (running) throw new Error('Die Probe läuft schon'); if (!render.trial) throw new Error('Dieses Bild kennt keine Probe'); running = true;
  const got = TRIAL.map((): Series[][] => [[], []]), way = [0, 1].flatMap((round) => { const l = TRIAL.map((_, i) => ({ i, round })); return round ? l.reverse() : l; }), start = time.now(), end = start + way.length * HOLD;
  /** Bis zu diesem Zeitpunkt warten, in kleinen Schritten, damit die Anzeige mitzählt und ein Abbruch gleich wirkt. Nach der Uhr, denn schwere Bilder halten auch das Warten auf. false = abgebrochen */
  const until = async (at: number, name: string) => { while (!signal?.aborted) { const now = time.now(); if (now >= at) return true; tell({ left: Math.max(0, end - now), name }); await time.wait(Math.min(0.1, at - now)); } return false; };
  try {
    for (const [nr, { i, round }] of way.entries()) {
      const [part, name] = TRIAL[i]!, m = meter(part); got[i]![round] = m.series; render.trial(part, () => {}, m.draw);
      const from = start + nr * HOLD; if (!(await until(from + SETTLE, name))) break; m.counts = true; const on = await until(from + HOLD, name); m.counts = false; if (!on) break;
    }
  } finally { render.trial(null); running = false; }
  return trialText(got, signal?.aborted ? `abgebrochen nach ${Math.round(time.now() - start)} s: ${typeof signal.reason === 'string' ? signal.reason : 'von Hand'}` : '');
}
