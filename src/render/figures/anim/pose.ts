/** Posenvektor der Zweibeiner und Schlüsselbild-Clips. Hände werden über Zielpunkt und Waffenrichtung beschrieben, Beine über Fußziele. */
import type { V3 } from '../core/rig';

/** Kanäle im Posenvektor */
export const C = {
  hip: 0, hipR: 3, spine: 6, chest: 9, head: 12,
  /** Hand relativ zur Schulter in Armlängen, im Brustsystem */ R: 15, /** Waffenrichtung im Brustsystem */ dR: 18, L: 21, dL: 24,
  /** Fuß relativ zur Ruhelage in Beinlängen: x, y, z, Neigung, Drehung */ fR: 27, fL: 32,
  /** linke Hand greift die Waffe */ two: 37,
  /** ganze Figur: Gier, Nick, Roll, Höhe, Drehpunkthöhe (Beinlängen) */ root: 38,
  /** Kiefer / Klaue */ jaw: 43, /** Anteil Waffenrichtung relativ zur Welt statt Brust */ N: 44,
} as const;
export type Pose = Float32Array;
export const newPose = (): Pose => new Float32Array(C.N);

export interface Key {
  u: number; hip?: V3; hipR?: V3; spine?: V3; chest?: V3; head?: V3; R?: V3; dR?: V3; L?: V3; dL?: V3;
  fR?: number[]; fL?: number[]; two?: number; root?: number[]; jaw?: number;
}
export interface Clip {
  /** phased: 0..1 Ausholen, 1..2 Schlag, 2..3 Ausklang; sonst 0..1 über die Dauer */ phased: boolean;
  /** volles Raster, wird bei jedem Zugriff neu gefüllt; das Spiel liest nur die drei Felder danach */ readonly data: Float32Array;
  /** Pose im ersten Rasterbild */ rest: Float32Array; /** Kanäle, die sich überhaupt ändern (meist die Hälfte) */ ways: Uint8Array; /** … und nur deren Werte je Rasterbild */ vary: Float32Array;
  frames: number; end: number;
  /** Standarddauer in Sekunden (nicht phasierte Clips) */ dur: number; loop: boolean;
  /** bleibt in der Endpose */ hold: boolean; /** Beine stets vom Clip */ fullBody: boolean; /** Beine laufen auch im Wirkteil weiter (Sturmläufe) */ run: boolean;
  /** Überblendzeit beim Start */ blend: number;
  /** eigene Dauer gilt, auch wenn die Simulation eine andere nennt */ fix: boolean;
  /** Schlag mit eigener Zeitkarte (timing.ts) */ strike: boolean; /** Wucht 0..1, lässt den Körper nach der Berührung ausschwingen */ heft: number; /** Drehsinn des Schlags, + = nach links */ spin: number;
  /** Sekunden bis zum Ziel und bis ans Ende des Durchschwungs, siehe `strikeU` */ swing?: number; follow?: number;
  /** anhaltende Wirkung, siehe `sustainU` */ sustain?: boolean;
  /** Clipzeit → Zeit, in der die Bewegung geschrieben ist (weight.ts); `add` und die Eigenbewegung der Figur rechnen darin */ back?: (u: number) => number;
  /** Nachgeben der Knie, wenn die Figur danach in den Stand zurückkehrt, 0 = keines */ settle?: number;
  /** laufende Überlagerung */ add?: (p: Pose, t: number, u: number) => void;
}

const CHANNELS: [keyof Omit<Key, 'u'>, number, number][] = [['hip', C.hip, 3], ['hipR', C.hipR, 3], ['spine', C.spine, 3], ['chest', C.chest, 3], ['head', C.head, 3], ['R', C.R, 3], ['dR', C.dR, 3], ['L', C.L, 3], ['dL', C.dL, 3], ['fR', C.fR, 5], ['fL', C.fL, 5], ['two', C.two, 1], ['root', C.root, 5], ['jaw', C.jaw, 1]];

