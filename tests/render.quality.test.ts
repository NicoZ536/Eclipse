import { describe, expect, it } from 'vitest';
import { Governor, guessTier, pixelScale, qualityFor } from '../src/render/quality';
const run = (g: Governor, ms: number, sec: number) => { const out: string[] = []; for (let t = 0; t < sec; t += ms / 1000) { const r = g.frame(ms); if (r !== 'none') out.push(r); } return out; };
describe('Qualitätsautomatik', () => {
  it('stuft Geräte plausibel ein', () => {
    const d = { touch: true, cores: 6, memory: 0, pixels: 1.3e6 };
    expect(guessTier({ ...d, gpu: 'Apple GPU' })).toBe('medium'); expect(guessTier({ ...d, gpu: 'ANGLE (Google, SwiftShader)' })).toBe('low');
    expect(guessTier({ ...d, touch: false, gpu: 'NVIDIA GeForce RTX 3060' })).toBe('high'); expect(guessTier({ ...d, gpu: 'Mali-G51' })).toBe('low');
  });
  it('senkt erst die Auflösung, dann die Stufe', () => { const g = new Governor(true, 'high'), r = run(g, 38, 25); expect(r[0]).toBe('scale'); expect(r).toContain('tier'); expect(g.tier).not.toBe('high'); });
  it('ändert bei fester Wahl nie die Stufe', () => { const g = new Governor(false, 'high'); expect(run(g, 40, 30)).not.toContain('tier'); expect(g.scale).toBe(0.6); });
  it('pendelt nicht zwischen den Schwellen', () => { const g = new Governor(true, 'medium'); expect(run(g, 19, 60)).toEqual([]); });
  it('steigt nur beim Kartenwechsel auf und nicht über eine gescheiterte Stufe', () => {
    const g = new Governor(true, 'medium'); run(g, 16.6, 30); expect(g.tier).toBe('medium'); expect(g.onLevel()).toBe(true); expect(g.tier).toBe('high');
    run(g, 40, 30); expect(g.tier).not.toBe('high'); run(g, 16.6, 200); g.onLevel(); expect(g.tier).not.toBe('high');
  });
  it('erkennt gedrosselten 30-Hz-Takt (Stromsparmodus) statt abzustufen', () => {
    const g = new Governor(true, 'medium'), r = run(g, 33.33, 60); expect(r).not.toContain('tier'); expect(g.scale).toBe(1); expect(g.tier).toBe('medium');
    run(g, 16.7, 20); run(g, 40, 30); expect(g.tier).toBe('low'); // danach greift die Regelung wieder normal
  });
  it('versucht eine gescheiterte Stufe nach langer Ruhe erneut', () => { const g = new Governor(true, 'high'); run(g, 40, 12); expect(g.tier).toBe('medium'); run(g, 16.6, 400); g.onLevel(); run(g, 16.6, 90); expect(g.onLevel()).toBe(true); expect(g.tier).toBe('high'); });
  it('ignoriert Ladepausen', () => { const g = new Governor(true, 'high'); for (let i = 0; i < 50; i++) g.frame(900); expect(g.scale).toBe(1); });
  it('hält eine Mindestauflösung: Handy nie unter 1 Pixel je Punkt, große Fenster mindestens 600 000 Pixel', () => {
    for (const t of ['low', 'medium', 'high'] as const) for (const s of [0.6, 1]) {
      expect(pixelScale(852, 393, 1, qualityFor(t), s).ratio).toBe(1); expect(pixelScale(852, 393, 3, qualityFor(t), s).ratio).toBeGreaterThanOrEqual(1.1);
      const r = pixelScale(1920, 1080, 1, qualityFor(t), s).ratio; expect(1920 * 1080 * r * r).toBeGreaterThan(5.9e5); expect(r).toBeLessThanOrEqual(1); expect(pixelScale(2560, 1440, 2, qualityFor(t), s).ratio ** 2 * 2560 * 1440).toBeLessThan(4.3e6);
    }
  });
  it('senkt die Stufe sofort, wenn die Auflösung schon an der Grenze liegt', () => { const g = new Governor(true, 'high'); g.min = 1; const r = run(g, 38, 8); expect(r[0]).toBe('tier'); });
  it('liefert unabhängige Voreinstellungen', () => { const a = qualityFor('low'); a.particles = 9; expect(qualityFor('low').particles).toBe(0.35); });
});
