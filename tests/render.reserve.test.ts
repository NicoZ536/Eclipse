/** Bildtakt auf dem Telefon: 120 nur mit Reserve, sonst gleichmäßig 60 bis zur nächsten Karte (pacing.ts, reserve.ts) */
import { describe, expect, it } from 'vitest';
import { Pacer } from '../src/render/pacing';

interface Load { cpu: number; gpu: number }
/** Anzeige mit `hz`; `load` liefert Rechen- und Grafikzeit je Sekunde. Gekämpft wird in jeder zweiten halben Minute. Ergebnis: Bilder je Sekunde */
function run(p: Pacer, secs: number, load: (t: number, fight: boolean) => Load, hz: number | ((t: number) => number) = 120) {
  const fps = new Array<number>(secs).fill(0); let now = clock, cpu = 3, last = -1; const end = clock + secs * 1000;
  while (now < end) {
    const t = (now - clock) / 1000, T = 1000 / (typeof hz === 'number' ? hz : hz(t)), fight = t % 60 >= 30, l = load(t, fight); if (p.step(now, cpu, fight) > 0) { fps[Math.min(secs - 1, Math.floor(t))]!++; cpu = l.cpu; if (p.asks && Math.floor(t) !== last) { last = Math.floor(t); p.drawn(l.gpu, fight, fight ? 90 : 45); } }
    now += Math.max(T, Math.ceil(Math.max(l.cpu, l.gpu) / T - 1e-6) * T); // was länger dauert, verpasst Takte
  }
  clock = now; return fps;
}
let clock = 0;
const phone = () => { clock = 0; const p = new Pacer(); p.steady = true; p.onLevel(true); return p; };
/** Wechsel des Takts, je Sekunde gezählt; die Sekunde des Übergangs selbst zählt nicht doppelt */ const swings = (l: number[]) => { let n = 0, was = 120; for (const f of l) { const is = f > 100 ? 120 : f < 75 ? 60 : was; if (is !== was) n++; was = is; } return n; };
const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length, easy = (): Load => ({ cpu: 3, gpu: 4 });

describe('Reserve für 120 Bilder', () => {
  it('bleibt mit genug Reserve durchgehend bei 120, auch im schweren Gefecht', () => { const p = phone(), f = run(p, 600, (_t, fight) => (fight ? { cpu: 4, gpu: 5.5 } : { cpu: 2, gpu: 3 })); expect(Math.min(...f.slice(2))).toBeGreaterThan(115); expect(p.settled).toBe(false); });
  it('läuft bei zu wenig Reserve bis zum Ende der Mission gleichmäßig mit 60: ein Wechsel, kein Hin und Her', () => {
    for (const hard of [{ cpu: 5, gpu: 4 }, { cpu: 3, gpu: 7 }, { cpu: 4, gpu: 11 }, { cpu: 10, gpu: 5 }]) { const p = phone(), f = run(p, 300, (_t, fight) => (fight ? hard : easy())); expect(mean(f.slice(5, 29)), JSON.stringify(hard)).toBeGreaterThan(115); expect(p.settled).toBe(true); expect(swings(f), JSON.stringify(hard)).toBe(1); expect(mean(f.slice(45)), JSON.stringify(hard)).toBeCloseTo(60, 0); }
  });
  it('übersieht eine kurze Spitze', () => { const p = phone(), f = run(p, 200, (t) => (t > 40 && t < 43 ? { cpu: 6, gpu: 7 } : easy())); expect(p.settled).toBe(false); expect(Math.min(...f.slice(2))).toBeGreaterThan(115); });
  it('geht bei Erwärmung auf 60, ehe ein Bild den Takt verfehlt', () => {
    const p = phone(); let late = 0; const f = run(p, 900, (t) => { const gpu = 3.5 + Math.max(0, t - 200) * 0.006; if (!p.settled && gpu > 1000 / 120) late++; return { cpu: 3, gpu }; }); expect(p.settled).toBe(true); expect(late).toBe(0); expect(swings(f)).toBe(1); expect(mean(f.slice(700))).toBeCloseTo(60, 0);
    const q = phone(); run(q, 900, (_t, fight) => (fight ? { cpu: 3, gpu: 5.5 } : { cpu: 3, gpu: 3 })); expect(q.settled, 'ein schwererer Kampf ist keine Erwärmung').toBe(false);
  });
  it('kehrt nur mit der nächsten Karte zurück: Zuflucht mit 120, die nächste Mission gleich mit 60, danach ein neuer Versuch', () => {
    const p = phone(), hard = (_t: number, fight: boolean): Load => (fight ? { cpu: 3, gpu: 7.5 } : easy()); run(p, 90, hard); expect(p.settled).toBe(true); expect(mean(run(p, 60, easy).slice(3))).toBeCloseTo(60, 0);
    p.onLevel(false); expect(mean(run(p, 20, easy).slice(3))).toBeGreaterThan(115); p.onLevel(true); expect(swings([60, ...run(p, 90, easy).slice(1)])).toBe(1); expect(p.settled).toBe(true);
    p.onLevel(false); p.onLevel(true); expect(p.settled).toBe(false); run(p, 90, easy); p.onLevel(true); expect(p.settled, 'hielt es, bleibt es dabei').toBe(false);
  });
  it('bleibt bei 60, wenn das System zwischendurch bremst, und zeichnet dessen 30 mit', () => { const p = phone(), f = run(p, 200, easy, (t) => (t > 50 && t < 100 ? 30 : 120)); expect(mean(f.slice(60, 95))).toBeCloseTo(30, 0); expect(mean(f.slice(110))).toBeCloseTo(60, 0); });
  it('stellt den Wunsch des Spielers voran: „60“ immer 60, „So hoch wie möglich“ ohne Vorsorge', () => {
    const p = phone(); p.saving = true; expect(mean(run(p, 60, easy).slice(3))).toBeCloseTo(60, 0); expect(p.asks).toBe(false); const q = phone(); q.steady = false; run(q, 120, () => ({ cpu: 5, gpu: 7 })); expect(q.every).toBe(1);
  });
  it('misst auf 60-Hz-Anzeigen nichts und ändert dort nichts', () => { const p = phone(), f = run(p, 60, () => ({ cpu: 9, gpu: 14 }), 60); expect(p.asks).toBe(false); expect(p.settled).toBe(false); expect(mean(f.slice(2))).toBeCloseTo(60, 0); });
});
