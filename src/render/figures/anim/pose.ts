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
  data: Float32Array; frames: number; end: number;
  /** Standarddauer in Sekunden (nicht phasierte Clips) */ dur: number; loop: boolean;
  /** bleibt in der Endpose */ hold: boolean; /** Beine stets vom Clip */ fullBody: boolean; /** Beine laufen auch im Wirkteil weiter (Sturmläufe) */ run: boolean;
  /** Überblendzeit beim Start */ blend: number;
  /** eigene Dauer gilt, auch wenn die Simulation eine andere nennt */ fix: boolean;
  /** laufende Überlagerung */ add?: (p: Pose, t: number, u: number) => void;
}

const CHANNELS: [keyof Omit<Key, 'u'>, number, number][] = [['hip', C.hip, 3], ['hipR', C.hipR, 3], ['spine', C.spine, 3], ['chest', C.chest, 3], ['head', C.head, 3], ['R', C.R, 3], ['dR', C.dR, 3], ['L', C.L, 3], ['dL', C.dL, 3], ['fR', C.fR, 5], ['fL', C.fL, 5], ['two', C.two, 1], ['root', C.root, 5], ['jaw', C.jaw, 1]];

export function poseOf(k: Omit<Key, 'u'>, base?: Pose): Pose {
  const p = newPose(); if (base) p.set(base);
  for (const [n, o, c] of CHANNELS) { const v = k[n]; if (v === undefined) continue; if (typeof v === 'number') p[o] = v; else for (let i = 0; i < c; i++) p[o + i] = v[i] ?? 0; }
  return p;
}

/** Monotone kubische Interpolation (kein Überschwingen in Haltephasen). */
function pchip(xs: number[], ys: number[], x: number): number {
  const n = xs.length; if (x <= xs[0]!) return ys[0]!; if (x >= xs[n - 1]!) return ys[n - 1]!; let i = 0; while (x > xs[i + 1]!) i++;
  const h = xs[i + 1]! - xs[i]!, d = (ys[i + 1]! - ys[i]!) / h;
  const tan = (j: number) => { if (j <= 0 || j >= n - 1) return 0; const a = (ys[j]! - ys[j - 1]!) / (xs[j]! - xs[j - 1]!), b = (ys[j + 1]! - ys[j]!) / (xs[j + 1]! - xs[j]!); if (a * b <= 0) return 0; const m = (a + b) / 2, l = 3 * Math.min(Math.abs(a), Math.abs(b)); return Math.sign(m) * Math.min(Math.abs(m), l); };
  const m0 = tan(i), m1 = tan(i + 1), t = (x - xs[i]!) / h, t2 = t * t, t3 = t2 * t; void d;
  return (2 * t3 - 3 * t2 + 1) * ys[i]! + (t3 - 2 * t2 + t) * h * m0 + (-2 * t3 + 3 * t2) * ys[i + 1]! + (t3 - t2) * h * m1;
}

export interface ClipOpt { phased?: boolean; dur?: number; loop?: boolean; hold?: boolean; fullBody?: boolean; run?: boolean; blend?: number; fix?: boolean; add?: Clip['add'] }
/** Bäckt Schlüsselbilder in ein gleichmäßiges Raster. Fehlende Kanäle bleiben in der Grundhaltung. */
export function bakeClip(stance: Pose, keys: Key[], o: ClipOpt = {}): Clip {
  const phased = o.phased ?? true, end = phased ? 3 : 1, frames = phased ? 72 : 36, data = new Float32Array((frames + 1) * C.N), hold = o.hold ?? false;
  for (let f = 0; f <= frames; f++) data.set(stance, f * C.N);
  for (const [n, off, c] of CHANNELS) {
    const ks = keys.filter((k) => k[n] !== undefined); if (!ks.length) continue;
    const xs = ks.map((k) => k.u), val = (k: Key, i: number) => { const v = k[n]!; return typeof v === 'number' ? v : (v[i] ?? 0); };
    const pre = xs[0]! > 0, post = !hold && !o.loop && xs[xs.length - 1]! < end, X = [...(pre ? [0] : []), ...xs, ...(post ? [end] : [])], cols: number[][] = [];
    for (let i = 0; i < c; i++) cols.push([...(pre ? [stance[off + i]!] : []), ...ks.map((k) => val(k, i)), ...(post ? [stance[off + i]!] : [])]);
    const isHand = n === 'R' || n === 'L', len = isHand ? X.map((_, j) => Math.hypot(cols[0]![j]!, cols[1]![j]!, cols[2]![j]!)) : null;
    for (let f = 0; f <= frames; f++) {
      const u = (f / frames) * end, b = f * C.N + off; for (let i = 0; i < c; i++) data[b + i] = pchip(X, cols[i]!, u);
      if (len) { const l = Math.hypot(data[b]!, data[b + 1]!, data[b + 2]!) || 1, k = pchip(X, len, u) / l; data[b]! *= k; data[b + 1]! *= k; data[b + 2]! *= k; } // Bogen statt Sehne
    }
  }
  return { phased, data, frames, end, dur: o.dur ?? 0.6, loop: o.loop ?? false, hold, fullBody: o.fullBody ?? false, run: o.run ?? false, blend: o.blend ?? 0.1, fix: o.fix ?? false, ...(o.add ? { add: o.add } : {}) };
}
export function sampleClip(c: Clip, u: number, out: Pose) {
  const f = Math.min(c.frames, Math.max(0, (u / c.end) * c.frames)), i = Math.min(c.frames - 1, Math.floor(f)), k = f - i, a = i * C.N, b = a + C.N, d = c.data;
  for (let j = 0; j < C.N; j++) out[j] = d[a + j]! + (d[b + j]! - d[a + j]!) * k;
}
export function mixPose(a: Pose, b: Pose, t: number, out: Pose, from = 0, to: number = C.N) { for (let i = from; i < to; i++) out[i] = a[i]! + (b[i]! - a[i]!) * t; }
