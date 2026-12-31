import { describe, expect, it } from 'vitest';
import { findSpot, isFree, type Box, type Scene } from '../src/ui/core/spot';
import { crown, cutAbove, cutBelow } from '../src/ui/core/edges';

const b = (x0: number, y0: number, x1: number, y1: number): Box => ({ x0, y0, x1, y1 });
const at = (s: { x: number; y: number }, w: number, h: number) => b(s.x, s.y, s.x + w, s.y + h);
/** Safari quer mit Adressleiste: 852 × 283, sicherer Bereich 59/59/0/21; darunter die freien Streifen neben dem Strich der Home-Geste */
const AREAS = [b(59, 4, 793, 262), b(59, 260, 291, 282), b(561, 260, 793, 282)];
const WIDE = { w: 300, h: 26 }, TWO = { w: 190, h: 44 }, SLIM = { w: 210, h: 19 };

describe('Meldungen über offenen Fenstern', () => {
  it('stehen im Kopf zwischen Titel und Vorräten, nicht darauf', () => {
    const scene: Scene = { areas: AREAS, hard: [b(75, 20, 290, 40), b(640, 20, 780, 40), b(59, 60, 793, 262)], soft: [] }, s = findSpot([WIDE, TWO], scene)!;
    expect(s).toMatchObject({ shape: 0, over: 0 }); expect(isFree(at(s, WIDE.w, WIDE.h), scene)).toBe(true); expect(s.y).toBeLessThan(20);
  });
  it('werden schmaler, wenn der Titel lang ist', () => {
    const scene: Scene = { areas: AREAS, hard: [b(75, 5, 400, 50), b(640, 5, 780, 50), b(59, 60, 793, 262)], soft: [] }, s = findSpot([WIDE, TWO], scene)!;
    expect(s).toMatchObject({ shape: 1, over: 0 }); expect(s.x).toBeGreaterThan(400); expect(s.x + TWO.w).toBeLessThan(640);
  });
  it('weichen bei vollem Fenster unter den Inhalt aus, neben den Strich der Home-Geste', () => {
    const scene: Scene = { areas: AREAS, hard: [b(59, 0, 793, 259)], soft: [] }, s = findSpot([WIDE, TWO, SLIM], scene)!;
    expect(s).toMatchObject({ shape: 2, over: 0 }); expect(s.y).toBeGreaterThanOrEqual(260); expect(s.x + SLIM.w <= 291 || s.x >= 561).toBe(true);
  });
  it('legen sich eher auf ein Bild als auf Schrift, und melden, wenn sie doch etwas verdecken', () => {
    const picture = b(100, 60, 330, 200), full = [b(59, 0, 793, 59), b(59, 60, 95, 262), b(335, 60, 793, 262), b(95, 205, 335, 262)], s = findSpot([TWO], { areas: [AREAS[0]!], hard: full, soft: [picture] })!;
    expect(s.over).toBe(0); expect(s.y).toBeGreaterThan(59); expect(findSpot([TWO], { areas: [AREAS[0]!], hard: [b(0, 0, 852, 283)], soft: [] })!.over).toBeGreaterThan(0);
  });
  it('kommen auch auf großen Bildschirmen schnell unter', () => {
    const hard = Array.from({ length: 400 }, (_, i) => b(200 + (i % 20) * 52, 60 + Math.floor(i / 20) * 40, 240 + (i % 20) * 52, 90 + Math.floor(i / 20) * 40)), t = performance.now(); findSpot([WIDE, TWO, SLIM], { areas: [b(6, 4, 1434, 896)], hard, soft: [] }); expect(performance.now() - t).toBeLessThan(150);
  });
});

describe('Rollkante', () => {
  it('lässt von einem Zeichen keine Spitze stehen', () => {
    const sign = { top: 100, bottom: 110 };
    for (let y = 101; y < 105; y++) expect(cutAbove(y, 48, () => [crown(sign, 'top')])!).toBeLessThanOrEqual(100.5);
    expect(cutAbove(107, 48, () => [crown(sign, 'top')])).toBe(107); // mehr als die Hälfte zu sehen
    expect(cutBelow(107, 48, () => [crown(sign, 'bottom')])!).toBeGreaterThanOrEqual(109);
  });
});
