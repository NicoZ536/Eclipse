import { describe, expect, it } from 'vitest';
import { GpuMeter, Trace, type TraceState } from '../src/render/trace';

const state = (o: Partial<TraceState> = {}): TraceState => ({ hz: 120, every: 1, scale: 1, px: 2.25, tier: 'medium', held: false, calls: 150, tris: 90000, fight: false, place: 'Welt', ...o });
const run = (t: Trace, sec: number, ms: number, cpu: number, o: Partial<TraceState> = {}) => { for (let s = 0; s < sec * 1000; s += ms) if (t.frame(ms, cpu)) t.close(state(o)); };

describe('Leistungsbericht', () => {
  it('fasst gleiche Sekunden zusammen und zeigt den Einbruch samt Grund', () => {
    const t = new Trace(); t.note('Karte woods'); run(t, 20, 1000 / 120, 4); run(t, 10, 1000 / 30, 6, { hz: 30, scale: 0.875, held: true, fight: true });
    const rows = t.text(['Kopf']).split('\n').filter((l) => /^\d+-/.test(l)).map((l) => l.split('\t')); expect(rows.length).toBeLessThanOrEqual(3); expect(rows[0]!.slice(1, 4)).toEqual(['120', '1', '120']);
    const end = rows.at(-1)!; expect(end[1]).toBe('30'); expect(end[3]).toBe('30'); expect(end[9]).toBe('ja'); expect(end[12]).toBe('Kampf'); expect(t.text([])).toContain('0 s: Karte woods');
  });
  it('bleibt bei stundenlangem Spiel klein und zählt Pausen nicht als Ruckler', () => {
    const t = new Trace(); run(t, 3600, 50, 5, {}); expect(t.text([]).split('\n').filter((l) => /^\d+-/.test(l)).length).toBeLessThanOrEqual(21);
    const p = new Trace(); run(p, 3, 1000 / 60, 4); p.frame(60000, 4); run(p, 3, 1000 / 60, 4); expect(p.text([])).toContain('60 s ohne Bild'); expect(p.text([])).not.toContain('60000');
  });
  it('fragt die Grafikeinheit höchstens einmal je Sekunde und räumt hinter sich auf', async () => {
    let open = 0, asked = 0; const got: number[] = []; const gl = { SYNC_GPU_COMMANDS_COMPLETE: 1, SYNC_STATUS: 2, SIGNALED: 3, fenceSync: () => (open++, {}), flush() {}, isContextLost: () => false, getSyncParameter: () => (++asked >= 3 ? 3 : 0), deleteSync: () => { open--; } };
    const m = new GpuMeter(gl as unknown as WebGL2RenderingContext, (ms) => got.push(ms)), now = performance.now(); m.after(now); m.after(now + 5); await new Promise((r) => setTimeout(r, 80)); m.after(now + 500); expect(got.length).toBe(1); expect(open).toBe(0); expect(got[0]).toBeGreaterThan(5);
  });
});
