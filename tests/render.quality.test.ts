import { describe, expect, it } from 'vitest';
import { Governor, guessTier, qualityFor } from '../src/render/quality';
const run = (g: Governor, ms: number, sec: number) => { const out: string[] = []; for (let t = 0; t < sec; t += ms / 1000) { const r = g.frame(ms); if (r !== 'none') out.push(r); } return out; };
describe('Qualitätsautomatik', () => {
  it('stuft Geräte plausibel ein', () => {
    const d = { touch: true, cores: 6, memory: 0, pixels: 1.3e6 };
    expect(guessTier({ ...d, gpu: 'Apple GPU' })).toBe('medium'); expect(guessTier({ ...d, gpu: 'ANGLE (Google, SwiftShader)' })).toBe('low');
    expect(guessTier({ ...d, touch: false, gpu: 'NVIDIA GeForce RTX 3060' })).toBe('high'); expect(guessTier({ ...d, gpu: 'Mali-G51' })).toBe('low');
  });
  it('senkt erst die Auflösung, dann die Stufe', () => { const g = new Governor(true, 'high'), r = run(g, 33, 25); expect(r[0]).toBe('scale'); expect(r).toContain('tier'); expect(g.tier).not.toBe('high'); });
  it('ändert bei fester Wahl nie die Stufe', () => { const g = new Governor(false, 'high'); expect(run(g, 40, 30)).not.toContain('tier'); expect(g.scale).toBe(0.6); });
  it('pendelt nicht zwischen den Schwellen', () => { const g = new Governor(true, 'medium'); expect(run(g, 19, 60)).toEqual([]); });
  it('steigt nur beim Kartenwechsel auf und nicht über eine gescheiterte Stufe', () => {
    const g = new Governor(true, 'medium'); run(g, 16.6, 30); expect(g.tier).toBe('medium'); expect(g.onLevel()).toBe(true); expect(g.tier).toBe('high');
    run(g, 40, 30); expect(g.tier).not.toBe('high'); run(g, 16.6, 200); g.onLevel(); expect(g.tier).not.toBe('high');
  });
  it('ignoriert Ladepausen', () => { const g = new Governor(true, 'high'); for (let i = 0; i < 50; i++) g.frame(900); expect(g.scale).toBe(1); });
  it('liefert unabhängige Voreinstellungen', () => { const a = qualityFor('low'); a.particles = 9; expect(qualityFor('low').particles).toBe(0.35); });
});
