import { describe, expect, it } from 'vitest';
import { Pacer } from '../src/render/pacing';
import { Governor, guessPhone, guessTier, pixelScale, qualityFor, topTier } from '../src/render/quality';
const run = (g: Governor, ms: number, sec: number) => { const out: string[] = []; for (let t = 0; t < sec; t += ms / 1000) { const r = g.frame(ms); if (r !== 'none') out.push(r); } return out; };
/** Grafiklast: `full` ms bei voller Auflösung, sinkt mit der Pixelzahl; der Bildschirm zeigt nur ganze Takte, im Mittel stimmt die Rate. Liefert die Änderungen */
function gpu(g: Governor, full: number, sec: number, tick = 1000 / 60, cpu = 4): string[] {
  const out: string[] = []; let debt = 0; for (let t = 0; t < sec; ) { const need = Math.max(tick, full * (0.15 + 0.85 * g.scale ** 2), cpu) + debt, ms = Math.max(1, Math.round(need / tick)) * tick; debt = need - ms; const r = g.frame(ms, cpu); if (r !== 'none') out.push(r); t += ms / 1000; } return out;
}
/** Bildfolge mit eigener Dauer je Zeitpunkt; meldet den kleinsten Faktor */
function play(g: Governor, sec: number, at: (t: number, i: number) => number, cpu: (ms: number) => number = () => 4): number { let low = g.scale; for (let t = 0, i = 0; t < sec; i++) { const ms = at(t, i); g.frame(ms, cpu(ms)); low = Math.min(low, g.scale); t += ms / 1000; } return low; }
const T60 = 1000 / 60, HZ30 = 1000 / 30;
/** fester Zufall, damit jeder Lauf dieselbe Bildfolge sieht */ const dice = () => { let n = 1; return () => (n = (n * 16807) % 2147483647) / 2147483647; };
/** iPhone 15 Pro in der Spielwelt */ const strong = () => { const g = new Governor(true, 'medium', 'medium'); g.min = 0.75; g.enter('world'); return g; };
/** fester Bildtakt ohne Ausgleich: 17 bis 33 ms Last zeigen sich immer als 33,3 ms */ const vsync = (g: Governor, full: number) => Math.ceil((full * (0.15 + 0.85 * g.scale ** 2)) / T60 - 1e-6) * T60;
function raster(g: Governor, full: number, sec: number) { let slow = 0, n = 0; for (let t = 0; t < sec; ) { const ms = vsync(g, full); if (g.frame(ms, 4) !== 'none') n++; t += ms / 1000; if (ms > 20) slow += ms / 1000; } return { slow, n }; }
describe('Qualitätsautomatik', () => {
  it('stuft Geräte plausibel ein', () => {
    const d = { touch: true, cores: 6, memory: 0, pixels: 1.3e6 };
    expect(guessTier({ ...d, gpu: 'Apple GPU' })).toBe('medium'); expect(guessTier({ ...d, gpu: 'ANGLE (Google, SwiftShader)' })).toBe('low');
    expect(guessTier({ ...d, touch: false, gpu: 'NVIDIA GeForce RTX 3060' })).toBe('high'); expect(guessTier({ ...d, gpu: 'Mali-G51' })).toBe('low');
  });
  it('senkt erst die Auflösung, dann die Stufe', () => { const g = new Governor(true, 'high'), r = run(g, 38, 25); expect(r[0]).toBe('scale'); expect(r).toContain('tier'); expect(g.tier).not.toBe('high'); });
  it('ändert bei fester Wahl nie die Stufe', () => {
    const g = new Governor(false, 'high'); expect(run(g, 40, 30)).not.toContain('tier'); expect(g.tier).toBe('high'); // die Senkung half nicht: volle Schärfe kehrt zurück
    const h = new Governor(false, 'high'); expect(gpu(h, 40, 30)).not.toContain('tier'); expect(h.scale).toBe(0.6); // hier hilft sie
  });
  it('pendelt nicht zwischen den Schwellen: ein kurzer Versuch, dann Ruhe', () => { const g = new Governor(true, 'medium'); expect(run(g, 19, 60).length).toBeLessThanOrEqual(4); expect(g.scale).toBe(1); expect(run(g, 19, 540).length).toBeLessThanOrEqual(12); expect(g.scale).toBe(1); expect(g.tier).toBe('medium'); });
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

  it('hält die Schärfe bei einzelnen Rucklern', () => {
    let next = 5; expect(play(new Governor(true, 'medium'), 120, (t) => { if (t < next) return T60; next += 1.3; return 120; })).toBe(1); // alle 1,3 s ein Hänger von 120 ms
    next = 5; expect(play(new Governor(true, 'medium'), 60, (t) => { if (t < next) return T60; next += 7; return 600; })).toBe(1);
  });
  it('hält die Schärfe bei der Boni-Wahl: drei Hänger kurz nacheinander', () => {
    const hits = [5, 5.12, 5.38, 5.9], seen = new Set<number>(); // gemessene Folge nach der Wahl: 120, 126, 128 und 52 ms
    expect(play(new Governor(true, 'medium'), 20, (t) => { const h = hits.find((x) => t >= x && !seen.has(x)); if (h) { seen.add(h); return h === 5.9 ? 52 : 125; } return T60; })).toBe(1);
  });
  it('hält die Schärfe bei einem Einbruch von ein bis zwei Sekunden, auch wiederholt', () => { for (const len of [1, 2]) expect(play(new Governor(true, 'medium'), 90, (t) => (t % 9 > 5 && t % 9 < 5 + len ? 45 : T60))).toBe(1); });
  it('senkt bei anhaltender Grafiklast in kleinen Schritten und hält dann still', () => {
    const g = new Governor(true, 'medium'); g.min = 0.75; expect(gpu(g, 24, 5)).toEqual([]); const r = gpu(g, 24, 15); expect(r.length).toBeGreaterThan(0); expect(r).not.toContain('tier'); expect(g.scale).toBeGreaterThanOrEqual(0.8); expect(g.scale).toBeLessThan(1);
    expect(gpu(g, 24, 600).length).toBeLessThan(20); expect(g.scale).toBeGreaterThanOrEqual(0.75); // höchstens seltene Versuche nach oben, kein Pendeln
  });
  it('gewinnt die volle Schärfe binnen acht Sekunden zurück, sobald Luft ist', () => { const g = new Governor(true, 'medium'); g.min = 0.75; gpu(g, 24, 25); expect(g.scale).toBeLessThan(1); g.onLevel(); gpu(g, 10, 3 + 8); expect(g.scale).toBe(1); });
  it('behält im 30-Hz-Takt die Schärfe, bei jeder Rechenzeit und Unruhe: kurze, immer seltenere Versuche, nie eine tiefere Stufe', () => {
    const rnd = dice(); for (const wob of [0, 1.5, 4, 6]) for (const cpu of [5, 10, 14, 15, 16, 20]) {
      const g = new Governor(true, 'medium', 'medium'); g.min = 0.75; g.enter('world'); let soft = 0, one = 0, longest = 0, n = 0;
      for (let i = 0, t = 0; t < 600; i++) { const m = i % 97 === 0 ? 66.7 : HZ30 + (rnd() * 2 - 1) * wob; g.frame(m, cpu); t += m / 1000; if (g.scale < 1) { if (!one) n++; soft += m / 1000; one += m / 1000; } else one = 0; longest = Math.max(longest, one); }
      expect(g.scale, `±${wob} ms, ${cpu} ms`).toBe(1); expect(longest).toBeLessThan(3); expect(n).toBeLessThanOrEqual(4); expect(soft).toBeLessThan(11); expect(g.onLevel()).toBe(false); expect(g.tier).toBe('medium');
    }
  });
  it('findet nach einem erfolglosen 30-Hz-Versuch bei leichterer Last wieder zu 60 Bildern', () => {
    // Kampf an der Grenze, Ruhe, dann mittlere Last; Stromsparmodus aus, dann mittlere Last; Last sinkt ohne schnelle Bilder dazwischen; Kartenwechsel
    let g = strong(); raster(g, 30, 20); expect(g.scale).toBe(1); raster(g, 10, 60); expect(raster(g, 20, 600).slow).toBeLessThan(20);
    g = strong(); play(g, 60, () => HZ30); play(g, 30, () => T60); expect(raster(g, 20, 300).slow).toBeLessThan(20);
    g = strong(); raster(g, 30, 20); expect(raster(g, 20, 600).slow).toBeLessThan(80);
    g = strong(); raster(g, 30, 20); g.onLevel(); expect(raster(g, 20, 300).slow).toBeLessThan(35);
  });
  it('pumpt nicht im Wechsel von Kampf und Ruhe und senkt nur in kleinen Schritten', () => {
    for (const [load, max] of [[18, 10], [20, 10], [24, 14], [30, 14]] as const) {
      const g = strong(); let last = 1, n = 0, down = 0; for (let t = 0; t < 300; ) { const ms = vsync(g, t % 30 < 6 ? load : 10); if (g.frame(ms, 4) === 'scale') { n++; down = Math.max(down, last - g.scale); last = g.scale; } t += ms / 1000; }
      expect(n, `${load} ms`).toBeLessThanOrEqual(max); expect(down).toBeLessThan(0.1); expect(g.onLevel()).toBe(false);
    }
  });
  it('erkennt Grafiklast, die wie ein 30-Hz-Takt aussieht, und findet die höchste flüssige Auflösung', () => {
    const h = new Governor(true, 'medium'); h.min = 0.5; let fast = 0; for (let t = 0; t < 60; t += 0.033) { const slow = 26 * (0.15 + 0.85 * h.scale ** 2) > 1000 / 60, ms = slow ? 1000 / 30 : 1000 / 60; h.frame(ms, 4); if (!slow) { fast++; h.frame(ms, 4); } }
    expect(fast).toBeGreaterThan(1300); expect(h.scale).toBeGreaterThanOrEqual(0.6); expect(h.tier).toBe('medium');
  });
  it('erholt sich im 30-Hz-Takt von einer früheren Senkung', () => { const g = new Governor(true, 'medium'); g.min = 0.75; gpu(g, 24, 25); expect(g.scale).toBeLessThan(1); play(g, 40, () => 1000 / 30); expect(g.scale).toBe(1); });
  it('kommt mit 120 Hz zurecht', () => { const g = new Governor(true, 'medium'); expect(play(g, 60, (_t, i) => (i % 90 === 0 ? 50 : 1000 / 120))).toBe(1); expect(g.tier).toBe('medium'); expect(gpu(new Governor(true, 'medium'), 14, 60, 1000 / 120)).toEqual([]); });
  it('lässt die Schärfe, wenn die eigene Rechenzeit bremst: nur kurze, immer seltenere Versuche, nie eine tiefere Stufe', () => {
    for (const [ms, cpu] of [[38, 34], [55, 48], [25, 21], [37, 34]] as const) {
      const h = strong(); let soft = 0; for (let s = 0; s < 600; s += ms / 1000) { h.frame(ms, cpu); if (h.scale < 1) soft += ms / 1000; }
      expect(soft, `${ms} ms`).toBeLessThan(20); expect(h.scale).toBe(1); expect(h.onLevel()).toBe(false); expect(h.tier).toBe('medium');
    }
    const h = strong(); gpu(h, 24, 25); expect(h.scale).toBeLessThan(1); play(h, 30, () => 40, () => 36); expect(h.scale).toBe(1); // auch eine frühere Senkung geht zurück
  });
  it('nimmt eine Senkung zurück, die nichts bringt, und versucht es immer seltener', () => {
    const g = new Governor(true, 'medium'); g.min = 0.75; let low = 0, n = 0; for (let t = 0; t < 600; t += 0.025) { if (g.frame(25, 5) === 'scale') n++; if (g.scale < 1) low += 0.025; } // Bremse außerhalb von Skript und Auflösung
    expect(g.scale).toBe(1); expect(low).toBeLessThan(45); expect(n).toBeLessThan(25); expect(g.tier).toBe('medium');
  });
  it('misst nicht bei offenem Fenster und beginnt danach neu', () => { const g = new Governor(true, 'medium'); play(g, 3, () => T60); for (let i = 0; i < 400; i++) { g.rest(2.5); g.frame(60); } expect(play(g, 5, () => 50)).toBe(1); });
  it('merkt sich die Stufe für den Kartenwechsel, statt mitten im Kampf umzubauen', () => {
    const g = new Governor(true, 'medium'); g.min = 0.9; const r = gpu(g, 31, 60); expect(r).not.toContain('tier'); expect(g.tier).toBe('medium'); expect(g.onLevel()).toBe(true); expect(g.tier).toBe('low'); expect(g.scale).toBe(1);
  });
  it('merkt nur belegte Senkungen und schließt aus dem leichten Menü nicht auf die Welt', () => {
    const g = strong(); gpu(g, 70, 30); expect(g.tier).toBe('low'); expect(g.sure).toBe(true); // weniger Pixel halfen, reichten aber nicht
    const h = strong(); play(h, 30, () => 45); expect(h.tier).toBe('low'); expect(h.sure).toBe(false); // Bremse unbekannt
    const m = new Governor(true, 'low', 'medium'); m.enter('menu'); play(m, 60, () => T60); expect(m.onLevel()).toBe(false); m.enter('world'); play(m, 20, () => T60); expect(m.onLevel()).toBe(true); expect(m.tier).toBe('medium');
  });
  it('bricht einen Versuch ab, sobald ein Fenster aufgeht: dahinter steht volle Schärfe', () => { const g = strong(); for (let i = 0; i < 400 && g.scale === 1; i++) g.frame(HZ30, 4); expect(g.scale).toBeLessThan(1); g.still(2.5); expect(g.scale).toBe(1); });
  it('führt Menü und Spielwelt getrennt: Im Menü steht volle Schärfe', () => { const g = new Governor(true, 'medium'); g.min = 0.75; g.enter('world'); gpu(g, 24, 25); const s = g.scale; expect(s).toBeLessThan(1); expect(g.enter('menu')).toBe(true); expect(g.scale).toBe(1); g.enter('world'); expect(g.scale).toBe(s); });
  it('zeichnet iPhones hoch und quer scharf genug', () => {
    const d = { gpu: 'Apple GPU', touch: true, cores: 4, memory: 0, pixels: 1.3e6, short: 393, dpr: 3 }; expect(guessPhone(d)).toBe('strong'); expect(guessPhone({ ...d, short: 390 })).toBe('sharp'); expect(guessPhone({ ...d, short: 414, dpr: 2 })).toBe('sharp');
    expect(guessPhone({ ...d, short: 834, dpr: 2 })).toBe('none'); expect(guessPhone({ ...d, gpu: 'Adreno (TM) 740' })).toBe('none'); expect(guessPhone({ ...d, touch: false })).toBe('none'); expect(topTier(d)).toBe('medium'); expect(topTier({ ...d, short: 834 })).toBe('high');
    for (const [w, h] of [[393, 800], [852, 393], [430, 932]] as const) { const p = pixelScale(w, h, 3, qualityFor('medium', 'strong'), 1); expect(p.ratio).toBe(2.25); expect(p.base * p.min).toBeGreaterThan(1.65); }
    for (const [w, h] of [[390, 800], [844, 390]] as const) { const p = pixelScale(w, h, 3, qualityFor('medium', 'sharp'), 1); expect(p.ratio).toBe(2); expect(p.base * p.min).toBe(1.5); }
    expect(pixelScale(414, 896, 2, qualityFor('medium', 'sharp'), 1).ratio).toBe(2); expect(qualityFor('low', 'strong')).toEqual(qualityFor('low')); for (const f of ['none', 'sharp', 'strong'] as const) for (const [w, h] of [[393, 800], [393, 660], [852, 393]] as const) { const [l, m, x] = (['low', 'medium', 'high'] as const).map((t) => pixelScale(w, h, 3, qualityFor(t, f), 1).ratio); expect(m).toBeGreaterThan(l!); expect(x, `Hoch auf ${f}`).toBeGreaterThan(m!); }
  });
  it('baut im Kampf nie die Welt um und legt die Bildziele selten neu an', () => {
    for (const [ms, cpu] of [[45, 4], [70, 4]] as const) { const g = strong(); g.busy = true; const out: string[] = []; for (let t = 0; t < 180; t += ms / 1000) { const r = g.frame(ms, cpu); if (r !== 'none') out.push(r); } expect(out).not.toContain('tier'); expect(out.length).toBeLessThan(16); expect(g.scale).toBe(1); expect(g.tier).toBe('medium'); g.busy = false; play(g, 40, () => ms); expect(g.tier).toBe('low'); }
    const h = strong(); h.busy = true; gpu(h, 70, 60); expect(h.tier).toBe('medium'); expect(h.onLevel()).toBe(true); expect(h.tier).toBe('low'); // sonst mit der nächsten Karte
    const k = strong(); gpu(k, 24, 25); const low = k.scale; expect(low).toBeLessThan(1); k.busy = true; k.onLevel(); gpu(k, 10, 3 + 8); expect(k.scale).toBe(low); gpu(k, 10, 60); expect(k.scale).toBe(1); // Schärfe kehrt auch im langen Kampf zurück
  });
});

