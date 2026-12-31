import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { MapSpec } from '../src/contracts/sim';
import { generateLevel } from '../src/sim/world/generator';
import '../src/sim/content';
import { Sketch } from '../src/ui/hud/sketch';

/** Attrappen für Leinwand und Pfad, die mitzählen, was seit dem letzten Abgreifen angefallen ist */
class FakePath { segs = 0; box = [Infinity, Infinity, -Infinity, -Infinity]; constructor(readonly svg?: string) {} private at(x: number, y: number) { const b = this.box; b[0] = Math.min(b[0]!, x); b[1] = Math.min(b[1]!, y); b[2] = Math.max(b[2]!, x); b[3] = Math.max(b[3]!, y); } moveTo(x: number, y: number) { this.at(x, y); } lineTo(x: number, y: number) { this.segs++; this.at(x, y); } quadraticCurveTo(_a: number, _b: number, x: number, y: number) { this.lineTo(x, y); } closePath() { this.segs++; } }
const seen = { open: 0, segs: 0, stamps: 0, images: 0, clips: 0, held: null as unknown, strokes: [] as { box: number[]; t: number[] }[], blits: 0 };
class FakeCanvas {
  private W = 1; height = 1; g = this.make(); get width() { return this.W; } set width(v: number) { this.W = v; if (seen.held && this.W === 1) seen.held = null; }
  getContext() { return this.g; }
  private make() {
    let t = [1, 0, 0, 1, 0, 0]; const stack: number[][] = [], self = this;
    return { canvas: self, clearRect() {}, beginPath() {}, rect() {}, clip() { seen.clips++; }, save() { stack.push(t); }, restore() { t = stack.pop()!; }, translate() {}, scale() {}, transform() {}, setTransform(...m: number[]) { t = m; }, createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {}, fill() {},
      stroke(p: FakePath) { seen.open++; if (p.svg) seen.stamps++; else { seen.segs += p.segs; seen.strokes.push({ box: p.box, t }); } },
      drawImage(src: FakeCanvas) { if (self.W === 1) { seen.open = 0; seen.held = src; } else { seen.open++; seen.images++; } } };
  }
}
const spec = (regionId: MapSpec['regionId']): MapSpec => ({ regionId, seed: 4711, difficulty: 'wanderer', buildings: { smithy: 1, archive: 1, sanctuary: 1, market: 1, training: 1, portal: 1 } });

describe('Landkarte: Vorzeichnen in Häppchen', () => {
  beforeAll(() => { vi.stubGlobal('Path2D', FakePath); vi.stubGlobal('document', { createElement: () => new FakeCanvas() }); });
  afterAll(() => { vi.unstubAllGlobals(); });

  for (const region of ['woods', 'sanctum', 'ashlands'] as const) it(`kein Häppchen zeichnet zu viel, und das Blatt liegt ganz im Bild (${region})`, async () => {
    const { MapSheet } = await import('../src/ui/hud/mapsheet'), { Fog } = await import('../src/ui/hud/fog'), map = generateLevel(spec(region)), sheet = new MapSheet(map, Math.PI / 4, new Fog(map)), work = (sheet as unknown as { work: Generator<void, void, void> }).work;
    let segs = 0, stamps = 0, total = 0; seen.strokes.length = 0;
    for (;;) {
      seen.segs = seen.stamps = seen.images = seen.clips = 0; if (work.next().done) break;
      segs = Math.max(segs, seen.segs); stamps = Math.max(stamps, seen.stamps); total += seen.segs;
      expect(seen.open, 'nichts bleibt für später liegen').toBe(0); expect(seen.held, 'die Abnahme hält das Blatt nicht fest').toBeNull(); expect(seen.images).toBe(seen.clips); // Lavierung nur in Streifen
    }
    expect(total).toBeGreaterThan(2000); expect(segs).toBeLessThanOrEqual(260); expect(stamps).toBeLessThanOrEqual(48); // je Zeichen zwei Striche
    // Jeder Strich landet auf dem Blatt: Vorher rutschte es nach links oben, rechts und unten blieb es leer
    const { img } = (sheet as unknown as { plain: { img: FakeCanvas } }).plain; let right = 0, low = 0;
    for (const { box, t } of seen.strokes) { const x0 = box[0]! * t[0]! + t[4]!, y0 = box[1]! * t[3]! + t[5]!, x1 = box[2]! * t[0]! + t[4]!, y1 = box[3]! * t[3]! + t[5]!; expect(Math.min(x0, y0)).toBeGreaterThan(-1); expect(x1).toBeLessThan(img.width + 1); expect(y1).toBeLessThan(img.height + 1); right = Math.max(right, x1); low = Math.max(low, y1); }
    expect(right).toBeGreaterThan(img.width * 0.8); expect(low).toBeGreaterThan(img.height * 0.8);
  });

  it('Safari: kein Abgreifen zwischen den Strichen, sonst kopiert WebKit jedes Mal das ganze Blatt und das Land kommt Dutzende Bilder später', async () => {
    vi.stubGlobal('navigator', { vendor: 'Apple Computer, Inc.' }); vi.resetModules();
    try {
      const { MapSheet } = await import('../src/ui/hud/mapsheet'), { Fog } = await import('../src/ui/hud/fog'), map = generateLevel(spec('woods')), sheet = new MapSheet(map, Math.PI / 4, new Fog(map)); seen.open = seen.segs = 0; seen.held = null;
      while (!sheet.advance(50)); expect(seen.segs).toBeGreaterThan(2000); expect(seen.held).toBeNull(); expect(seen.open, 'jeder Strich steht noch aus, keiner wurde abgegriffen').toBeGreaterThan(100);
    } finally { vi.stubGlobal('navigator', undefined); vi.resetModules(); }
  });

  it('lange Linienzüge laufen über Paketgrenzen ohne Lücke weiter', async () => {
    const { Strokes } = await import('../src/ui/hud/mapsheet'), s = new Strokes(), n = 700, l: number[] = []; for (let i = 0; i < n; i++) l.push(i, i * 2); const seg: number[][] = []; let at: number[] = [];
    const move = vi.spyOn(FakePath.prototype, 'moveTo').mockImplementation((x, y) => { at = [x, y]; }), line = vi.spyOn(FakePath.prototype, 'lineTo').mockImplementation((x, y) => { seg.push([...at, x, y]); at = [x, y]; });
    s.ring(l); move.mockRestore(); line.mockRestore(); expect(s.parts.length).toBe(3); expect(seg.length).toBe(n);
    seg.forEach((q, i) => expect(q).toEqual([l[i * 2], l[i * 2 + 1], l[((i + 1) % n) * 2], l[((i + 1) % n) * 2 + 1]]));
  });

  it('ruht im Kampf, macht danach weiter und hält Pausen', () => {
    let now = 0, made = 0; const item = { ready: false, n: 0, advance() { this.n++; now += 1; return false; } }, s = new Sketch(() => { made++; now += 2; return item; }, () => now), run = (sec: number, calm: boolean) => { for (let t = 0; t < sec; t += 1 / 60) s.step(1 / 60, calm); };
    run(5, false); expect(made).toBe(0); s.step(1 / 60, true); expect([made, item.n]).toEqual([1, 0]); run(1, true); const n = item.n; expect(n).toBeGreaterThan(20); expect(n).toBeLessThan(65);
    run(3, false); expect(item.n).toBe(n); run(1, true); expect(item.n).toBeGreaterThan(n); item.ready = true; const m = item.n; run(1, true); expect(item.n).toBe(m);
  });
});
