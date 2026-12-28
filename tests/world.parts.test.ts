/** Teile des Kartenbaus: `partsOf` nennt für jede Karte genau, was ihr Bau anfasst. Fehlte dort etwas, wartete die gebaute Seite vergeblich; stünde zu viel darin, lüde sie umsonst. */
import { expect, it, vi } from 'vitest';
import type { MapSpec } from '../src/contracts/sim';
import { doorCases, earlyCases, hubCases, prologCases, questCases, regionCases } from './overlap.maps';

const used = vi.hoisted(() => new Set<string>());
vi.mock('../src/sim/world/gen/parts', async (load) => { const real = await load<typeof import('../src/sim/world/gen/parts')>(); return { ...real, part: (id: never) => { used.add(id); return real.part(id); } }; });
const { generateLevel } = await import('../src/sim/world/generator'), { partsOf, isHunt } = await import('../src/sim/world/gen/parts');
const check = (l: { name: string; spec: MapSpec }[]) => {
  expect(l.length).toBeGreaterThan(0); for (const { name, spec } of l) {
    used.clear(); generateLevel(spec); const want = partsOf(spec); expect(want.length, name).toBe(new Set(want).size); expect([...used].filter((id) => !want.includes(id as never)), `${name}: gebraucht, aber nicht genannt`).toEqual([]);
    /* Abschnitte melden sich bei `sites` an, nach ihnen fragt niemand; eine Jagd kann auch im Gebiet selbst gezeichnet sein */ expect(want.filter((id) => !used.has(id) && id !== 'sections' && id !== 'hunts'), `${name}: genannt, aber nicht gebraucht`).toEqual([]); expect(want.includes('sections')).toBe(!!spec.quest); expect(want.includes('hunts')).toBe(!!spec.quest && isHunt(spec.quest.site));
  }
};
it('Gebiete, Türen, früher Morgen, Zuflucht und erste Mission', () => check([...regionCases([7]), ...doorCases(), ...earlyCases(), ...hubCases(), ...prologCases()]), 240_000);
it('jeder Auftrag', () => check(questCases(7)), 240_000);
