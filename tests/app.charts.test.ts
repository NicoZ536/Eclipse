import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import type { MapSpec } from '../src/contracts/sim';
import { chart } from '../src/app/chart';
import { Charts, type ChartWorker } from '../src/app/charts';

const spec = (o: Partial<MapSpec> = {}): MapSpec => ({ regionId: 'woods', seed: 5, difficulty: 'wanderer', buildings: { smithy: 1, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 }, ...o });
/** Helfer von Hand: rechnet erst auf Zuruf, Ergebnis wie nach dem Verschicken */
function rig() {
  const made: (ChartWorker & { got: MapSpec[]; over: boolean; run(): void })[] = [];
  const spawn = () => { const w = { got: [] as MapSpec[], over: false, onmessage: null, onerror: null, postMessage(s: MapSpec) { w.got.push(structuredClone(s)); }, terminate() { w.over = true; }, run() { w.onmessage?.({ data: structuredClone(chart(w.got[w.got.length - 1]!)) }); } } as (typeof made)[number]; made.push(w); return w; };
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
});
