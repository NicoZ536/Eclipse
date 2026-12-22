/** Schnelles Wertrauschen für Modell- und Geländeformung (CPU). Deterministisch, ohne Zustand. */
const h3 = (x: number, y: number, z: number, s: number) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647) ^ Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296;
};
const q = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
/** 0..1 */
export function noise3(x: number, y: number, z: number, seed = 0): number {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), u = q(x - xi), v = q(y - yi), w = q(z - zi);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  return l(
    l(l(h3(xi, yi, zi, seed), h3(xi + 1, yi, zi, seed), u), l(h3(xi, yi + 1, zi, seed), h3(xi + 1, yi + 1, zi, seed), u), v),
    l(l(h3(xi, yi, zi + 1, seed), h3(xi + 1, yi, zi + 1, seed), u), l(h3(xi, yi + 1, zi + 1, seed), h3(xi + 1, yi + 1, zi + 1, seed), u), v), w);
}
export const noise2 = (x: number, y: number, seed = 0) => noise3(x, y, 0.5, seed);
/** -1..1, mehrere Oktaven */
export function fbm3(x: number, y: number, z: number, oct = 3, seed = 0): number {
  let a = 0.5, s = 0, n = 0; for (let i = 0; i < oct; i++) { s += a * (noise3(x, y, z, seed + i) * 2 - 1); n += a; a *= 0.5; x *= 2.03; y *= 2.03; z *= 2.03; } return s / n;
}
export const fbm2 = (x: number, y: number, oct = 3, seed = 0) => fbm3(x, y, 0.5, oct, seed);
/** 0..1, scharfe Grate */
export function ridge3(x: number, y: number, z: number, oct = 3, seed = 0): number {
  let a = 0.5, s = 0, n = 0; for (let i = 0; i < oct; i++) { s += a * (1 - Math.abs(noise3(x, y, z, seed + i) * 2 - 1)); n += a; a *= 0.5; x *= 2.1; y *= 2.1; z *= 2.1; } return s / n;
}
/** Zellzufall 0..1 */
export const rand2 = (x: number, y: number, seed = 0) => h3(Math.floor(x), Math.floor(y), 7, seed);
