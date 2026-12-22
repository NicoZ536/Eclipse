import { describe, expect, it } from 'vitest';
import { hiddenSides } from '../src/ui/core/edges';
import { canScroll, pickInDirection } from '../src/ui/core/focusnav';
import { Calm } from '../src/ui/core/guard';
import { nbsp as tie } from '../src/ui/core/format';

const N = '\u00a0', tap = (x: number, y: number) => ({ x, y, key: false }), key = { x: 0, y: 0, key: true };

describe('Geschützte Leerzeichen', () => {
  it('bindet Zahl und Einheit', () => { expect(tie('130 % Eisschaden, 4 s lang, 4,5 m weit')).toBe(`130${N}% Eisschaden, 4${N}s lang, 4,5${N}m weit`); });
  it('bindet Zahl und Hauptwort, Level und Zahl', () => { expect(tie('3 Schläge ab Level 5')).toBe(`3${N}Schläge ab Level${N}5`); expect(tie('je 2 Stufe 3')).toBe(`je 2${N}Stufe${N}3`); });
  it('lässt eine Zahl am Satzende nicht allein', () => { expect(tie('Würfe übrig: 3.')).toBe(`Würfe übrig:${N}3.`); expect(tie('Boden: 130 % mehr')).toBe(`Boden: 130${N}% mehr`); });
  it('fasst übrigen Text nicht an und ist wiederholbar', () => { for (const t of ['alle 3 nahen Gegner', 'nach 5 sehr langen Tagen', 'um 12. Danach', '']) expect(tie(t)).toBe(t); const once = tie('Level 5: 30 % in 2 s'); expect(tie(once)).toBe(once); });
});

describe('Ruhe nach einer Aktion', () => {
  it('hält nur dieselbe Stelle zurück', () => { const c = new Calm(); c.start(1000, tap(700, 340)); c.seen(1030); expect(c.blocks(1250, tap(706, 332))).toBe(true); expect(c.blocks(1250, tap(780, 20))).toBe(false); expect(c.blocks(1390, tap(706, 332))).toBe(false); });
  it('wartet auf das Bild, aber nicht ewig', () => { const c = new Calm(); c.start(0, tap(10, 10)); expect(c.blocks(700, tap(10, 10))).toBe(true); expect(c.blocks(950, tap(10, 10))).toBe(false); c.seen(600); expect(c.blocks(800, tap(10, 10))).toBe(true); expect(c.blocks(830, tap(10, 10))).toBe(false); });
  it('trennt Tasten von Fingern und ruht ohne Auslöser nicht', () => { const c = new Calm(); c.start(0, key); expect(c.blocks(100, key)).toBe(true); expect(c.blocks(100, tap(0, 0))).toBe(false); c.start(0, null); expect(c.blocks(100, key)).toBe(false); });
});

describe('Rollkanten', () => {
  const box = (o: object) => ({ scrollTop: 0, scrollLeft: 0, scrollHeight: 100, scrollWidth: 100, clientHeight: 100, clientWidth: 100, ...o });
  it('meldet verdeckte Seiten', () => { expect(hiddenSides(box({}))).toBe(0); expect(hiddenSides(box({ scrollHeight: 300 }))).toBe(2); expect(hiddenSides(box({ scrollHeight: 300, scrollTop: 80 }))).toBe(3); expect(hiddenSides(box({ scrollHeight: 300, scrollTop: 200 }))).toBe(1); expect(hiddenSides(box({ scrollWidth: 180, scrollLeft: 40 }))).toBe(12); });
  it('übersieht Rundungsreste', () => { expect(hiddenSides(box({ scrollHeight: 103, scrollWidth: 104 }))).toBe(0); });
  it('zählt den leeren Innenrand unten nicht als verdeckt', () => { const b = box({ scrollHeight: 300, scrollTop: 188 }); expect(hiddenSides(b)).toBe(3); expect(hiddenSides(b, 11)).toBe(1); expect(hiddenSides(box({ scrollHeight: 300 }), 11)).toBe(2); });
  it('kennt das Ende', () => { const s = { scrollTop: 0, scrollHeight: 300, clientHeight: 100 }; expect(canScroll(s, 1)).toBe(true); expect(canScroll(s, -1)).toBe(false); expect(canScroll({ ...s, scrollTop: 200 }, 1)).toBe(false); });
});

describe('Fokus in einer Richtung', () => {
  const r = (x: number, y: number) => ({ x, y, width: 40, height: 20 }) as DOMRect;
  it('nimmt das nächste in der Spur', () => { const list = [r(0, 40), r(200, 30), r(0, 90)].map((q, i) => ({ r: q, i })); expect(pickInDirection(r(0, 0), list, 0, 1)).toBe(0); expect(pickInDirection(r(0, 0), list, 0, -1)).toBe(-1); expect(pickInDirection(r(0, 30), list, 1, 0)).toBe(1); });
});