export function poseOf(k: Omit<Key, 'u'>, base?: Pose): Pose {
  const p = newPose(); if (base) p.set(base);
  for (const [n, o, c] of CHANNELS) { const v = k[n]; if (v === undefined) continue; if (typeof v === 'number') p[o] = v; else for (let i = 0; i < c; i++) p[o + i] = v[i] ?? 0; }
  return p;
}

/**
 * Kurve durch Stützwerte mit stetiger Geschwindigkeit. Die Steigungen wiegen beide Nachbarabschnitte nach ihrer Dauer; an Umkehrpunkten sind sie null und nie steiler als
 * das Dreifache des flacheren Nachbarn, darum schwingt in Haltephasen nichts über. `loop`: Anfang und Ende gehen ineinander über.
 */
class Curve {
  private m: Float64Array; private i = 0;
  constructor(private x: readonly number[], private y: readonly number[], loop = false) {
    const n = x.length, m = (this.m = new Float64Array(n)), d = (i: number) => (y[i + 1]! - y[i]!) / Math.max(1e-6, x[i + 1]! - x[i]!);
    const tan = (a: number, ha: number, b: number, hb: number) => (a * b <= 0 ? 0 : Math.sign(a) * Math.min(Math.abs((hb * a + ha * b) / (ha + hb)), 3 * Math.min(Math.abs(a), Math.abs(b))));
    for (let i = 1; i < n - 1; i++) m[i] = tan(d(i - 1), x[i]! - x[i - 1]!, d(i), x[i + 1]! - x[i]!);
    if (loop && n > 2) m[0] = m[n - 1] = tan(d(n - 2), x[n - 1]! - x[n - 2]!, d(0), x[1]! - x[0]!);
  }
  /** Wert an der Stelle x; gedacht für aufsteigende Abfragen */
  at(x: number): number {
    const { x: xs, y: ys, m } = this, n = xs.length; if (x <= xs[0]!) return ys[0]!; if (x >= xs[n - 1]!) return ys[n - 1]!;
    let i = this.i; if (x < xs[i]!) i = 0; while (x > xs[i + 1]!) i++; this.i = i; const h = xs[i + 1]! - xs[i]!, t = (x - xs[i]!) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i]! + (t3 - 2 * t2 + t) * h * m[i]! + (3 * t2 - 2 * t3) * ys[i + 1]! + (t3 - t2) * h * m[i + 1]!;
  }
}

