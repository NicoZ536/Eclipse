/** Täuschungen für Bildtakt und Schärfe: grobe Zeitgeber, Aussetzer, Stromsparmodus (meter.ts, pacing.ts, quality.ts, reserve.ts am nachgestellten Gerät aus regler.kit.ts). Was sich wirklich geändert hat: docs/befunde/opt12-p23.md */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GpuMeter, rough } from '../src/render/meter';
import { Pacer } from '../src/render/pacing';
import { Governor } from '../src/render/quality';
import { device, IPHONE, mean, replay, sharpAfter, type Case } from './regler.kit';

const PARTS = { GpuMeter, Pacer, Governor }, SEEDS = [7, 99, 1234, 4711, 31337], RASTER = () => 30;
const all = (c: Case, secs: number) => SEEDS.map((seed) => ({ seed, ...device(PARTS, { cpu: 3, ...c }, secs, seed) })), at = (hz: number) => () => hz;
const often = (every: number, from: number, to: number) => () => ({ every, from, to });

describe('Messung der Grafikzeit', () => {
  /** gerechnete Uhr; `raster` = Raster der Zeitgeber, `need` = ab dann ist die Grafikeinheit fertig */
  let asks: number[] = [], got: [number, number][] = [], need = 0, began = 0; const now = () => performance.now() - began;
  const gl = { SYNC_GPU_COMMANDS_COMPLETE: 1, SYNC_STATUS: 2, SIGNALED: 3, fenceSync: () => ({}), flush() {}, isContextLost: () => false, deleteSync() {}, getSyncParameter: () => { asks.push(now()); return now() >= need ? 3 : 0; } } as unknown as WebGL2RenderingContext;
  const meter = () => new GpuMeter(gl, (ms, least) => got.push([ms, least]));
  /** Weckrufe alle `tick` ms, Zeitgeber im Raster; eine Messung ab dem jetzigen Zeitpunkt */
  const measure = (m: GpuMeter, ms: number, tick = 17, raster = 0) => { const real = setTimeout; if (raster) vi.stubGlobal('setTimeout', (f: () => void, d: number) => real(f, Math.ceil((performance.now() + d) / raster) * raster - performance.now())); asks = []; need = ms; began = performance.now(); m.after(began); for (let i = 1; i < 240; i++) { vi.advanceTimersByTime(1); if (i % tick === 0) m.wake(); } vi.stubGlobal('setTimeout', real); vi.advanceTimersByTime(1000); };
  beforeEach(() => { vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] }); got = []; vi.advanceTimersByTime(7); }); afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
  it('misst mit pünktlichen Zeitgebern auf wenige ms genau', () => { for (const ms of [2, 7, 14, 22, 31]) { got = []; measure(meter(), ms); expect(got.length).toBe(1); const [is, least] = got[0]!; expect(is).toBeGreaterThanOrEqual(ms); expect(is - ms).toBeLessThanOrEqual(3); expect(least).toBeLessThan(ms); expect(rough(is, least)).toBe(false); } });
  it('fragt im 30-ms-Raster auch am Weckruf und sagt, wie grob das Ergebnis ist', () => {
    for (const ms of [5, 14, 20, 26]) { got = []; measure(meter(), ms, 17, 30); const [is, least] = got[0]!; expect(is).toBeGreaterThanOrEqual(ms); expect(least).toBeLessThan(ms); expect(is, 'nie später als der nächste Weckruf').toBeLessThanOrEqual(Math.ceil(ms / 17) * 17); expect(rough(is, least)).toBe(is - least > 8); }
  });
  it('fragt nie dichter als alle 3 ms und mit Erfahrung seltener', () => {
    const m = meter(), n: number[] = []; for (let i = 0; i < 5; i++) { measure(m, 24); n.push(asks.length); for (let k = 1; k < asks.length; k++) expect(asks[k]! - asks[k - 1]!).toBeGreaterThanOrEqual(3); } expect(n[0]).toBeLessThanOrEqual(8); expect(n[4]).toBeLessThan(n[0]! * 0.7); expect(got[4]![0]).toBeLessThanOrEqual(27);
    got = []; measure(m, 4); measure(m, 4); measure(m, 4); expect(got.at(-1)![0], 'wird es leichter, misst sie gleich wieder fein').toBeLessThanOrEqual(6);
  });
  it('erkennt am Soll gegen Ist, dass die Zeitgeber anhaltend zu spät kommen', () => { const m = meter(); for (let i = 0; i < 8; i++) measure(m, 14); expect(m.coarse).toBe(false); measure(m, 14, 17, 30); expect(m.coarse, 'einmal ist kein Mal').toBe(false); for (let i = 0; i < 12; i++) measure(m, 14, 17, 30); expect(m.coarse).toBe(true); for (let i = 0; i < 6; i++) measure(m, 14); expect(m.coarse).toBe(false); });
});

