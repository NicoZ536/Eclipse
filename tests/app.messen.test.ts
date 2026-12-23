import { describe, expect, it } from 'vitest';
import { timer } from '../src/app/messen';
import { wanted } from '../src/app/messwunsch';
import { Laps, Trace } from '../src/render/trace';

const box = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; };
describe('Messblatt', () => {
  it('erscheint nur mit Parameter in der Adresse, bleibt bis zum Schließen des Tabs und lässt sich abschalten', () => {
    const b = box(); expect(wanted('', b)).toBe(false); expect(wanted('?koop=ABC', b)).toBe(false); expect(wanted('?messen', b)).toBe(true); expect(wanted('', b)).toBe(true); expect(wanted('?messen=aus', b)).toBe(false); expect(wanted('', b)).toBe(false);
    expect(wanted('?messen', null)).toBe(true); expect(wanted('?messen', { ...b, setItem() { throw new Error('gesperrt'); } })).toBe(true);
  });
  it('zählt verschachtelte Teile nur einmal und reicht Ergebnis und Fehler durch', () => {
    let now = 0; const got: Record<string, number> = {}, time = timer({ add: (k, v) => { got[k] = (got[k] ?? 0) + v; } }, () => now), o = { inner() { now += 3; return 7; }, outer() { now += 2; const v = this.inner(); now += 1; return v; }, bad() { now += 4; throw new Error('x'); } };
    time(o, 'inner', 'B'); time(o, 'outer', 'A'); time(o, 'bad', 'C'); expect(o.outer()).toBe(7); expect(got).toEqual({ A: 3, B: 3 }); expect(() => o.bad()).toThrow('x'); expect(o.outer()).toBe(7); expect(got).toEqual({ A: 6, B: 6, C: 4 });
  });
  it('mittelt die Teile je Bild und nennt sie nur bei langen Bildern', () => {
    const l = new Laps(); l.add('Zeichnen', 2); l.add('Ton', 0.2); l.close(3); expect(l.last).toBe(''); l.add('Zeichnen', 12); l.close(13); expect(l.last).toBe('Zeichnen 12'); expect(l.take().get('Zeichnen')).toBe(7); expect(l.take().size).toBe(0);
  });
});
describe('Langzeitverlauf', () => {
  const state = (fight: boolean) => ({ hz: 120, every: 1, scale: 1, px: 2.25, tier: 'medium', held: false, calls: 150, tris: 9e4, fight, place: 'Welt', stock: [90, 40, 69] as const });
  it('schreibt je Minute eine Zeile, Kampf und Ruhe getrennt, und jeden Hänger mit Grund', () => {
    const t = new Trace(); t.extra = () => [['Ton', '0.3'], ['DOM', '1200']]; const run = (sec: number, ms: number, fight: boolean) => { for (let s = 0; s < sec * 1000; s += ms) if (t.frame(ms, 4, 1000 / 120)) t.close(state(fight)); }; run(35, 1000 / 60, true); t.frame(80, 60, 8.3, 'Zeichnen 55'); run(30, 1000 / 120, false);
    const l = t.text([]).split('\n'), at = l.indexOf('Verlauf je Minute'), head = l[at + 1]!.split('\t'), row = l[at + 2]!.split('\t'), get = (k: string) => row[head.indexOf(k)]; expect(row).toHaveLength(head.length); expect(Number(get('Bilder/s Kampf'))).toBeCloseTo(60, -1); expect(Number(get('Bilder/s Ruhe'))).toBeGreaterThan(110); expect(get('Hänger')).toBe('1'); expect(get('längstes ms')).toBe('80'); expect(get('Netze')).toBe('90'); expect(get('DOM')).toBe('1200'); expect(t.text([])).toMatch(/\t80\t60\tZeichnen 55/);
  });
  it('hält 30 gleichmäßige Bilder nicht für Hänger und bleibt nach Stunden klein', () => { const t = new Trace(); for (let i = 0; i < 30 * 3600 * 5; i++) if (t.frame(1000 / 30, 5, 1000 / 30)) t.close(state(false)); const s = t.text([]); expect(s).not.toContain('Hänger (Bilder'); expect(s.split('\n').length).toBeLessThan(230); });
});