/** Anzeige mit festem Takt: `load` = Arbeit je Bild in ms, ein ausgelassener Takt kostet nichts. `wake` = Schwankung des Weckens; Safari meldet ganze Millisekunden */
interface Show { fight?: (t: number) => boolean; whole?: boolean; wake?: number; cpu?: number; each?: (ms: number) => void }
class Screen {
  private k = 0; private free = 0; private rnd = dice(); private base = 0; private prev = NaN; constructor(readonly p: Pacer, public hz: number) {}
  run(sec: number, load: (t: number) => number, o: Show = {}) {
    const T = 1000 / this.hz, gaps: number[] = [], steps: number[] = []; let switches = 0, was = this.p.every, first = NaN, end = NaN; const from = this.k;
    while ((this.k - from) * T < sec * 1000) {
      const t = ((this.k - from) * T) / 1000, real = this.base + this.k * T, now = real + this.rnd() * (o.wake ?? 0), dt = this.p.step(o.whole ? Math.round(now) : now, o.cpu ?? 3, o.fight?.(t)); if (this.p.every !== was) { switches++; was = this.p.every; }
      if (dt) { if (Number.isNaN(first)) first = now; else steps.push(dt * 1000); end = now; if (!Number.isNaN(this.prev)) { gaps.push(real - this.prev); o.each?.(real - this.prev); } this.prev = real; this.free = Math.max(this.free, real) + load(t); }
      do this.k++; while (this.base + this.k * T < this.free - T * 1.0001);
    }
    const share = (ms: number) => gaps.filter((g) => Math.abs(g - ms) < 0.5).length / gaps.length; return { gaps, steps, switches, share, drift: steps.reduce((a, b) => a + b, 0) - (end - first) };
  }
  /** Die Anzeige wechselt ihren Takt */ change(hz: number) { this.base += (this.k * 1000) / this.hz; this.k = 0; this.hz = hz; }
}
const T120 = 1000 / 120;
describe('Bildtakt', () => {
  it('erkennt den Takt der Anzeige, auch wenn Bilder ausfallen und Safari nur ganze Millisekunden meldet', () => {
    for (const hz of [30, 60, 80, 90, 120, 144]) for (const load of [3, 9, 14]) for (const wake of [0, 1.5]) { const s = new Screen(new Pacer(), hz); s.run(5, () => load, { whole: true, wake }); expect(s.p.tick, `${hz} Hz, ${load} ms`).toBeCloseTo(1000 / hz, 5); }
  });
  it('lässt nichts aus, solange der volle Takt hält', () => {
    for (const hz of [30, 60, 90, 120]) { const r = new Screen(new Pacer(), hz).run(120, () => 5, { whole: true, wake: 1.5 }); expect(r.switches).toBe(0); expect(r.share(1000 / hz)).toBe(1); }
    let next = 5; const r = new Screen(new Pacer(), 120).run(120, (t) => { if (t < next) return 5; next += 1.3; return 90; }); expect(r.switches).toBe(0); // einzelne Hänger
  });
  it('zeichnet gleichmäßig 60 statt zwischen 60 und 120 zu schwanken, und versucht es immer seltener', () => {
    for (const load of [9, 10, 12, 14, 16]) { const s = new Screen(new Pacer(), 120), a = s.run(3, () => load, { whole: true }); expect(s.p.every, `${load} ms`).toBe(2); expect(a.switches).toBe(1); const b = s.run(600, () => load, { whole: true }); expect(b.share(T120 * 2)).toBeGreaterThan(0.985); expect(b.switches).toBeLessThanOrEqual(10); }
  });
  it('teilt 60 und 90 Hz nie, 144 und 240 Hz nur bis über 60 Bilder', () => {
    for (const hz of [60, 90]) { const s = new Screen(new Pacer(), hz); s.run(60, () => 20); expect(s.p.every).toBe(1); } let s = new Screen(new Pacer(), 144); s.run(5, () => 9); expect(s.p.every).toBe(2);
    s = new Screen(new Pacer(), 240); s.run(5, () => 6); expect(s.p.every).toBe(2); s = new Screen(new Pacer(), 240); s.run(8, () => 14); expect(s.p.every).toBe(4);
  });
  it('kehrt nach dem Kampf zu 120 zurück, nie mittendrin, und nimmt beim dritten Kampf gleich den ruhigen Takt', () => {
    const s = new Screen(new Pacer(), 120); for (let n = 0; n < 4; n++) {
      const f = s.run(60, () => 12, { fight: () => true }); expect(f.switches).toBe(1); expect(s.p.every).toBe(2); if (n >= 2) expect(f.share(T120 * 2)).toBeGreaterThan(0.999); else expect(f.share(T120 * 2)).toBeGreaterThan(0.95);
      const c = s.run(170, () => 5); expect(c.switches).toBe(1); expect(s.p.every).toBe(1);
    }
    s.run(60, () => 12, { fight: () => true }); s.p.onLevel(); expect(s.p.every).toBe(1);
  });
  it('gibt der Ruhe auch nach vielen Kämpfen gleich wieder den vollen Takt', () => {
    for (const [calm, fight] of [[30, 30], [45, 25], [20, 40]] as const) { const s = new Screen(new Pacer(), 120); for (let n = 0; n < 20; n++) { const c = s.run(calm, () => 4, { whole: true }); expect(c.share(T120), `Ruhe ${n + 1}`).toBeGreaterThan(0.9); s.run(fight, () => 11, { whole: true, fight: () => true }); } }
    const s = new Screen(new Pacer(), 120); let tries = 0; for (let n = 0; n < 20; n++) { tries += s.run(30, () => 10, { whole: true }).switches; s.run(30, () => 12, { whole: true, fight: () => true }); } expect(tries).toBeLessThan(24); // auch die Ruhe zu schwer: Die Versuche werden trotzdem selten
  });
  it('zeichnet mit wenig Last auf keiner Anzeige langsamer, als sie kann', () => { for (const hz of [40, 48, 50, 60, 72, 75, 80, 85, 90, 100, 110, 120, 144, 160, 165, 170]) { const s = new Screen(new Pacer(), hz); s.run(10, () => 2, { whole: true, wake: 1 }); expect(s.run(30, () => 2, { whole: true, wake: 1 }).share(1000 / hz), `${hz} Hz`).toBeGreaterThan(0.98); } });
  it('bleibt im ruhigen Takt, wenn schon die eigene Rechenzeit nicht in den vollen passt', () => { const s = new Screen(new Pacer(), 120), r = s.run(300, () => 10, { cpu: 9 }); expect(r.switches).toBe(1); });
  it('zeichnet im Stromsparmodus jeden der 30 Takte und schont das Gerät danach noch eine Minute', () => {
    const s = new Screen(new Pacer(), 120); s.run(10, () => 5); s.change(30); expect(s.run(30, () => 5).share(1000 / 30)).toBeGreaterThan(0.99); expect(s.p.tick).toBeCloseTo(1000 / 30, 5); s.change(120); s.run(2, () => 5); expect(s.p.tick).toBeCloseTo(T120, 5); expect(s.run(50, () => 5).share(T120 * 2)).toBeGreaterThan(0.99); s.run(12, () => 5); expect(s.run(60, () => 5).share(T120)).toBe(1);
  });
  it('übersteht Wärme-Drosselung: Last wächst über das Budget, die Anzeige fällt auf 60 und kommt wieder', () => {
    const s = new Screen(new Pacer(), 120), r = s.run(300, (t) => 5 + t / 30, { whole: true }); expect(r.switches).toBeLessThanOrEqual(9); expect(r.share(T120) + r.share(T120 * 2)).toBeGreaterThan(0.99); s.change(60); const h = s.run(60, () => 13); expect(h.share(1000 / 60)).toBeGreaterThan(0.99); expect(s.p.every).toBe(1);
    s.change(120); const b = s.run(400, () => 5); expect(s.p.every).toBe(1); expect(b.switches).toBeLessThanOrEqual(2);
  });
  it('hält Zeit und Schrittweite bei 60, 90 und 120 gleich: keine verlorene Zeit, ruhige Schritte trotz unruhigen Weckens', () => {
    for (const hz of [60, 90, 120]) { const T = 1000 / hz, s = new Screen(new Pacer(), hz); s.run(3, () => 5, { whole: true }); const r = s.run(60, () => 5, { whole: true, wake: 3 }); expect(Math.abs(r.drift)).toBeLessThan(T * 1.5); expect(Math.max(...r.steps.map((x) => Math.abs(x - T)))).toBeLessThan(0.75); }
    const s = new Screen(new Pacer(), 107); expect(Math.abs(s.run(60, () => 4).drift)).toBeLessThan(15); // unbekannter Takt: Die Zeit stimmt trotzdem
  });
  it('kämpft auf dem Telefon mit gleichmäßig 60 und ist davor und danach sofort wieder bei 120; 60-Hz-Anzeigen bleiben bei 60', () => {
    const count = (hz: number, thrifty: boolean) => { const p = new Pacer(), n = [0, 0, 0]; p.thrifty = thrifty; for (let i = 0; i < 30 * hz; i++) { const s = i / hz; if (p.step((i * 1000) / hz, 4, s >= 10 && s < 20) > 0) n[Math.floor(s / 10)]!++; } return n; };
    const [before, fight, after] = count(120, true) as [number, number, number]; expect(before).toBeGreaterThan(1150); expect(fight).toBeGreaterThan(590); expect(fight).toBeLessThan(612); expect(after).toBeGreaterThan(1190); expect(count(120, false)[1]).toBeGreaterThan(1190); expect(count(60, true)).toEqual(count(60, false));
  });
  it('überspringt Pausen ohne Sprung', () => { const p = new Pacer(); for (let t = 0; t < 2000; t += T120) p.step(t); expect(p.step(9000)).toBe(0.1); expect(p.step(9000 + T120)).toBeLessThan(0.02); });
  it('senkt auf 120 Hz erst den Takt, die Schärfe nur, wenn auch 60 nicht zu halten sind', () => {
    let g = strong(), s = new Screen(new Pacer(), 120); s.run(120, () => 14, { each: (ms) => g.frame(ms, 4) }); expect(g.scale).toBe(1); expect(s.p.every).toBe(2);
    g = strong(); s = new Screen(new Pacer(), 120); let low = 1; const r = s.run(120, () => 24 * (0.15 + 0.85 * g.scale ** 2), { each: (ms) => { g.frame(ms, 4); low = Math.min(low, g.scale); } }); expect(low).toBeLessThan(1); expect(g.tier).toBe('medium'); expect(120e3 / r.gaps.length).toBeLessThan(21.5); // ohne Senkung wären es 24 ms
  });
});

