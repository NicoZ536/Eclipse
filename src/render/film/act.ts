/** Schauspiel: Bewegungsspuren in Sekunden. Jeder Kanal hat eigene Schlüssel; zwischen ihnen läuft er ohne Überschwingen, Hände auf Bögen. */
import { C, newPose, poseOf, type Key, type Pose } from '../figures/anim/pose';
import { curve, slopes } from '../../film/curve';

type Part = keyof Omit<Key, 'u'>;
export type Hold = Omit<Key, 'u'>;
/** Schlüsselbild zur Zeit `t` (s); was fehlt, läuft zwischen seinen Nachbarn durch */
export interface Beat extends Hold { t: number }
const PARTS: [Part, number, number][] = [['hip', C.hip, 3], ['hipR', C.hipR, 3], ['spine', C.spine, 3], ['chest', C.chest, 3], ['head', C.head, 3], ['R', C.R, 3], ['dR', C.dR, 3], ['L', C.L, 3], ['dL', C.dL, 3], ['fR', C.fR, 5], ['fL', C.fL, 5], ['two', C.two, 1], ['root', C.root, 5], ['jaw', C.jaw, 1]];
const RATE = 30;

export interface Act { data: Float32Array; frames: number; from: number }
/** Bäckt eine Spur in ein gleichmäßiges Raster: Abspielen kostet danach fast nichts. */
export function act(base: Hold, beats: Beat[]): Act {
  const rest = poseOf(base), t0 = Math.min(0, ...beats.map((b) => b.t)), t1 = Math.max(0.1, ...beats.map((b) => b.t)), frames = Math.ceil((t1 - t0) * RATE), data = new Float32Array((frames + 1) * C.N); for (let f = 0; f <= frames; f++) data.set(rest, f * C.N);
  for (const [name, off, n] of PARTS) {
    const ks = beats.filter((b) => b[name] !== undefined).sort((a, b) => a.t - b.t); if (!ks.length) continue; const val = (b: Beat, i: number) => { const v = b[name]!; return typeof v === 'number' ? v : (v[i] ?? 0); };
    const first = ks[0]!.t > t0, x = [...(first ? [t0] : []), ...ks.map((k) => k.t)], cols = Array.from({ length: n }, (_, i) => [...(first ? [rest[off + i]!] : []), ...ks.map((k) => val(k, i))]), ms = cols.map((c) => slopes(x, c));
    const arc = name === 'R' || name === 'L', len = arc ? x.map((_, j) => Math.hypot(cols[0]![j]!, cols[1]![j]!, cols[2]![j]!)) : null, ml = len ? slopes(x, len) : null;
    for (let f = 0; f <= frames; f++) { const t = t0 + f / RATE, b = f * C.N + off; for (let i = 0; i < n; i++) data[b + i] = curve(x, cols[i]!, ms[i]!, t); if (len) { const l = Math.hypot(data[b]!, data[b + 1]!, data[b + 2]!) || 1, k = curve(x, len, ml!, t) / l; for (let i = 0; i < 3; i++) data[b + i]! *= k; } }
  }
  return { data, frames, from: t0 };
}
export function sample(a: Act, t: number, out: Pose) { const f = Math.min(a.frames, Math.max(0, (t - a.from) * RATE)), i = Math.min(a.frames - 1, Math.floor(f)), k = f - i, p = i * C.N, q = p + C.N, d = a.data; for (let j = 0; j < C.N; j++) out[j] = d[p + j]! + (d[q + j]! - d[p + j]!) * k; }

/** Atem: Brust hebt sich zuerst, Schultern und Kopf folgen. `k` = Stärke, `hz` = Züge je Sekunde */
export function breathe(P: Pose, t: number, k = 1, hz = 0.28) { const a = t * hz * Math.PI * 2, b = Math.sin(a), h = Math.sin(a - 0.6); P[C.chest]! -= 0.03 * k * b; P[C.spine]! += 0.012 * k * b; P[C.head]! += 0.022 * k * h; P[C.R + 1]! += 0.025 * k * h; P[C.L + 1]! += 0.025 * k * h; P[C.hip + 1]! += 0.006 * k * b; }
/** Gewicht wandert von Bein zu Bein, der Blick schweift ein wenig */
export function shift(P: Pose, t: number, k = 1) { const s = Math.sin(t * 0.9) + 0.4 * Math.sin(t * 1.7 + 1); P[C.hip]! += 0.02 * k * s; P[C.hipR + 2]! += 0.025 * k * s; P[C.chest + 2]! -= 0.022 * k * s; P[C.head + 1]! += 0.05 * k * Math.sin(t * 0.53 + 2); P[C.head + 2]! += 0.02 * k * Math.sin(t * 0.71); }
/** Zittern vor Anspannung oder Kälte */
export function tremble(P: Pose, t: number, k = 1) { const n = (a: number, b: number) => Math.sin(t * a) * Math.sin(t * b + a); for (const o of [C.R, C.L]) { P[o]! += 0.012 * k * n(31, 7.3 + o); P[o + 1]! += 0.012 * k * n(37, 5.1 + o); } P[C.chest + 2]! += 0.008 * k * n(29, 4.7); P[C.head]! += 0.01 * k * n(33, 6.1); P[C.head + 2]! += 0.008 * k * n(27, 5.7); }

/** Nachschwingen: Kopf, Brust und Hände folgen der Vorgabe über leicht unterdämpfte Federn, das Schwere eilt voraus und das Leichte kommt nach. */
const SOFT: [number, number, number, number][] = [[C.hip, 6, 11, 0.9], [C.spine, 3, 9, 0.82], [C.chest, 3, 7.5, 0.74], [C.head, 3, 6, 0.68], [C.R, 3, 6.5, 0.72], [C.L, 3, 6.2, 0.72], [C.dR, 3, 7, 0.75], [C.dL, 3, 7, 0.75]];
export class Follow {
  private x = newPose(); private v = newPose(); private on = false; reset() { this.on = false; }
  /** `k` = wie viel von der Feder zu sehen ist */
  apply(P: Pose, dt: number, k = 1) {
    if (!this.on) { this.x.set(P); this.v.fill(0); this.on = true; return; }
    for (const [o, n, hz, z] of SOFT) { const w = hz * Math.PI * 2; for (let i = o; i < o + n; i++) { let x = this.x[i]!, v = this.v[i]!, left = dt; while (left > 1e-5) { const h = Math.min(left, 1 / 120); v += ((P[i]! - x) * w * w - 2 * z * w * v) * h; x += v * h; left -= h; } this.x[i] = x; this.v[i] = v; P[i] = P[i]! + (x - P[i]!) * k; } }
  }
}
