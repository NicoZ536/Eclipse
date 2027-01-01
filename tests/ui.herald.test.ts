/** Ansagen im Spiel: eine zur Zeit, lange genug zu lesen, nichts Wichtiges geht verloren. Überdeckungen im echten Bild sucht e2e/anzeige.mjs. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Herald, quickSec, readSec, WAIT, type Notice, type Rank } from '../src/ui/hud/herald';
import { slotFor, under, type Rect } from '../src/ui/hud/space';

const say = (key: string, rank: Rank, o: Partial<Notice> = {}): Notice => ({ key, rank, hold: 5, least: 3, wait: WAIT[rank], ...o });
/** Lässt die Uhr laufen und schreibt mit, was wie lange stand */
function play(h: Herald<Notice>, sec: number, at: Record<number, () => void> = {}) {
  const log: [string, number][] = []; for (let i = 0; i < sec * 10; i++) { at[i / 10]?.(); h.step(0.1); const k = h.current?.key; if (!k) continue; if (log.at(-1)?.[0] !== k) log.push([k, 0]); log.at(-1)![1] += 0.1; } return log;
}
describe('Reihenfolge der Ansagen', () => {
  it('zeigt eine nach der anderen; wartet schon die nächste, reicht die zügige Lesezeit', () => { const h = new Herald(); h.push(say('a', 2)); h.push(say('b', 2)); const l = play(h, 20); expect(l.map((x) => x[0])).toEqual(['a', 'b']); expect(l[0]![1]).toBeCloseTo(3, 0); expect(l[1]![1]).toBeCloseTo(5, 0); });
  it('nimmt dieselbe Meldung nicht doppelt', () => { const h = new Herald(); h.push(say('a', 1)); h.step(0.1); h.push(say('a', 1)); h.push(say('b', 1)); h.push(say('b', 1)); expect(play(h, 20).map((x) => x[0])).toEqual(['a', 'b']); });
  it('Boss und Aufstieg unterbrechen eine Warnung, danach steht sie noch einmal ganz da', () => { const h = new Herald(); h.push(say('Warnung', 2)); const l = play(h, 30, { 1: () => h.push(say('Boss', 4, { hold: 2, least: 2 })) }); expect(l.map((x) => x[0])).toEqual(['Warnung', 'Boss', 'Warnung']); expect(l[2]![1]).toBeCloseTo(5, 0); });
  it('eine Warnung unterbricht gut zu Wissendes, aber keine andere Warnung', () => { const h = new Herald(); h.push(say('Info', 1)); expect(play(h, 30, { 1: () => { h.push(say('w1', 2)); h.push(say('w2', 2)); } }).map((x) => x[0])).toEqual(['Info', 'w1', 'w2', 'Info']); });
  it('Raumnamen veralten, Wichtiges wartet beliebig lange', () => { const h = new Herald(); h.push(say('lang', 2, { hold: 60, least: 60 })); h.step(0.1); h.push(say('Raum', 0)); h.push(say('Ziel', 2)); expect(play(h, 90).map((x) => x[0])).toEqual(['lang', 'Ziel']); });
  it('beim Verlassen der Welt gehen nur deren Ansagen', () => { const h = new Herald<Notice & { world?: boolean }>(); h.push({ ...say('Welt', 2), world: true }); h.push(say('Gespeichert', 1)); h.step(0.1); expect(h.clear((n) => !!n.world).map((n) => n.key)).toEqual(['Welt']); h.step(0.1); expect(h.current?.key).toBe('Gespeichert'); });
  it('ist ein Schritt geschafft, kehrt dessen Anleitung nicht zurück; Neues und Warnungen bleiben', () => {
    const info = (n: Notice) => n.rank === 1, done = (h: Herald<Notice>) => { h.outdate(info); h.push(say('geschafft', 2)); };
    const a = new Herald(); a.push(say('Zerschlagt die Öfen', 1)); expect(play(a, 30, { 1.5: () => done(a) }).map((x) => x[0])).toEqual(['Zerschlagt die Öfen', 'geschafft']);
    const b = new Herald(); b.push(say('Warnung', 2)); b.push(say('Nummer 1 von 2', 1)); expect(play(b, 30, { 1.5: () => { b.push(say('nächster Schritt', 1)); done(b); } }).map((x) => x[0])).toEqual(['Warnung', 'geschafft', 'nächster Schritt']);
  });
  it('zwei Titel stehen beim Wechsel nicht übereinander', () => { const css = readFileSync('src/ui/styles/hud.css', 'utf8'), sec = (re: RegExp) => +re.exec(css)![1]!; expect(sec(/\.zone\.after\{animation-delay:([.\d]+)s;animation-fill-mode:backwards/)).toBeGreaterThanOrEqual(sec(/\.zone\.out\{opacity:0;transition-duration:([.\d]+)s/)); });
});
describe('Dauer', () => {
  const long = 'Dein Gepäck ist übervoll. Gewöhnliche und ungewöhnliche Funde werden nach der Expedition zerlegt.';
  it('richtet sich nach der Länge, im Kampf steht alles länger', () => { expect(readSec('Kurz')).toBe(2.6); expect(readSec(long)).toBeGreaterThan(8); expect(readSec(long, true)).toBeGreaterThan(readSec(long)); expect(readSec(long)).toBeGreaterThan(quickSec(long)); });
  it('auch die zügige Zeit reicht zum Lesen: höchstens 17 Zeichen je Sekunde', () => { for (let n = 20; n <= 140; n += 10) expect(n / quickSec('x'.repeat(n))).toBeLessThanOrEqual(17); });
});
describe('Platz der Ansagen', () => {
  const safe = { l: 59, r: 59, t: 0, b: 21 }, box = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });
  it('steht zwischen Gruppe und Tasten, ohne sie zu berühren', () => { const s = slotFor({ w: 852, h: 393, safe, discs: [{ x: 560, y: 70, r: 24 }], rects: [box(60, 50, 200, 140), box(540, 0, 790, 90), box(210, 0, 530, 40)] }, 46, 84); expect(s.x - s.w / 2).toBeGreaterThanOrEqual(200); expect(s.x + s.w / 2).toBeLessThanOrEqual(536); expect(s.y).toBe(46); });
  it('weicht Funden nicht auf die Laufzeitanzeige aus', () => {
    const fixed = [box(59, 0, 235, 140), box(540, 0, 790, 80)], find = { ...box(240, 70, 386, 170), find: true }, s = slotFor({ w: 852, h: 283, safe, discs: [], rects: [...fixed, find] }, 48, 84);
    expect(s).toEqual(slotFor({ w: 852, h: 283, safe, discs: [], rects: fixed }, 48, 84)); expect(s.x + s.w / 2).toBeLessThan(540); expect(s.x - s.w / 2).toBeGreaterThan(235);
  });
  it('schiebt Funde unter eine lange Ansage und lässt sie sonst stehen', () => {
    const finds = box(240, 78, 386, 170), say = { ...box(245, 48, 535, 104), text: true };
    expect(under([say], finds)).toBe(28); expect(under([{ ...say, y1: 75 }], finds)).toBe(0); expect(under([{ ...say, x0: 400 }], finds)).toBe(0); expect(under([box(245, 48, 535, 104)], finds)).toBe(0);
  });
  it('rückt unter die Nachbarn, wenn es dort zu schmal ist', () => { const s = slotFor({ w: 820, h: 1180, safe: { l: 0, r: 0, t: 0, b: 0 }, discs: [], rects: [box(10, 10, 300, 230), box(560, 10, 810, 340)] }, 140, 100, 400); expect(s.y).toBeGreaterThanOrEqual(230); expect(s.w).toBeGreaterThanOrEqual(400); });
});
describe('Feste Plätze', () => {
  const hud = readFileSync('src/ui/styles/hud.css', 'utf8'), soc = readFileSync('src/ui/social/social.css', 'utf8'), talk = readFileSync('src/ui/styles/talk.css', 'utf8');
  it('Ansagen und Fenstermeldungen hängen am gemessenen Platz', () => { expect(hud).toMatch(/\.titles\{[^}]*top:var\(--say-y/); expect(hud).toMatch(/\.in-game \.toasts\{[^}]*top:var\(--say-y/); });
  it('eine Meldung aus einem Fenster steht auch im Spiel auf gleichmäßig dunklem Grund', () => { expect(hud).toMatch(/\.in-game \.toast\{background:#0b0a10e6\}/); expect(hud).toMatch(/\.titles \.zone\.toast\{[^}]*background:#0b0a10e6/); });
  it('der Chat-Knopf liegt quer nicht mehr in der Spalte der Funde, Nachrichten stehen zwischen den Daumen', () => { expect(soc).toMatch(/\.phone\.land \.soc-key\{left:auto;right:/); expect(soc).toMatch(/\.phone\.touch\.land \.soc-lines\{left:calc\(var\(--sl\) \+ var\(--stick-w/); });
});
