/** Kleine Rechenhelfer für die Bewegung der Kater. */
export const TAU = Math.PI * 2;
export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const clamp01 = (x: number) => clamp(x, 0, 1);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const damp = (a: number, b: number, l: number, dt: number) => a + (b - a) * (1 - Math.exp(-l * dt));
/** weich von 0 nach 1, ohne Ruck an beiden Enden */
export const ease = (x: number) => { const t = clamp01(x); return t * t * t * (t * (6 * t - 15) + 10); };
export const wave = (t: number, f: number, p = 0) => Math.sin(t * f + p);
/** 0 → 1 → 0 über 0..1 */
export const hump = (u: number) => (u <= 0 || u >= 1 ? 0 : Math.sin(u * Math.PI));
/** fester Zufallswert 0..1 */
export const hash = (n: number) => { const x = Math.sin(n * 91.345 + 47.853) * 47453.5453; return x - Math.floor(x); };
/** kurzer Schlag alle `every` Sekunden, w lang */
export const blip = (t: number, every: number, at: number, w: number) => hump(((t + at) % every) / w);
/** 0 → 1 → 0 zwischen a und b, weiche Flanken der Breite w */
export const span = (t: number, a: number, b: number, w: number) => ease((t - a) / w) * (1 - ease((t - b + w) / w));

/** Gefederter Wert: folgt seinem Ziel mit Masse und schwingt je nach Dämpfung nach */
export class Spring {
  v = 0;
  constructor(public x = 0) {}
  /** `w` Steifigkeit in rad/s, `z` Dämpfung (1 = ohne Nachschwingen) */
  step(to: number, w: number, z: number, dt: number): number {
    const n = Math.max(1, Math.ceil(dt * w * 2.5)), h = dt / n;
    for (let i = 0; i < n; i++) { this.v += (w * w * (to - this.x) - 2 * z * w * this.v) * h; this.x += this.v * h; }
    return this.x;
  }
}
