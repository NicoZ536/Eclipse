/** Monotone kubische Kurven: weich an den Schlüsseln, ohne darüber hinauszuschießen. */
export function slopes(x: number[], y: number[]): number[] {
  const n = x.length, d = Array.from({ length: Math.max(0, n - 1) }, (_, i) => (y[i + 1]! - y[i]!) / Math.max(1e-6, x[i + 1]! - x[i]!));
  return y.map((_, i) => { if (i === 0 || i === n - 1) return 0; const a = d[i - 1]!, b = d[i]!; if (a * b <= 0) return 0; const m = (a + b) / 2, l = 3 * Math.min(Math.abs(a), Math.abs(b)); return Math.sign(m) * Math.min(Math.abs(m), l); });
}
export function curve(x: number[], y: number[], m: number[], t: number): number {
  const n = x.length; if (t <= x[0]!) return y[0]!; if (t >= x[n - 1]!) return y[n - 1]!; let i = 0; while (t > x[i + 1]!) i++;
  const h = x[i + 1]! - x[i]!, s = (t - x[i]!) / h, s2 = s * s, s3 = s2 * s; return (2 * s3 - 3 * s2 + 1) * y[i]! + (s3 - 2 * s2 + s) * h * m[i]! + (-2 * s3 + 3 * s2) * y[i + 1]! + (s3 - s2) * h * m[i + 1]!;
}
/** Kurve aus Paaren [Zeit, Wert] */
export function line(...pts: [number, number][]): (t: number) => number { const x = pts.map((p) => p[0]), y = pts.map((p) => p[1]), m = slopes(x, y); return (t) => curve(x, y, m, t); }
export const ease = (a: number, b: number, t: number) => { const s = Math.min(1, Math.max(0, (t - a) / (b - a))); return s * s * (3 - 2 * s); };