/**
 * Takt und Schärfe zusammen, wie auf dem iPhone: `gpu` = Arbeit der Grafikeinheit in ms bei voller Schärfe. `waits`: Safari hält das Skript an, bis sie nachkommt; das Warten steckt dann in der
 * gemeldeten Rechenzeit. Kampf von Sekunde 30 bis 60. Liefert die Bilder je Sekunde in Abschnitten von 15 s.
 */
function phone(o: { hz?: (t: number) => number; gpu: (t: number) => number; waits?: boolean }, secs = 240) {
  const p = new Pacer(), g = strong(), fps: number[] = []; g.cool = 0.875; p.onLevel(); let now = 0, done = 0, spent = 6, last = 0, free = 0, n = 0, mark = 0, changes = 0;
  while (now < secs * 1000) {
    const t = now / 1000, T = 1000 / (o.hz?.(t) ?? 120), fight = t > 30 && t < 60; now += T; if (now < free || (!o.waits && done > now + 0.1 * T)) continue;
    if (p.step(Math.round(now), spent, fight) > 0) { g.busy = fight; if (g.frame(now - last, spent) === 'scale') changes++; last = now; n++; const cost = o.gpu(t) * (0.15 + 0.85 * g.scale ** 2); done = now + cost; spent = 6 + (o.waits ? Math.max(0, cost - T) : 0); free = now + spent; }
    if (now - mark > 15e3) { fps.push(n / ((now - mark) / 1000)); n = 0; mark = now; }
  }
  return { fps, g, p, changes };
}
describe('Wilder Kampf auf dem iPhone', () => {
  const wild = (after: number) => (t: number) => (t < 30 ? 6 : t < 60 ? 40 : after);
  it('klemmt danach nicht bei 24 bis 40 Bildern, auch wenn Safari das Warten als Rechenzeit meldet', () => {
    for (const waits of [false, true]) for (const after of [14, 18, 20, 24]) { const r = phone({ gpu: wild(after), waits }); expect(Math.min(...r.fps.slice(5)), `${after} ms, wartet ${waits}`).toBeGreaterThan(53); expect(r.changes).toBeLessThan(20); expect(r.g.tier).toBe('medium'); }
  });
  it('findet auch zurück, wenn die Anzeige im Kampf auf 60 fällt', () => { for (const waits of [false, true]) { const r = phone({ gpu: wild(20), waits, hz: (t) => (t > 45 ? 60 : 120) }); expect(Math.min(...r.fps.slice(5))).toBeGreaterThan(55); } });
  it('kehrt bei leichter Last zu 120 Bildern und voller Schärfe zurück', () => { const r = phone({ gpu: wild(6) }); expect(Math.min(...r.fps.slice(6))).toBeGreaterThan(115); expect(r.g.scale).toBe(1); });
  it('zeichnet sparsamer, solange das System auf 30 bremst, danach eine Minute mit 60 und wieder voll', () => {
    const r = phone({ gpu: (t) => (t > 30 && t < 60 ? 14 : 6), hz: (t) => (t > 50 && t < 150 ? 30 : 120) }, 300); expect(r.fps[6]).toBeCloseTo(30, 0); expect(r.fps[11]).toBeCloseTo(60, -1); expect(r.fps.at(-1)).toBeGreaterThan(115); expect(r.g.scale).toBe(1);
    const h = strong(); h.cool = 0.875; play(h, 60, () => HZ30); expect(h.held).toBe(true); expect(h.scale).toBe(0.875); h.enter('menu'); expect(h.scale).toBe(1);
  });
  it('zeichnet auf Wunsch und hinter Fenstern 60 Bilder und danach gleich wieder 120', () => {
    const s = new Screen(new Pacer(), 120); s.p.saving = true; s.run(3, () => 5); expect(s.run(20, () => 5).share(T120 * 2)).toBeGreaterThan(0.99); s.p.saving = false; s.run(1, () => 5); expect(s.run(10, () => 5).share(T120)).toBe(1);
    const p = new Pacer(); let n = 0; for (let i = 0; i < 1200; i++) if (p.step(i * T120, 3, false, i >= 240) && i >= 240) n++; expect(n).toBeGreaterThan(470); expect(n).toBeLessThan(490);
    const q = new Pacer(); q.saving = true; for (let i = 0, k = 0; i < 600; i++) { if (q.step(i * T60)) k++; if (i === 599) expect(k).toBe(600); } // 60-Hz-Anzeigen bleiben bei 60
  });
});
it('zeichnet jede Stufe über die Nachbearbeitung: Die Leinwand selbst hat keine Tiefe', () => { for (const t of ['low', 'medium', 'high'] as const) for (const p of ['none', 'sharp', 'strong'] as const) expect(qualityFor(t, p).postfx).toBe(true); });