export interface ClipOpt {
  phased?: boolean; dur?: number; loop?: boolean; hold?: boolean; fullBody?: boolean; run?: boolean; blend?: number; fix?: boolean; add?: Clip['add'];
  /** Schlag mit eigener Zeitkarte, siehe `strikeU` in timing.ts */ strike?: boolean; /** Anteil, zu dem der Kopf gegen die Drehung des Rumpfs am Ziel bleibt */ gaze?: number; /** Wucht des Schlags 0..1: Ausschwingen des Körpers danach */ heft?: number; swing?: number; follow?: number; /** anhaltende Wirkung, siehe `sustainU` */ sustain?: boolean; back?: Clip['back']; settle?: number;
  /** Gegenbewegung vor dem Ausholen: Hüfte und Rumpf gehen erst um diesen Anteil in die andere Richtung */ dip?: number;
  /** Nacharbeit am gebackenen Raster, einmal je Haltung (captains_force.ts) */ post?: (r: { data: Float32Array; frames: number; end: number; stance: Pose }) => void;
}
/** Liegen zwei Waffenrichtungen einander fast gegenüber, führt der Weg oben und außen herum: Geradewegs dazwischen liegt null, dort schlüge die Waffe um. `t` = Lage im Abschnitt von a nach b */
function arch(d: Float32Array, o: number, a: number[], b: number[], t: number, out: number) {
  const la = Math.hypot(...a) || 1, lb = Math.hypot(...b) || 1, c = (a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!) / (la * lb), w = Math.min(1, Math.max(0, (-0.15 - c) / 0.45)) * 4 * t * (1 - t); if (w <= 0) return;
  let ax = b[0]! / lb - a[0]! / la, ay = b[1]! / lb - a[1]! / la, az = b[2]! / lb - a[2]! / la; const l = Math.hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l;
  let x = 0.5 * out, y = 0.85 * Math.tanh(3 * (a[1]! / la + b[1]! / lb) + 0.9), z = 0.15; /* Schwünge von unten bleiben unten */ const k = x * ax + y * ay + z * az; x -= ax * k; y -= ay * k; z -= az * k; const n = Math.hypot(x, y, z) || 1; d[o]! += (x / n) * w; d[o + 1]! += (y / n) * w; d[o + 2]! += (z / n) * w;
}
/** Bäckt Schlüsselbilder in ein gleichmäßiges Raster. Fehlende Kanäle bleiben in der Grundhaltung. `paws`: Vierbeiner, dort sind dR und dL Hinterpfoten und keine Richtungen. */
export function bakeClip(stance: Pose, keys: Key[], o: ClipOpt = {}, paws = false): Clip {
  const phased = o.phased ?? true, end = phased ? 3 : 1, frames = phased ? 96 : 48, data = new Float32Array((frames + 1) * C.N), hold = o.hold ?? false, loop = o.loop ?? false;
  for (let f = 0; f <= frames; f++) data.set(stance, f * C.N);
  for (const [n, off, c] of CHANNELS) {
    const ks = keys.filter((k) => k[n] !== undefined); if (!ks.length) continue;
    const xs = ks.map((k) => k.u), val = (k: Key, i: number) => { const v = k[n]!; return typeof v === 'number' ? v : (v[i] ?? 0); };
    const pre = xs[0]! > 0, post = !hold && !loop && xs[xs.length - 1]! < end, X = [...(pre ? [0] : []), ...xs, ...(post ? [end] : [])], cols: number[][] = [];
    for (let i = 0; i < c; i++) cols.push([...(pre ? [stance[off + i]!] : []), ...ks.map((k) => val(k, i)), ...(post ? [stance[off + i]!] : [])]);
    if (o.dip && pre && xs[0]! > 0.2 && off < C.head) { X.splice(1, 0, xs[0]! * 0.36); for (const y of cols) y.splice(1, 0, y[0]! - o.dip * (y[1]! - y[0]!)); }
    const curves = cols.map((y) => new Curve(X, y, loop)), reach = n === 'R' || n === 'L' ? new Curve(X, X.map((_, j) => Math.hypot(cols[0]![j]!, cols[1]![j]!, cols[2]![j]!)), loop) : null;
    for (let f = 0; f <= frames; f++) {
      const u = (f / frames) * end, b = f * C.N + off; for (let i = 0; i < c; i++) data[b + i] = curves[i]!.at(u);
      if (reach) { const l = Math.hypot(data[b]!, data[b + 1]!, data[b + 2]!) || 1, q = reach.at(u) / l - 1, k = 1 + 0.4 * Math.tanh(q / 0.4); data[b]! *= k; data[b + 1]! *= k; data[b + 2]! *= k; } else if (!paws && (n === 'dR' || n === 'dL')) { let i = 0; while (i < X.length - 2 && u > X[i + 1]!) i++; if (u > X[i]! && u < X[i + 1]!) arch(data, b, cols.map((y) => y[i]!), cols.map((y) => y[i + 1]!), (u - X[i]!) / (X[i + 1]! - X[i]!), n === 'dR' ? -1 : 1); } // Bogen statt Sehne, aber gedeckelt: Dicht an der Schulter vorbei schlüge die Hand sonst um
    }
  }
  o.post?.({ data, frames, end, stance });
  if (o.gaze) for (let f = 0, rest = stance[C.hipR + 1]! + stance[C.spine + 1]! + stance[C.chest + 1]!; f <= frames; f++) { const b = f * C.N; data[b + C.head + 1]! -= o.gaze * (data[b + C.hipR + 1]! + data[b + C.spine + 1]! + data[b + C.chest + 1]! - rest); }
  const spin = o.strike ? data[Math.round((1.36 / 3) * frames) * C.N + C.chest + 1]! - data[Math.round((0.86 / 3) * frames) * C.N + C.chest + 1]! : 0;
  return { phased, ...slimGrid(data, frames), get data() { return fullGrid(this); }, frames, end, dur: o.dur ?? 0.6, loop, hold, fullBody: o.fullBody ?? false, run: o.run ?? false, blend: o.blend ?? 0.1, fix: o.fix ?? false, strike: o.strike ?? false, heft: o.heft ?? 0, spin, ...(o.add ? { add: o.add } : {}), ...(o.back ? { back: o.back } : {}), ...(o.swing ? { swing: o.swing } : {}), ...(o.follow ? { follow: o.follow } : {}), ...(o.sustain ? { sustain: true } : {}), ...(o.settle ? { settle: o.settle } : {}) };
}
/** Ein Raster hält 44 Kanäle je Bild, viele davon stehen still: Sie liegen nur einmal da. Verglichen wird bitweise, damit jedes Bild genau dieselbe Pose ergibt. */
function slimGrid(data: Float32Array, frames: number): Pick<Clip, 'rest' | 'ways' | 'vary'> {
  const N = C.N, bits = new Uint32Array(data.buffer, data.byteOffset, data.length), ways: number[] = [];
  for (let j = 0; j < N; j++) for (let i = j + N; i < bits.length; i += N) if (bits[i] !== bits[j]) { ways.push(j); break; }
  const m = ways.length, vary = new Float32Array((frames + 1) * m); for (let f = 0; f <= frames; f++) for (let k = 0; k < m; k++) vary[f * m + k] = data[f * N + ways[k]!]!;
  return { rest: data.slice(0, N), ways: Uint8Array.from(ways), vary };
}
function fullGrid(c: Clip): Float32Array { const { rest, ways, vary, frames } = c, N = C.N, m = ways.length, out = new Float32Array((frames + 1) * N); for (let f = 0; f <= frames; f++) { out.set(rest, f * N); for (let k = 0; k < m; k++) out[f * N + ways[k]!] = vary[f * m + k]!; } return out; }
/** Pose zur Clipzeit u: kubisch zwischen den Rasterbildern, damit auch lange Ausholbewegungen bei 120 Bildern keine Knicke zeigen. */
export function sampleClip(c: Clip, u: number, out: Pose) {
  const { rest, ways, vary: d } = c, n = c.frames, f = Math.min(n, Math.max(0, (u / c.end) * n)), i = Math.min(n - 1, Math.floor(f)), t = f - i, N = C.N, m = ways.length, t2 = t * t, t3 = t2 * t;
  const b = i * m, a = i > 0 ? b - m : c.loop ? (n - 1) * m : b, e = b + m, g = i < n - 1 ? e + m : c.loop ? m : e, wa = -0.5 * t3 + t2 - 0.5 * t, wb = 1.5 * t3 - 2.5 * t2 + 1, we = -1.5 * t3 + 2 * t2 + 0.5 * t, wg = 0.5 * t3 - 0.5 * t2;
  for (let j = 0; j < N; j++) { const v = rest[j]!; out[j] = v * wa + v * wb + v * we + v * wg; } // auch Stehendes in derselben Rechnung: Die Gewichte ergeben zusammen nicht auf das letzte Bit eins
  for (let k = 0; k < m; k++) out[ways[k]!] = d[a + k]! * wa + d[b + k]! * wb + d[e + k]! * we + d[g + k]! * wg;
}
export function mixPose(a: Pose, b: Pose, t: number, out: Pose, from = 0, to: number = C.N) { for (let i = from; i < to; i++) out[i] = a[i]! + (b[i]! - a[i]!) * t; }
