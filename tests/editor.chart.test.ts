import { describe, expect, it } from 'vitest';
import { ChartLink, Ring, bins, columns, indexAt, nearest, num, ticks, type Source } from '../src/editor/ui/chart';

const src = (xs: number[], ...ys: number[][]): Source => ({ first: 0, end: xs.length, x: (i) => xs[i]!, y: (s, i) => ys[s]![i]! });
describe('Diagramme', () => {
  it('schreibt Zahlen deutsch', () => { expect(num(1234567)).toBe('1.234.567'); expect(num(3.14159)).toBe('3,14'); expect(num(-0.001, 1)).toBe('0,0'); expect(num(-12.34)).toBe('−12,3'); expect(num(NaN)).toBe('–'); expect(num(0)).toBe('0'); });
  it('überschreibt im Ringpuffer das Älteste und behält die Nummern', () => { const r = new Ring(4); for (let i = 0; i < 10; i++) r.push(i * i); expect([r.first, r.end, r.length]).toEqual([6, 10, 4]); expect(r.at(9)).toBe(81); expect(r.at(5)).toBeNaN(); r.set(7, 1); expect(r.at(7)).toBe(1); r.set(2, 5); expect(r.at(6)).toBe(36); r.clear(); expect(r.length).toBe(0); });
  it('setzt runde Teilstriche', () => { expect(ticks(0, 10, 5)).toEqual([0, 2, 4, 6, 8, 10]); expect(ticks(0, 0.07, 3)).toEqual([0, 0.025, 0.05]); expect(ticks(3, 3, 4)).toEqual([3]); expect(ticks(12.3, 14.1, 4).every((v) => v >= 12.3 && v <= 14.1)).toBe(true); });
  it('findet Stellen in unregelmäßigen Zeiten', () => { const s = src([0, 1, 2, 5, 9], [0, 0, 0, 0, 0]); expect(indexAt(s, 2)).toBe(2); expect(indexAt(s, 2.1)).toBe(3); expect(indexAt(s, 99)).toBe(5); expect(nearest(s, 3)).toBe(2); expect(nearest(s, 4)).toBe(3); expect(nearest(s, -5)).toBe(0); expect(nearest(s, 50)).toBe(4); expect(nearest(src([]), 1)).toBe(-1); });
  it('verliert beim Verdichten keine Spitze', () => { const n = 10_000, y = new Array(n).fill(1); y[7777] = 99; const c = columns(src(y.map((_, i) => i), y), 0, 0, n - 1, 100); expect(Math.max(...c.hi)).toBe(99); expect(Math.min(...c.lo)).toBe(1); const gap = columns(src([0, 9], [1, NaN]), 0, 0, 10, 10); expect([...gap.hi].filter((v) => !Number.isNaN(v))).toEqual([1]); });
  it('zählt Klassen samt Ausreißern', () => { expect(bins([0, 1, 1.5, 2, 99, NaN], 0, 4, 4)).toEqual([1, 2, 1, 1]); });
  it('teilt Ausschnitt und Auswahl', () => { const l = new ChartLink(), heard: string[] = []; const off = l.on((w) => heard.push(w)); l.look({ from: 1, to: 2 }); l.point(1.5); l.point(1.5); l.select({ from: 1, to: 1.2 }); l.reset(); off(); l.point(3); expect(heard).toEqual(['view', 'cursor', 'range', 'view', 'range']); expect(l.view).toBeNull(); });
});
