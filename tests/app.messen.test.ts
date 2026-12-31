import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { headOf, timer } from '../src/app/messen';
import type { TrialDraw, TrialPart } from '../src/contracts/app';
import { Beats } from '../src/render/beats';
import { Causes } from '../src/render/causes';
import { tuneContext } from '../src/render/core/context';
import { PassMeter, TRIAL, TRIAL_SECONDS, graphicsTrial, seriesOf, trialRuns, trialText, without, type TrialTime } from '../src/render/trial';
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
/** Uhr, die nur beim Warten läuft; `during` läuft in jedem Schritt */
const clockwork = (during: () => void = () => {}): TrialTime & { t: number } => { const c = { t: 0, now: () => c.t, wait: async (s: number) => { c.t += s; during(); } }; return c; };
/** Gerät mit festen Kosten je Durchgang und Teil. Die Uhr geht wie in Safari in ganzen ms, `fixed` kostet jedes Bild einmal */
const device = (cost: (part: TrialPart) => number, { cpu = 1, fixed = 9, noise = 0 } = {}) => {
  let t = 0, seed = 1, part: TrialPart | null = null, draw: TrialDraw | undefined; const parts: (TrialPart | null)[] = [], random = () => (seed = (seed * 16807) % 2147483647) / 2147483647, clock = () => Math.floor(t);
  const ctx = { RGBA: 1, UNSIGNED_BYTE: 2, readPixels: () => { t = Math.max(t, busy) + fixed / 2 + noise * random(); }, flush() {} }; let busy = 0;
  const gl = { getContext: () => ctx, setRenderTarget() {}, shadowMap: { autoUpdate: true, needsUpdate: false } }, scene = new THREE.Scene();
  const render = { trial: (p: TrialPart | null, _done?: unknown, d?: TrialDraw) => { parts.push(p); part = p; draw = d; } };
  const frame = () => { t += random() * 8; draw?.(gl, scene, [], () => { t += cpu; busy = Math.max(busy, t) + cost(part!); }); };
  return { parts, render, frame, clock, meter: (p: TrialPart) => new PassMeter(p, clock) };
};
const COST: Record<TrialPart, number> = { voll: 8.3, punkte: 5.1, schatten: 7.4, leuchthof: 7.5, figuren: 6.2, leer: 2.4 };
const rowsOf = (text: string) => new Map(text.split('\n').map((l) => l.split('\t')).filter((l) => l.length === 9 && l[0] !== 'Teil').map((l) => [l[0]!, l]));
describe('Grafikprobe', () => {
  it('findet die Kosten je Teil auf Zehntel genau, obwohl die Uhr nur ganze ms kennt und jedes Bild 9 ms Festes trägt', async () => {
    const d = device((p) => COST[p], { noise: 3 }), text = await graphicsTrial(d.render, () => {}, undefined, clockwork(() => { for (let i = 0; i < 4; i++) d.frame(); }), d.meter), rows = rowsOf(text);
    expect(d.parts).toEqual([...TRIAL, ...[...TRIAL].reverse()].map(([p]) => p as TrialPart | null).concat(null)); expect(rows.size).toBe(TRIAL.length);
    for (const [part, name] of TRIAL) expect(Math.abs(Number(rows.get(name)![1]) - COST[part]), name).toBeLessThan(0.3);
    expect(rows.get('ohne Figuren')![8]).toMatch(/^spart (1\.[89]|2\.[0-4])\d ± 0\.\d\d$/); expect(Number(rows.get('volles Bild')![5]), 'Festes steckt nicht in den Kosten: 4,5 Umweg, 1 Rechnen, 1,5 Streuung').toBeCloseTo(7, 0);
  });
  it('hält gleich teure Teile höchstens in einem von zehn Fällen für verschieden (angegeben sind 95 %)', () => {
    let seed = 7, wrong = 0, all = 0; const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647, turns = [1, 2, 3, 3, 2, 1];
    for (const n of [4, 8, 20]) for (let k = 0; k < 300; k++) { const round = () => Array.from({ length: n }, () => seriesOf(turns.map((t) => Math.floor(t * 5 + 9 + random() * 7)), turns)), lines = trialText(TRIAL.map(() => [round(), round()])).split('\n').slice(3, 3 + TRIAL.length - 1); expect(lines).toHaveLength(5); for (const l of lines) { all++; if (!l.includes('nicht messbar')) wrong++; } }
    expect(wrong / all).toBeLessThan(0.1); expect(wrong / all, 'die Angabe ist auch nicht beliebig weit').toBeGreaterThan(0.01);
  });
  it('sagt, wenn der Prozessor länger braucht als die Grafik oder zu wenig gemessen wurde', async () => {
    const run = (d: ReturnType<typeof device>) => graphicsTrial(d.render, () => {}, undefined, clockwork(() => d.frame()), d.meter);
    const slow = device(() => 0.5, { cpu: 4 }); expect(rowsOf(await run(slow)).get('volles Bild')![8]).toContain('vom Prozessor begrenzt'); const still = device(() => 5); expect(await graphicsTrial(still.render, () => {}, undefined, clockwork(), still.meter)).toContain('zu wenige Messungen');
  });
  it('zählt nicht, was beim Umstellen gemessen wurde', () => { let t = 0; const d = device(() => 5), m = new PassMeter('voll', () => t); const gl = { getContext: () => ({ readPixels() { t++; }, flush() {} }), setRenderTarget() {}, shadowMap: {} }; for (let i = 0; i < 12; i++) m.draw(gl, new THREE.Scene(), [], () => {}); expect(m.series).toHaveLength(0); m.counts = true; for (let i = 0; i < 12; i++) m.draw(gl, new THREE.Scene(), [], () => { t += 5; }); expect(m.series.map((s) => s.pass)).toEqual([5, 5]); expect(d.parts).toEqual([]); });
  it('dauert höchstens 45 s, auch wenn jedes Warten zu lang gerät, und zählt die Sekunden herunter', async () => {
    const d = device(() => 5), c = clockwork(), left: number[] = [], slow = { now: c.now, wait: (s: number) => c.wait(s + 0.13) }; await graphicsTrial(d.render, (s) => left.push(s.left), undefined, slow, d.meter); expect(c.t).toBeLessThan(45); expect(TRIAL_SECONDS).toBeLessThanOrEqual(45); expect(left[0]).toBeGreaterThan(38); expect(left.at(-1)).toBeLessThan(1); expect(left).toEqual([...left].sort((a, b) => b - a));
  });
  it('lässt sich jederzeit abbrechen, stellt dann das volle Bild wieder her und läuft nie doppelt', async () => {
    const d = device(() => 5), stop = new AbortController(), c = clockwork(() => { if (c.t > 5) stop.abort('von Hand'); }), first = graphicsTrial(d.render, () => {}, stop.signal, c, d.meter);
    expect(trialRuns()).toBe(true); const n = d.parts.length; await expect(graphicsTrial(d.render, () => {}, undefined, clockwork(), d.meter)).rejects.toThrow('läuft schon'); expect(d.parts).toHaveLength(n);
    expect(await first).toContain('abgebrochen nach 5 s: von Hand'); expect(d.parts.at(-1)).toBeNull(); expect(trialRuns()).toBe(false);
    await expect(graphicsTrial({ trial: (p) => { d.parts.push(p); if (p) throw new Error('x'); } }, () => {}, undefined, clockwork(), d.meter)).rejects.toThrow('x'); expect(d.parts.at(-1)).toBeNull(); expect(trialRuns()).toBe(false);
  });
  it('stellt nach jedem Bild alles wieder her, auch nach einem Fehler', () => {
    const scene = new THREE.Scene(), a = new THREE.Group(), off = new THREE.Group(), sun = new THREE.DirectionalLight(); off.visible = false; scene.add(a, off, sun); const gl = { shadowMap: { autoUpdate: true, needsUpdate: false } } as unknown as THREE.WebGLRenderer; let seen = [true, true, true];
    without('leer', gl, scene, [], () => { seen = [a.visible, off.visible, sun.visible]; }); expect(seen).toEqual([false, false, true]); expect([a.visible, off.visible]).toEqual([true, false]);
    without('figuren', gl, scene, [a], () => { expect(a.visible).toBe(false); }); expect(a.visible).toBe(true); expect(() => without('schatten', gl, scene, [], () => { expect(gl.shadowMap.autoUpdate).toBe(false); throw new Error('x'); })).toThrow('x'); expect(gl.shadowMap.autoUpdate).toBe(true);
  });
});
describe('Bildabstände', () => {
  it('trennt Weckrufe und gezeichnete Bilder und lässt Pausen aus', () => {
    const b = new Beats(); let t = 0; for (let i = 0; i < 240; i++) b.wake((t += 1000 / 120), i % 2 === 0, true); b.wake((t += 5000), true, false); b.wake((t += 9000), true, true); b.wake((t += 33), true, true);
    const rows = b.text().map((l) => l.split('\t')), head = rows[2]!, raw = rows[3]!, drawn = rows[4]!, at = (k: string) => head.indexOf(k); expect(raw[at('um 8')]).toBe('100 %'); expect(raw[at('Anzahl')]).toBe('240'); expect(drawn[at('um 17')]).toBe('99 %'); expect(drawn[at('um 33')]).toBe('0.8 %'); expect(drawn[at('mehr')]).toBe('0 %'); expect(raw).toHaveLength(head.length);
  });
});
describe('Auslöser', () => {
  const card = () => {
    const programs: { name: string; type?: string; id?: number; cacheKey?: string; fragmentShader?: object }[] = [{ name: 'Alt' }], ctx = { bufferData() {}, blitFramebuffer() {}, getExtension: () => null, texStorage2D() {}, texImage2D() {}, createFramebuffer: () => ({}), shaderSource() {} }, gl = { getContext: () => ctx, info: { programs, memory: { geometries: 3 } } };
    tuneContext(gl as unknown as THREE.WebGLRenderer); const c = new Causes(); c.attach(gl); return { c, ctx: ctx as unknown as WebGL2RenderingContext, gl, programs };
  };
  it('nennt neue Programme, Texturen und Netze mit Anzahl und Größe, sonst „unbekannt“', () => {
    const { c, ctx, gl, programs } = card(); c.cut(); expect(c.text()).toBe('unbekannt'); programs.push({ name: 'Nebel' }, { name: '', type: 'MeshBasicMaterial', id: 7 }); gl.info.memory.geometries = 5; ctx.bufferData(1, new Uint8Array(2048), 2); ctx.texStorage2D(0x0de1, 1, 0x8058, 512, 512);
    expect(c.text(), 'gehört erst zum nächsten Abstand').toBe('unbekannt'); c.cut(); expect(c.text()).toBe('2 Programme (Nebel, MeshBasicMaterial 7), 1 Textur (1.0 MB), 2 Netze (2 kB)'); c.cut(); expect(c.text()).toBe('unbekannt');
    ctx.texStorage2D(0x0de1, 1, 0x9999, 4, 4); c.note('Karte woods'); c.cut(); expect(c.text()).toBe('Karte woods, 1 Textur (Bytes unbekannt)');
  });
  it('beschreibt Programme ohne Namen durch Kennung oder eigene Werte', () => {
    const { c, ctx, programs } = card(), shader = {}; ctx.shaderSource(shader as WebGLShader, 'uniform mat4 viewMatrix;\nuniform highp sampler2D tex;\nuniform float bloomK;\nvoid main() {}'); programs.push({ name: '', type: 'ShaderMaterial', id: 5, fragmentShader: shader }, { name: '', type: 'MeshLambertMaterial', id: 6, cacheKey: 'lambert,0,true,ink:2' }, { name: '', type: 'MeshBasicMaterial', id: 7, cacheKey: 'basic,1,onBeforeCompile() {}' });
    c.cut(); expect(c.text()).toBe('3 Programme (ShaderMaterial 5 [tex bloomK], MeshLambertMaterial 6 [ink:2], MeshBasicMaterial 7)');
  });
  it('teilt eine Lücke auf in Hintergrund, Laden und Stillstand', () => {
    const c = new Causes(); let t = performance.now(); c.wake(t); c.cut(t); c.set('Laden', true, (t += 500)); c.set('Seite im Hintergrund', true, (t += 3000)); c.set('Seite im Hintergrund', false, (t += 10000)); c.set('Laden', false, (t += 1000)); c.wake((t += 4000)); c.cut(t); expect(c.absence(18500)).toBe('Seite im Hintergrund 10.0 s, Laden 4.0 s, Stillstand (keine Weckrufe) 4.5 s');
    for (let i = 0; i < 200; i++) c.wake((t += 16)); c.cut(t); expect(c.absence(3200)).toBe('Grund unbekannt (Weckrufe liefen weiter) 3.2 s');
  });
});
describe('Bericht und Probe', () => {
  const state = { hz: 60, every: 1, scale: 1, px: 2, tier: 'medium', held: false, calls: 10, tris: 1000, fight: true, place: 'Welt' }, run = (t: Trace, sec: number, ms: number, place: string) => { for (let s = 0; s < sec * 1000; s += ms) if (t.frame(ms, 2, 16.7, '', place)) t.close({ ...state, place }); };
  it('führt die Sekunden der Probe eigens und zählt sie weder zu Hängern noch zu Minuten', () => {
    const t = new Trace(); run(t, 30, 1000 / 60, 'Welt'); run(t, 40, 80, 'Probe'); t.frame(200, 2, 16.7, '', 'Welt'); /* das Umstellen danach gehört noch dazu */ run(t, 34, 1000 / 60, 'Welt'); const text = t.text([]), rows = text.split('\n').map((l) => l.split('\t'));
    expect(text).not.toContain('Hänger (Bilder'); const at = rows.findIndex((r) => r[0] === 'Verlauf je Minute'); expect(rows[at + 2]![1]).toBe('60'); expect(rows[at + 2]![3]).toBe('17'); expect(rows[at + 3]?.length ?? 0).toBeLessThan(5);
    const places = rows.filter((r) => /^\d+-\d+$/.test(r[0]!)).map((r) => r[12]); expect([...new Set(places)]).toEqual(['Kampf', 'Probe']); expect(places.at(-1)).toBe('Kampf');
  });
  it('behält die 30 längsten Hänger, auch wenn danach viele kurze kommen, samt Ort', () => {
    const t = new Trace(); t.where = (p) => `${p}, woods`; t.frame(537, 300, 16.7, 'Zeichnen 290', 'Welt'); for (let i = 0; i < 200; i++) t.frame(30 + (i % 7), 3, 16.7, '', 'Kampf'); const [last, longest] = t.text([]).split('Die 30 längsten Hänger'); expect(last).not.toContain('\t537\t'); const rows = longest!.split('\n').slice(2, 32); expect(rows).toHaveLength(30); expect(rows[0]).toBe('1 s\t537\t300\tZeichnen 290\tWelt, woods\tunbekannt'.replace('1 s', '0 s')); expect(rows[1]!.split('\t')[1]).toBe('36');
  });
  it('nennt Fassung, Ort der Seite und Bildrate', () => { expect(headOf(89, true, '60')).toEqual(['Fassung: 89', 'Geöffnet: vom Homebildschirm', 'Einstellung Bildrate: 60']); expect(headOf(89, false, undefined)[2]).toBe('Einstellung Bildrate: Auto'); });
});
describe('Langzeitverlauf', () => {
  const state = (fight: boolean) => ({ hz: 120, every: 1, scale: 1, px: 2.25, tier: 'medium', held: false, calls: 150, tris: 9e4, fight, place: 'Welt', stock: [90, 40, 69] as const });
  it('schreibt je Minute eine Zeile, Kampf und Ruhe getrennt, und jeden Hänger mit Grund', () => {
    const t = new Trace(); t.extra = () => [['Ton', '0.3'], ['DOM', '1200']]; const run = (sec: number, ms: number, fight: boolean) => { for (let s = 0; s < sec * 1000; s += ms) if (t.frame(ms, 4, 1000 / 120)) t.close(state(fight)); }; run(35, 1000 / 60, true); t.frame(80, 60, 8.3, 'Zeichnen 55'); run(30, 1000 / 120, false);
    const l = t.text([]).split('\n'), at = l.indexOf('Verlauf je Minute'), head = l[at + 1]!.split('\t'), row = l[at + 2]!.split('\t'), get = (k: string) => row[head.indexOf(k)]; expect(row).toHaveLength(head.length); expect(Number(get('Bilder/s Kampf'))).toBeCloseTo(60, -1); expect(Number(get('Bilder/s Ruhe'))).toBeGreaterThan(110); expect(get('Hänger')).toBe('1'); expect(get('längstes ms')).toBe('80'); expect(get('Netze')).toBe('90'); expect(get('DOM')).toBe('1200'); expect(t.text([])).toMatch(/\t80\t60\tZeichnen 55/);
  });
  it('hält 30 gleichmäßige Bilder nicht für Hänger und bleibt nach Stunden klein', () => { const t = new Trace(); for (let i = 0; i < 30 * 3600 * 5; i++) if (t.frame(1000 / 30, 5, 1000 / 30)) t.close(state(false)); const s = t.text([]); expect(s).not.toContain('Hänger (Bilder'); expect(s.split('\n').length).toBeLessThan(230); });
});
