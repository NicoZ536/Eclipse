/** Baupläne in Teilen (src/render/props/plans.ts): Jede Karte nennt die Teile, die ihr Aufbau anfasst, auch wo Ränder, Tore und benutzbare Dinge selbst etwas aufstellen. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { finishSteps } from '../src/render/figures/core/tables';
import { findDef } from '../src/render/props';
import { PropDefs, type PropDef } from '../src/render/props/kit';
import { kindsOf, PLAN_PARTS, planOf, plansFor, planSteps } from '../src/render/props/plans';
import { doorCases, earlyCases, hubCases, prologCases, regionCases } from './overlap.maps';
import { check } from './plans.kit';

describe('Jede Karte hat ihre Baupläne; Aufträge: render.plans.quests.test.ts', { timeout: 240_000 }, () => {
  it('freie Expeditionen mit vielen Startwerten', () => check(regionCases([1, 2, 3, 4, 5, 6, 7, 8])));
  it('Türen, früher Morgen, Zuflucht in jedem Ausbau, erste Mission', () => check([...doorCases(), ...earlyCases(), ...hubCases(), ...prologCases()]));
});

describe('Teile', () => {
  afterEach(() => vi.resetModules());
  it('jeder Teil bringt genau die Arten seiner Liste, und keine steht in zweien', async () => {
    const seen = PLAN_PARTS.flatMap(kindsOf); expect(new Set(seen).size).toBe(seen.length);
    vi.resetModules(); const kit = await import('../src/render/props/kit'), parts = import.meta.glob<object>('../src/render/props/parts/plan_*.ts');
    // Was `index` fest mitbringt; die Teile stützen sich darauf
    await import('../src/render/props/nature'); await import('../src/render/props/ruins'); await import('../src/render/props/camp'); await import('../src/render/props/magic'); await import('../src/render/props/homestead'); await import('../src/render/props/frost'); await import('../src/render/props/buildings'); await import('../src/render/props/pathAltar');
    expect(Object.keys(kit.PropDefs).filter((k) => planOf(k)), 'liegt fest im Grundbestand').toEqual([]); expect(Object.keys(parts)).toHaveLength(PLAN_PARTS.length);
    for (const p of PLAN_PARTS) { const before = new Set(Object.keys(kit.PropDefs)); await parts[`../src/render/props/parts/plan_${p}.ts`]!(); expect(Object.keys(kit.PropDefs).filter((k) => !before.has(k)).sort(), p).toEqual([...kindsOf(p)].sort()); }
  });
  it('ein fehlender Teil fällt auf, statt dass ein Ding still wegbleibt; Unbekanntes bleibt unbekannt', () => {
    const all = PropDefs as Record<string, PropDef>, d = all.swing!; delete all.swing; try { expect(() => findDef('swing')).toThrow(/Bauplan nicht geladen: swing \(morning\)/); } finally { all.swing = d; }
    expect(findDef('gibt_es_nicht')).toBeUndefined(); expect(findDef('swing')).toBe(d);
  });
  it('der Aufbau einer Karte wartet auf ihre Teile; kommen sie nicht, meldet er sich wie bei der Spielwelt', async () => {
    vi.resetModules(); const { planSteps: fresh } = await import('../src/render/props/plans'), { finishSteps: whole } = await import('../src/render/figures/core/tables');
    expect(() => whole(fresh(['ash'])), 'am Stück wartet niemand').toThrow(/Verbindung ist zu schlecht/);
    const steps = fresh(['ash', 'sea']); expect(steps.next()).toEqual({ value: 'wait', done: false }); let done = false; for (let i = 0; i < 500 && !done; i++) { await new Promise((ok) => setTimeout(ok, 20)); done = !!steps.next().done; } expect(done).toBe(true);
    expect(() => whole(fresh(['ash', 'sea']))).not.toThrow(); expect(() => finishSteps(planSteps(['ash'])), 'in Tests sind alle Teile dabei').not.toThrow();
  });
  it('auch Geliehenes zählt, nicht das Gebiet', () => { const map = { regionId: 'woods', props: [{ kind: 'rock' }, { kind: 'sail_tent' }, { kind: 'cask' }], interactables: [{ kind: 'beat', data: { look: 'gearwork' } }, { kind: 'chest', data: {} }] }; expect(plansFor(map).sort()).toEqual(['ash', 'doors', 'sea']); expect(plansFor({ ...map, regionId: 'lightsands', props: [], interactables: [] })).toEqual(['desert']); });
});