describe('Grobe Zeitgeber (warm, Stromsparmodus)', () => {
  it('geben nach dem Ende der Last die volle Schärfe zügig zurück', () => { for (const calm of [6, 9]) for (const load of [20, 24]) for (const r of all({ hz: at(120), gpu: (t) => (t < 120 ? load : calm), raster: RASTER }, 200)) { expect(mean(r.scale, 60, 120)).toBeLessThan(0.97); expect(sharpAfter(r, 120), `${load} -> ${calm} ms, Folge ${r.seed}`).toBeLessThanOrEqual(12); } });
  it('verbergen echte Last nicht', () => { for (const hz of [60, 120]) for (const load of [24, 30]) for (const r of all({ hz: at(hz), gpu: () => load, raster: RASTER }, 60)) { expect(mean(r.scale, 20), `${hz} Hz, ${load} ms`).toBeLessThan(0.93); expect(r.changes).toBeLessThanOrEqual(8); } });
  it('senken bei leichter Last nichts', () => { for (const hz of [60, 120]) for (const gpu of [4, 9]) for (const r of all({ hz: at(hz), gpu: () => gpu, raster: RASTER }, 60)) { expect(r.low).toBe(1); expect(mean(r.fps, 10)).toBeGreaterThan(59); } });
  it('heißen auf dem Telefon: 60 statt 120 Bilder, mit Absicht und nicht wegen einer falschen Zahl', () => { for (const r of all({ hz: at(120), gpu: () => 4, raster: (t) => (t > 30 ? 30 : 0) }, 90)) { expect(mean(r.fps, 5, 30)).toBeGreaterThan(117); expect(r.p.settled).toBe(true); expect(mean(r.fps, 60)).toBeCloseTo(60, 0); } });
});

describe('Aussetzer', () => {
  it('ändern an Schärfe und Takt nichts, solange sie einzeln kommen', () => {
    for (const where of ['gpu', 'main'] as const) for (const hz of [60, 120]) for (const every of [0.5, 1, 3]) for (const r of all({ hz: at(hz), gpu: () => 5, stall: often(every, 30, 80), where }, 90)) { const what = `${where}, ${hz} Hz, alle ${every} s, Folge ${r.seed}`; expect(r.low, what).toBe(1); expect(r.every.at(-1), what).toBe(1); expect(r.p.settled, what).toBe(false); expect(r.g.held, what).toBe(false); }
  });
  it('senken die Schärfe auch dicht an dicht nicht: Die Grafikeinheit ist nachweislich nicht ausgelastet', () => { for (const hz of [60, 120]) for (const gpu of [6, 10]) for (const r of all({ hz: at(hz), gpu: () => gpu, stall: often(0.066, 17, 35), where: 'main' }, 150)) { expect(r.soft, `${hz} Hz, ${gpu} ms, Folge ${r.seed}`).toBe(0); expect(r.changes).toBe(0); expect(r.g.onLevel(), 'auch keine andere Stufe').toBe(false); } });
  it('kosten auf 120 Hz nicht für die ganze Mission den vollen Takt', () => { const r = all({ hz: at(120), gpu: () => 4, stall: (t) => (t > 20 && t < 24 ? { every: 0.25, from: 30, to: 60 } : null), where: 'main' }, 60); for (const x of r) { expect(x.p.settled, `Folge ${x.seed}`).toBe(false); expect(mean(x.fps, 30)).toBeGreaterThan(117); } });
  it('halten eine schon gesenkte Schärfe nicht unten', () => { for (const seed of SEEDS) { const r = device(PARTS, { cpu: 3, gpu: () => 8, stall: often(0.1, 20, 45), where: 'main' }, 40, seed, { scale: 0.75 }); expect(r.scale.slice(10).every((s) => s === 1), `Folge ${seed}`).toBe(true); expect(r.changes).toBe(1); } });
});

