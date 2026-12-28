import { describe, expect, it, vi } from 'vitest';
import '../src/sim/content';
import type { MapSpec } from '../src/contracts/sim';
import { chart } from '../src/app/chart';
import { Charts, type ChartsAhead, type ChartWorker } from '../src/app/charts';

const spec = (o: Partial<MapSpec> = {}): MapSpec => ({ regionId: 'woods', seed: 5, difficulty: 'wanderer', buildings: { smithy: 1, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 }, ...o });
/** Helfer von Hand: rechnet erst auf Zuruf, Ergebnis wie nach dem Verschicken */
function rig() {
  const made: (ChartWorker & { got: MapSpec[]; over: boolean; run(): void })[] = [];
  const spawn = () => { const w = { got: [] as MapSpec[], over: false, onmessage: null, onerror: null, postMessage(s: MapSpec | ChartsAhead) { w.got.push(structuredClone(s) as MapSpec); }, terminate() { w.over = true; }, run() { w.onmessage?.({ data: structuredClone(chart(w.got[w.got.length - 1]!)) }); } } as (typeof made)[number]; made.push(w); return w; };
  return { made, charts: new Charts(spawn) };
}
describe('Karten im Voraus', () => {
  it('liefert dieselbe Karte samt Wegenetz wie der eigene Bau, unabhängig vom Schwierigkeitsgrad', () => {
    const { made, charts } = rig(); charts.plan([spec()]); made[0]!.run(); expect(charts.seed('woods')).toBe(5);
    expect(charts.take(spec({ difficulty: 'eclipse' }))).toEqual(chart(spec({ difficulty: 'nightmare' }))); expect(charts.take(spec())).toBeNull();
  });
  it('arbeitet der Reihe nach und gibt den Helfer danach frei', () => {
    const { made, charts } = rig(); charts.plan([spec(), spec({ regionId: 'citadel', seed: 9 })]); const w = made[0]!; expect(w.got.map((s) => s.regionId)).toEqual(['woods']); w.run(); expect(w.over).toBe(false); w.run(); expect(w.got.map((s) => s.regionId)).toEqual(['woods', 'citadel']); expect(w.over).toBe(true); expect(made.length).toBe(1);
    charts.plan([spec({ seed: charts.seed('woods') })]); expect(made.length).toBe(1); // liegt schon bereit
  });
  it('gibt die Zuflucht mehrfach aus, jedes Mal als eigene Fassung und nur im jetzigen Ausbau', () => {
    const { made, charts } = rig(), hub = spec({ regionId: 'hub', seed: 7 }), grown = { ...hub, buildings: { ...hub.buildings, smithy: 3 } }; charts.plan([hub]); made[0]!.run();
    const a = charts.take(hub)!, b = charts.take(hub)!; expect(a.map).toEqual(b.map); expect(a.map).not.toBe(b.map); expect(charts.take(grown)).toBeNull(); charts.plan([grown]); expect(charts.take(hub)).toBeNull();
  });
  it('fällt bei Fehlern, ohne Helfer und nach dem Abbruch auf den eigenen Bau zurück', () => {
    const { made, charts } = rig(); charts.plan([spec()]); made[0]!.onerror!(new Error('nicht geladen')); expect(made[0]!.over).toBe(true); expect(charts.take(spec())).toBeNull(); charts.plan([spec()]); expect(made.length).toBe(1);
    const none = new Charts(() => null); none.plan([spec()]); expect(none.take(spec())).toBeNull(); const bad = new Charts(() => { throw new Error('gesperrt'); }); bad.plan([spec()]); expect(bad.take(spec())).toBeNull();
    const r = rig(); r.charts.plan([spec()]); r.charts.stop(); expect(r.made[0]!.over).toBe(true); expect(r.charts.take(spec())).toBeNull();
  });
  it('fehlt dem Helfer nur die Leitung, versucht es bald ein frischer; bis dahin steht nichts still', () => {
    vi.useFakeTimers(); try {
      const { made, charts } = rig(), next = spec({ regionId: 'citadel', seed: 9 }); charts.plan([spec(), next]); made[0]!.onerror!({ message: 'Uncaught Error: Netz: Kartenbau Wälder' }); expect([made[0]!.over, charts.off, made.length]).toEqual([true, false, 1]);
      vi.advanceTimersByTime(10_000); expect(made.length).toBe(2); expect(made[1]!.got.map((s) => s.regionId), 'dieselbe Karte zuerst').toEqual(['woods']); made[1]!.run(); made[1]!.run(); expect([charts.has(spec()), charts.has(next)]).toEqual([true, true]);
      const r = rig(); r.charts.plan([spec()]); r.made[0]!.onerror!({ message: 'Netz: weg' }); r.charts.want(spec()); expect(r.made.length, 'wer aufbricht, wartet die Pause nicht ab').toBe(2); vi.advanceTimersByTime(10_000); expect(r.made.length).toBe(2);
      const s = rig(); s.charts.plan([spec()]); s.made[0]!.onerror!({ message: 'Netz: weg' }); s.charts.stop(); vi.advanceTimersByTime(10_000); expect(s.made.length).toBe(1);
    } finally { vi.useRealTimers(); }
  });
  it('holt nach getaner Arbeit die Teile der nächsten Gebiete voraus, jedes einmal, und gibt den Helfer dann frei', () => {
    const { made, charts } = rig(), hub = spec({ regionId: 'hub', seed: 7 }); charts.plan([hub], [spec()]); const w = made[0]!; expect(w.got).toHaveLength(1); w.run(); expect(w.got[1]).toEqual({ ahead: [spec()] }); expect(w.over).toBe(false);
    w.onahead!(); expect(w.over).toBe(true); charts.plan([hub], [spec()]); expect(made.length).toBe(1);
    const r = rig(); r.charts.plan([], [spec()]); expect(r.made[0]!.got).toEqual([{ ahead: [spec()] }]); r.charts.want(spec({ seed: 6 })); expect(r.made.length, 'derselbe Helfer baut, was dazwischenkommt').toBe(1); r.made[0]!.run(); expect(r.charts.has(spec({ seed: 6 }))).toBe(true); expect(r.made[0]!.over).toBe(false); r.made[0]!.onahead!(); expect(r.made[0]!.over).toBe(true);
  });
  it('meldet jede Ankunft und reicht die Karte als Speicherstück weiter, ohne sie zu lesen', () => {
    const { made, charts } = rig(), pack = new ArrayBuffer(8); let n = 0, read = 0; charts.landed = () => { n++; }; charts.plan([spec()]); expect(charts.packOf(spec())).toBeNull(); made[0]!.onmessage!({ get data(): never { read++; throw new Error('gelesen'); }, pack }); expect([n, read]).toEqual([1, 0]); expect(charts.packOf(spec())).toBe(pack); expect(charts.packOf(spec({ seed: 6 }))).toBeNull();
  });
});
