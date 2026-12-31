import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { graphicsTrial, timer } from '../src/app/messen';
import { compareWays, type Watch } from '../src/app/wege';
import { TRIAL, without } from '../src/render/trial';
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
describe('Grafikprobe', () => {
  it('lässt jeden Teil zweimal weg, stellt danach das volle Bild wieder her und nennt die Ersparnis', async () => {
    const cost: Record<string, number> = { voll: 8, punkte: 5, schatten: 7, leuchthof: 7.5, figuren: 6, leer: 2 }, order: (string | null)[] = []; let feed: ((ms: number) => void) | undefined, part = '';
    const text = await graphicsTrial({ trial(p, done) { order.push(p); part = p ?? ''; feed = done; } }, () => {}, async () => { feed?.(cost[part]!); }); expect(order).toEqual([...TRIAL, ...TRIAL].map(([p]) => p as string | null).concat(null)); const rows = text.split('\n').slice(1).map((l) => l.split('\t'));
    expect(rows.map((r) => r[1])).toEqual(['8.0', '5.0', '7.0', '7.5', '6.0', '2.0']); expect(rows[1]![2]).toBe('spart 3.0'); expect(rows[0]![3]).toBe('2 Messungen'); // was beim Umstellen gemessen wurde, zählt nicht
  });
  it('stellt nach jedem Bild alles wieder her, auch nach einem Fehler', () => {
    const scene = new THREE.Scene(), a = new THREE.Group(), off = new THREE.Group(), sun = new THREE.DirectionalLight(); off.visible = false; scene.add(a, off, sun); const gl = { shadowMap: { autoUpdate: true, needsUpdate: false } } as unknown as THREE.WebGLRenderer; let seen = [true, true, true];
    without('leer', gl, scene, [], () => { seen = [a.visible, off.visible, sun.visible]; }); expect(seen).toEqual([false, false, true]); expect([a.visible, off.visible]).toEqual([true, false]);
    without('figuren', gl, scene, [a], () => { expect(a.visible).toBe(false); }); expect(a.visible).toBe(true); expect(() => without('schatten', gl, scene, [], () => { expect(gl.shadowMap.autoUpdate).toBe(false); throw new Error('x'); })).toThrow('x'); expect(gl.shadowMap.autoUpdate).toBe(true);
  });
});
describe('Zwei Wege zur Grafik', () => {
  /** Gerät, das mit jedem Abschnitt langsamer wird; B kostet halb so viel Zeichnen */
  const device = (fails = -1) => {
    const took: boolean[] = [], parts: (string | null)[] = []; let lean = false, feed: ((ms: number) => void) | undefined, seen: Watch | null = null; const render = { trial(p: string | null, done?: (ms: number) => void) { parts.push(p); feed = done; } };
    const ways = { failed: new Set<string>(), leanOn: () => lean, take: async (on: boolean) => { if (took.length === fails) return false; took.push(on); lean = on; return true; } };
    return { took, parts, ways, get lean() { return lean; }, set lean(v) { lean = v; }, run: () => compareWays(render, ways, (w) => { seen = w; }, () => {}, async (s) => { feed?.(seen ? 10 + took.length : 99); if (seen) { seen.draw.push(lean ? 1 : 2); seen.frames += s * 60; seen.longest = 17; } }) };
  };
  it('misst hin und zurück, damit Erwärmung keinen bevorzugt, und stellt beide nebeneinander', async () => {
    const d = device(), text = await d.run(), row = (k: string) => text.split('\n').find((l) => l.startsWith(k))!.split('\t'); expect(d.took).toEqual([false, true, true, false]); expect(d.parts.at(-1)).toBeNull(); expect(d.lean).toBe(false); expect(text).not.toContain('99'); // was beim Umstellen gemessen wurde, zählt nicht
    expect(row('A')).toEqual(['A', '14.00', '2.00', '60.0', '17', '2']); expect(row('B\t')).toEqual(['B', '13.00', '1.00', '60.0', '17', '2']); expect(row('B gegen A')).toEqual(['B gegen A', '-1.00', '-1.00', '0.00']); expect(text).toContain('ursprünglichem Text: keine');
  });
  it('kehrt zu dem Weg zurück, mit dem es begann, und nennt zurückgefallene Programme', async () => { const d = device(); d.lean = true; d.ways.failed.add('Nebel'); expect(await d.run()).toContain('ursprünglichem Text: Nebel'); expect(d.took.at(-1)).toBe(true); expect(d.took).toHaveLength(5); });
  it('sagt es, wenn das Gerät das Bild nicht zurückgibt, und stellt die Probe ab', async () => { const d = device(1); expect(await d.run()).toContain('abgebrochen'); expect(d.parts.at(-1)).toBeNull(); });
});
describe('Langzeitverlauf', () => {
  const state = (fight: boolean) => ({ hz: 120, every: 1, scale: 1, px: 2.25, tier: 'medium', held: false, calls: 150, tris: 9e4, fight, place: 'Welt', stock: [90, 40, 69] as const });
  it('schreibt je Minute eine Zeile, Kampf und Ruhe getrennt, und jeden Hänger mit Grund', () => {
    const t = new Trace(); t.extra = () => [['Ton', '0.3'], ['DOM', '1200']]; const run = (sec: number, ms: number, fight: boolean) => { for (let s = 0; s < sec * 1000; s += ms) if (t.frame(ms, 4, 1000 / 120)) t.close(state(fight)); }; run(35, 1000 / 60, true); t.frame(80, 60, 8.3, 'Zeichnen 55'); run(30, 1000 / 120, false);
    const l = t.text([]).split('\n'), at = l.indexOf('Verlauf je Minute'), head = l[at + 1]!.split('\t'), row = l[at + 2]!.split('\t'), get = (k: string) => row[head.indexOf(k)]; expect(row).toHaveLength(head.length); expect(Number(get('Bilder/s Kampf'))).toBeCloseTo(60, -1); expect(Number(get('Bilder/s Ruhe'))).toBeGreaterThan(110); expect(get('Hänger')).toBe('1'); expect(get('längstes ms')).toBe('80'); expect(get('Netze')).toBe('90'); expect(get('DOM')).toBe('1200'); expect(t.text([])).toMatch(/\t80\t60\tZeichnen 55/);
  });
  it('hält 30 gleichmäßige Bilder nicht für Hänger und bleibt nach Stunden klein', () => { const t = new Trace(); for (let i = 0; i < 30 * 3600 * 5; i++) if (t.frame(1000 / 30, 5, 1000 / 30)) t.close(state(false)); const s = t.text([]); expect(s).not.toContain('Hänger (Bilder'); expect(s.split('\n').length).toBeLessThan(230); });
});