describe('Echte Last', () => {
  it('wird weiter erkannt, auf 60 Hz auch die, die im Mittel ohne Ausreißer verschwand: 20 ms sind 50 Bilder', () => { for (const hz of [60, 120]) for (const [load, fps] of [[20, 53], [24, 55]] as const) for (const r of all({ hz: at(hz), gpu: () => load }, 120)) { expect(r.low, `${hz} Hz, ${load} ms`).toBeLessThan(0.95); expect(mean(r.fps, 30), `${hz} Hz, ${load} ms, Folge ${r.seed}`).toBeGreaterThan(fps); } });
  it('pumpt nicht: höchstens alle 20 Sekunden ein Umbau', () => { for (const load of [18, 20, 24, 30, 45]) for (const r of all({ gpu: () => load }, 240)) expect(r.changes, `${load} ms, Folge ${r.seed}`).toBeLessThanOrEqual(14); });
  it('im Kampf geht danach zügig vorbei', () => { for (const hz of [60, 120]) for (const load of [20, 24, 30]) for (const r of all({ hz: at(hz), gpu: (t) => (t > 20 && t < 50 ? load : 9), fight: (t) => t > 20 && t < 50 }, 100)) { expect(r.low, 'der Kampf war wirklich zu schwer').toBeLessThan(1); expect(sharpAfter(r, 50), `${hz} Hz, ${load} ms, Folge ${r.seed}`).toBeLessThanOrEqual(8); expect(mean(r.fps, 62)).toBeGreaterThan(59); expect(r.changes).toBeLessThanOrEqual(10); } });
});

describe('Stromsparmodus', () => {
  it('läuft gleichmäßig mit 30 und probiert höchstens einmal, was nachweislich nichts bringt', () => { for (const r of all({ hz: at(30), gpu: () => 8, raster: RASTER }, 300)) { expect(mean(r.fps, 5)).toBeCloseTo(30, 0); expect(r.every.every((e) => e === 1)).toBe(true); expect(r.g.held).toBe(true); expect(r.changes, `Folge ${r.seed}`).toBeLessThanOrEqual(5); expect(r.low).toBeGreaterThanOrEqual(0.75); } });
  it('hinterlässt nichts: Nach der Schonzeit von einer Minute ist alles wieder voll', () => { for (const r of all({ hz: (t) => (t > 20 && t < 80 ? 30 : 60), gpu: () => 8, raster: (t) => (t > 20 && t < 80 ? 30 : 0) }, 190)) { expect(mean(r.fps, 85)).toBeGreaterThan(59); expect(sharpAfter(r, 80)).toBeLessThanOrEqual(65); } });
});

describe('Ohne Last', () => { it('fragt auf 60 Hz nicht nach und ändert nichts', () => { for (const gpu of [4, 9, 12]) for (const r of all({ gpu: () => gpu }, 60)) { expect(r.changes).toBe(0); expect(r.asked).toBe(0); } }); });

describe('Nachfragen', () => { it('kosten unter Last weniger als früher: einst 7 je Sekunde bei 24 ms und 16 bei 45', () => { for (const [load, most] of [[24, 6], [45, 11]] as const) for (const r of all({ gpu: () => load }, 120)) { expect(r.asked / 120).toBeLessThan(most); expect(r.meant / 120).toBeLessThanOrEqual(1); } }); });

it('senkt bei der am iPhone gemessenen Folge, solange die Grafikeinheit belegt zu langsam ist, und kommt in den schnellen Sekunden zurück', () => {
  for (const seed of SEEDS) { const r = replay(PARTS, IPHONE, seed), scale = new Map(r.scale); expect(scale.get(124)).toBe(1); expect(scale.get(131)).toBeLessThan(1); expect(scale.get(153), `Folge ${seed}`).toBe(1); expect(r.changes).toBeLessThanOrEqual(8); }
});
