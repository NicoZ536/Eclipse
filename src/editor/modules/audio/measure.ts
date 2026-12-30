/** Messung von Klängen: reine Rechnung auf Abtastwerten, dieselben Verfahren wie tools/audio/messen.py. */
export interface Samples { rate: number; /** je Kanal */ data: readonly Float32Array[] }
export interface Measured { /** s */ dur: number; /** LUFS: kurze Klänge in den lautesten 100 ms, lange über alles */ lufs: number; /** höchste Spitze, dBFS */ peak: number; /** Stille am Anfang, s */ lead: number }

interface Biquad { b: [number, number, number]; a: [number, number] }
/** K-Bewertung nach ITU-R BS.1770, für jede Abtastrate gerechnet */
export function kWeights(rate: number): [Biquad, Biquad] {
  const shelf = (): Biquad => { const f = 1681.974450955533, g = 3.999843853973347, q = 0.7071752369554196, k = Math.tan((Math.PI * f) / rate), vh = 10 ** (g / 20), vb = vh ** 0.4996667741545416, a0 = 1 + k / q + k * k; return { b: [(vh + (vb * k) / q + k * k) / a0, (2 * (k * k - vh)) / a0, (vh - (vb * k) / q + k * k) / a0], a: [(2 * (k * k - 1)) / a0, (1 - k / q + k * k) / a0] }; };
  const high = (): Biquad => { const f = 38.13547087602444, q = 0.5003270373238773, k = Math.tan((Math.PI * f) / rate), a0 = 1 + k / q + k * k; return { b: [1, -2, 1], a: [(2 * (k * k - 1)) / a0, (1 - k / q + k * k) / a0] }; }; return [shelf(), high()];
}
/** Bewertete Leistung je Abtastwert, über die Kanäle summiert */
function power(s: Samples): Float64Array {
  const n = s.data[0]?.length ?? 0, out = new Float64Array(n), [p, q] = kWeights(s.rate);
  for (const d of s.data) { let x1 = 0, x2 = 0, y1 = 0, y2 = 0, z1 = 0, z2 = 0; for (let i = 0; i < n; i++) { const x = d[i]!, y = p.b[0] * x + p.b[1] * x1 + p.b[2] * x2 - p.a[0] * y1 - p.a[1] * y2, z = q.b[0] * y + q.b[1] * y1 + q.b[2] * y2 - q.a[0] * z1 - q.a[1] * z2; x2 = x1; x1 = x; y2 = y1; y1 = y; z2 = z1; z1 = z; out[i]! += z * z; } } return out;
}
const LEAST = 1e-12, lufs = (p: number) => -0.691 + 10 * Math.log10(Math.max(p, LEAST));
/** Ab dieser Länge zählt der ganze Klang, davor die lautesten 100 ms */ export const LONG = 8;
export function loudness(s: Samples, long = (s.data[0]?.length ?? 0) / s.rate > LONG): number {
  const p = power(s), n = p.length; if (!n) return -120; const sum = new Float64Array(n + 1); for (let i = 0; i < n; i++) sum[i + 1] = sum[i]! + p[i]!;
  if (!long) { const w = Math.round(0.1 * s.rate); if (n <= w) return lufs(sum[n]! / w); let top = 0; for (let i = w; i <= n; i++) top = Math.max(top, sum[i]! - sum[i - w]!); return lufs(top / w); }
  const w = Math.round(0.4 * s.rate), hop = w >> 2, blocks: number[] = []; for (let i = 0; i + w <= n; i += hop) { const b = (sum[i + w]! - sum[i]!) / w; if (b > 1e-7) blocks.push(b); } if (!blocks.length) return -120;
  const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length, gate = mean(blocks) * 0.1; return lufs(mean(blocks.filter((b) => b > gate)));
}
export const toDb = (x: number) => 20 * Math.log10(Math.max(x, 1e-6));
export function measure(s: Samples): Measured {
  const n = s.data[0]?.length ?? 0; let top = 0, lead = -1; for (const d of s.data) for (let i = 0; i < n; i++) { const a = Math.abs(d[i]!); if (a > top) top = a; if (a > 0.004 && (lead < 0 || i < lead)) lead = i; } return { dur: n / s.rate, lufs: loudness(s), peak: toDb(top), lead: Math.max(0, lead) / s.rate };
}
/** Hüllkurve für die Wellenform: je Spalte kleinster und größter Wert */
export function shapeOf(s: Samples, columns: number): Float32Array {
  const n = s.data[0]?.length ?? 0, out = new Float32Array(columns * 2); for (let c = 0; c < columns; c++) { const a = Math.floor((c * n) / columns), b = Math.max(a + 1, Math.floor(((c + 1) * n) / columns)), step = Math.max(1, Math.floor((b - a) / 400)); let lo = 0, hi = 0; for (const d of s.data) for (let i = a; i < b && i < n; i += step) { const v = d[i]!; if (v < lo) lo = v; if (v > hi) hi = v; } out[c * 2] = lo; out[c * 2 + 1] = hi; } return out;
}
const SLOTS = 40, BANDS = 3;
/** Fingerabdruck: Verlauf der Lautstärke in drei Tonlagen, unabhängig von Pegel und Vorlauf */
export function fingerprint(s: Samples): Float32Array {
  const d = s.data[0] ?? new Float32Array(), n = d.length, out = new Float32Array(SLOTS * BANDS); let top = 0; for (let i = 0; i < n; i++) top = Math.max(top, Math.abs(d[i]!)); let from = 0, to = n - 1; while (from < n && Math.abs(d[from]!) < top * 0.02) from++; while (to > from && Math.abs(d[to]!) < top * 0.02) to--; const len = Math.max(1, to - from), ka = 1 - Math.exp((-2 * Math.PI * 400) / s.rate), kb = 1 - Math.exp((-2 * Math.PI * 3000) / s.rate); let a = 0, b = 0;
  for (let i = from; i <= to; i++) { const x = d[i]!; a += (x - a) * ka; b += (x - b) * kb; const k = Math.min(SLOTS - 1, Math.floor(((i - from) * SLOTS) / len)); out[k]! += a * a; out[SLOTS + k]! += (b - a) ** 2; out[2 * SLOTS + k]! += (x - b) ** 2; }
  for (let i = 0; i < out.length; i++) out[i] = Math.sqrt(out[i]!); const all = Math.hypot(...out) || 1; for (let i = 0; i < out.length; i++) out[i]! /= all; return out;
}
/** 0..1; ab etwa 0,995 hört man denselben Klang */
export const likeness = (a: Float32Array, b: Float32Array): number => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]! * b[i]!; return s; };
