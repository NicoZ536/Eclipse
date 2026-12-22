/** Deterministischer Zufall (mulberry32). Simulation und Kartengenerator dürfen Math.random nicht verwenden. */
export class Rng {
  private s: number;
  constructor(seed: number) { this.s = seed >>> 0 || 1; }
  next(): number {
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a: number, b: number) { return a + (b - a) * this.next(); }
  /** ganzzahlig, beide Grenzen inklusive */
  int(a: number, b: number) { return Math.floor(this.range(a, b + 1)); }
  chance(p: number) { return this.next() < p; }
  pick<T>(list: readonly T[]): T { return list[Math.floor(this.next() * list.length)]!; }
  weighted<T>(list: readonly { w: number; v: T }[]): T {
    let sum = 0; for (const e of list) sum += e.w;
    let r = this.next() * sum;
    for (const e of list) { r -= e.w; if (r <= 0) return e.v; }
    return list[list.length - 1]!.v;
  }
  shuffle<T>(list: T[]): T[] { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(this.next() * (i + 1)); [list[i], list[j]] = [list[j]!, list[i]!]; } return list; }
  /** unabhängiger Teilstrom */
  fork(salt: number) { return new Rng(hash2(this.s, salt)); }
}
export function hash2(a: number, b: number): number {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35);
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ (h >>> 15)) >>> 0;
}
export function hashString(s: string): number { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
