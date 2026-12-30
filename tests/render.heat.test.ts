/** Zwanzig Minuten auf einem Telefon, das dabei warm wird: Taktgeber und Schärferegler zusammen (pacing.ts, quality.ts). Das Wärmemodell ist gerechnet, nicht gemessen; es zeigt, wie sich die Regler verhalten. */
import { describe, expect, it } from 'vitest';
import { Pacer } from '../src/render/pacing';
import { Governor } from '../src/render/quality';

interface Out { /** Sekunden mit weniger als 55 Bildern */ rough: number; /** längste Folge davon */ worst: number; /** Änderungen der Schärfe */ changes: number; /** mittlerer Faktor */ scale: number; takt: number }
/**
 * `calm`, `fight`: Grafikzeit in ms bei vollem Takt des kalten Geräts; `slow`: So viel langsamer rechnet die Grafikeinheit nach zehn Minuten; `hz`: Anzeige.
 * Zwei Drittel der Zeit hängen an den Bildpunkten, der Rest an Eckpunkten und festen Durchgängen. Was nicht fertig wird, erscheint mit dem nächsten Takt.
 */
export function heat({ calm, fight, slow = 1.35, hz = 60, cpu = 5, span = 60, seed = 7 }: { calm: number; fight: number; slow?: number; hz?: number; cpu?: number; span?: number; seed?: number }, secs = 1200): Out {
  const p = new Pacer(), g = new Governor(true, 'medium', 'medium'); p.steady = true; p.onLevel(true); g.min = 0.75; g.cool = 0.875; g.enter('world'); const T = 1000 / hz, fps = new Array<number>(secs + 2).fill(0); let now = 0, last = 0, changes = 0, sum = 0, n = 0, probe = 0;
  const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 0.12;
  while (now < secs * 1000) {
    const t = now / 1000, busy = t % span > span / 2, warm = 1 + (slow - 1) * Math.min(1, t / 600), gpu = (busy ? fight : calm) * warm * (1 / 3 + (2 / 3) * g.scale ** 2) * (1 + noise());
    let took = T; if (p.step(now, cpu, busy) > 0) { g.busy = busy; const was = g.scale; g.frame(now - last, cpu); last = now; if (g.scale !== was) changes++; fps[Math.floor(t)]!++; sum += g.scale; n++; if (p.asks && t - probe >= 1) { probe = t; p.drawn(gpu, busy, busy ? 90 : 45); } took = Math.max(T, Math.ceil(gpu / T - 1e-6) * T); }
    now += took;
  }
  let run = 0, worst = 0, rough = 0; for (const f of fps.slice(0, secs)) { run = f < 55 ? run + 1 : 0; rough += +(f < 55); worst = Math.max(worst, run); } return { rough, worst, changes, scale: sum / n, takt: Math.min(...fps.slice(5, secs)) };
}
/** Mittel über drei Kampflängen und drei Zufallsfolgen */
const mean = (o: Parameters<typeof heat>[0]) => { const l = [40, 60, 150].flatMap((span) => [7, 99, 1234].map((seed) => heat({ ...o, span, seed }))), m = (k: keyof Out) => l.reduce((a, x) => a + x[k], 0) / l.length; return { rough: m('rough'), worst: m('worst'), changes: m('changes'), scale: m('scale') }; };
describe('Zwanzig Minuten Dauerlast', () => {
  it('lässt mit genug Luft alles, wie es ist', () => { for (const hz of [60, 120]) expect(mean({ calm: 6, fight: 10, hz })).toEqual({ rough: 0, worst: 0, changes: 0, scale: 1 }); });
  /* Der alte Regler vergaß nach jedem Kampf alles: rough war 95, 129, 399, 160, 173 bei 60 Hz und 86, 144, 310, 179, 177 bei 120 */
  it('findet im warmen Gerät schnell zu flüssigen Kämpfen, ohne die Ruhe unscharf zu machen', () => {
    for (const [calm, fight, rough] of [[7, 13, 60], [8, 14, 80], [8, 15, 200], [9, 16, 90], [13, 14.5, 110]] as const) for (const hz of [60, 120]) { const r = mean({ calm, fight, hz }), name = `${calm}/${fight} ms, ${hz} Hz: ${JSON.stringify(r)}`; expect(r.rough, name).toBeLessThan(rough); expect(r.scale, name).toBeGreaterThan(0.88); expect(r.changes, name).toBeLessThan(72); }
  });
  it('ist im zweiten schweren Kampf nach einer Sekunde flüssig, danach wieder scharf', () => {
    const g = new Governor(true, 'medium', 'medium'); g.min = 0.75; g.enter('world'); const T = 1000 / 60, play = (secs: number, busy: boolean, full: number) => { let late = 0; g.busy = busy; for (let t = 0; t < secs; ) { const ms = Math.ceil((full * (1 / 3 + (2 / 3) * g.scale ** 2)) / T - 1e-6) * T; g.frame(ms, 4); t += ms / 1000; if (ms > 20) late += ms / 1000; } return late; };
    play(10, false, 9); expect(play(30, true, 19)).toBeGreaterThan(4); const low = g.scale; expect(low).toBeLessThan(1); play(15, false, 9); expect(g.scale).toBe(1); expect(play(30, true, 19)).toBeLessThan(2.6); expect(g.scale).toBe(low); play(15, false, 9); expect(g.scale).toBe(1);
    g.onLevel(); play(10, false, 9); expect(play(30, true, 19), 'eine neue Karte beginnt ohne Vorurteil').toBeGreaterThan(4);
  });
});
