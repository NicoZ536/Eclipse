import { describe, expect, it } from 'vitest';
import { Governor, guessPhone, guessTier, pixelScale, qualityFor, topTier } from '../src/render/quality';
const run = (g: Governor, ms: number, sec: number) => { const out: string[] = []; for (let t = 0; t < sec; t += ms / 1000) { const r = g.frame(ms); if (r !== 'none') out.push(r); } return out; };
/** Grafiklast: `full` ms bei voller Auflösung, sinkt mit der Pixelzahl; der Bildschirm zeigt nur ganze Takte, im Mittel stimmt die Rate. Liefert die Änderungen */
function gpu(g: Governor, full: number, sec: number, tick = 1000 / 60, cpu = 4): string[] {
  const out: string[] = []; let debt = 0; for (let t = 0; t < sec; ) { const need = Math.max(tick, full * (0.15 + 0.85 * g.scale ** 2), cpu) + debt, ms = Math.max(1, Math.round(need / tick)) * tick; debt = need - ms; const r = g.frame(ms, cpu); if (r !== 'none') out.push(r); t += ms / 1000; } return out;
}
/** Bildfolge mit eigener Dauer je Zeitpunkt; meldet den kleinsten Faktor */
function play(g: Governor, sec: number, at: (t: number, i: number) => number, cpu: (ms: number) => number = () => 4): number { let low = g.scale; for (let t = 0, i = 0; t < sec; i++) { const ms = at(t, i); g.frame(ms, cpu(ms)); low = Math.min(low, g.scale); t += ms / 1000; } return low; }
const T60 = 1000 / 60;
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
  it('behält im 30-Hz-Takt die Schärfe, auch mit Unruhe: nur ein Versuch von höchstens drei Sekunden', () => {
    for (const ms of [() => 1000 / 30, (i: number) => (i % 23 === 0 ? 66.7 : 33.3 + Math.sin(i * 7.7) * 1.5)]) { const g = new Governor(true, 'medium'); g.min = 0.75; let soft = 0; for (let i = 0, t = 0; t < 600; i++) { const m = ms(i); g.frame(m, 5); t += m / 1000; if (g.scale < 1) soft += m / 1000; } expect(g.scale).toBe(1); expect(soft).toBeLessThan(3); expect(g.tier).toBe('medium'); }
  });
  it('erkennt Grafiklast, die wie ein 30-Hz-Takt aussieht, und findet die höchste flüssige Auflösung', () => {
    const h = new Governor(true, 'medium'); h.min = 0.5; let fast = 0; for (let t = 0; t < 60; t += 0.033) { const slow = 26 * (0.15 + 0.85 * h.scale ** 2) > 1000 / 60, ms = slow ? 1000 / 30 : 1000 / 60; h.frame(ms, 4); if (!slow) { fast++; h.frame(ms, 4); } }
    expect(fast).toBeGreaterThan(1300); expect(h.scale).toBeGreaterThanOrEqual(0.6); expect(h.tier).toBe('medium');
  });
  it('erholt sich im 30-Hz-Takt von einer früheren Senkung', () => { const g = new Governor(true, 'medium'); g.min = 0.75; gpu(g, 24, 25); expect(g.scale).toBeLessThan(1); play(g, 40, () => 1000 / 30); expect(g.scale).toBe(1); });
  it('kommt mit 120 Hz zurecht', () => { const g = new Governor(true, 'medium'); expect(play(g, 60, (_t, i) => (i % 90 === 0 ? 50 : 1000 / 120))).toBe(1); expect(g.tier).toBe('medium'); expect(gpu(new Governor(true, 'medium'), 14, 60, 1000 / 120)).toEqual([]); });
  it('senkt nicht, wenn die eigene Rechenzeit bremst', () => { const g = new Governor(true, 'medium'); expect(play(g, 120, () => 33.4 + Math.random() * 8, (ms) => ms - 3)).toBe(1); expect(g.tier).toBe('medium'); });
  it('nimmt eine Senkung zurück, die nichts bringt, und versucht es immer seltener', () => {
    const g = new Governor(true, 'medium'); g.min = 0.75; let low = 0, n = 0; for (let t = 0; t < 600; t += 0.025) { if (g.frame(25, 5) === 'scale') n++; if (g.scale < 1) low += 0.025; } // Bremse außerhalb von Skript und Auflösung
    expect(g.scale).toBe(1); expect(low).toBeLessThan(45); expect(n).toBeLessThan(25); expect(g.tier).toBe('medium');
  });
  it('misst nicht bei offenem Fenster und beginnt danach neu', () => { const g = new Governor(true, 'medium'); play(g, 3, () => T60); for (let i = 0; i < 400; i++) { g.rest(2.5); g.frame(60); } expect(play(g, 5, () => 50)).toBe(1); });
  it('merkt sich die Stufe für den Kartenwechsel, statt mitten im Kampf umzubauen', () => {
    const g = new Governor(true, 'medium'); g.min = 0.9; const r = gpu(g, 31, 60); expect(r).not.toContain('tier'); expect(g.tier).toBe('medium'); expect(g.onLevel()).toBe(true); expect(g.tier).toBe('low'); expect(g.scale).toBe(1);
  });
  it('führt Menü und Spielwelt getrennt: Im Menü steht volle Schärfe', () => { const g = new Governor(true, 'medium'); g.min = 0.75; g.enter('world'); gpu(g, 24, 25); const s = g.scale; expect(s).toBeLessThan(1); expect(g.enter('menu')).toBe(true); expect(g.scale).toBe(1); g.enter('world'); expect(g.scale).toBe(s); });
  it('zeichnet iPhones hoch und quer scharf genug', () => {
    const d = { gpu: 'Apple GPU', touch: true, cores: 4, memory: 0, pixels: 1.3e6, short: 393, dpr: 3 }; expect(guessPhone(d)).toBe('strong'); expect(guessPhone({ ...d, short: 390 })).toBe('sharp'); expect(guessPhone({ ...d, short: 414, dpr: 2 })).toBe('sharp');
    expect(guessPhone({ ...d, short: 834, dpr: 2 })).toBe('none'); expect(guessPhone({ ...d, gpu: 'Adreno (TM) 740' })).toBe('none'); expect(guessPhone({ ...d, touch: false })).toBe('none'); expect(topTier(d)).toBe('medium'); expect(topTier({ ...d, short: 834 })).toBe('high');
    for (const [w, h] of [[393, 800], [852, 393], [430, 932]] as const) { const p = pixelScale(w, h, 3, qualityFor('medium', 'strong'), 1); expect(p.ratio).toBe(2.25); expect(p.base * p.min).toBeGreaterThan(1.65); }
    for (const [w, h] of [[390, 800], [844, 390]] as const) { const p = pixelScale(w, h, 3, qualityFor('medium', 'sharp'), 1); expect(p.ratio).toBe(2); expect(p.base * p.min).toBe(1.5); }
    expect(pixelScale(414, 896, 2, qualityFor('medium', 'sharp'), 1).ratio).toBe(2); expect(qualityFor('low', 'strong')).toEqual(qualityFor('low')); expect(qualityFor('high', 'strong')).toEqual(qualityFor('high'));
  });
});
