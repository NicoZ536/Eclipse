/** Welche Baupläne fasst der Aufbau einer Karte an, und nennt `plansFor` ihre Teile? Für tests/render.plans*.test.ts */
import { expect } from 'vitest';
import { generateLevel } from '../src/sim/world/generator';
import { buildPropsOf } from '../src/render/environment/propsOf';
import { clearPropCache, ExtraDefs } from '../src/render/props';
import { PropDefs, type PropDef } from '../src/render/props/kit';
import { planOf, plansFor } from '../src/render/props/plans';
import type { Case } from './overlap.maps';

const Q = { tier: 'medium', shadows: false, detail: 1 } as const;
/** Zählt mit, welche Baupläne gefragt sind. Gebaut wird statt jedes Modells ein Würfel: Was wo steht, entscheidet sich vorher. */
function watch() {
  const asked = new Set<string>(), all = PropDefs as Record<string, PropDef>, kept = { ...all }, extra = { ...ExtraDefs };
  const plain = (d: PropDef): PropDef => ({ ...d, build: (k) => void k.block(1, 1, 1, 0, 0, 0, k.stone()) });
  for (const [kind, d] of Object.entries(kept)) { const box = plain(d); Object.defineProperty(all, kind, { configurable: true, enumerable: true, get() { asked.add(kind); return box; } }); }
  for (const [kind, d] of Object.entries(extra)) ExtraDefs[kind] = plain(d);
  return { asked, undo() { for (const [kind, d] of Object.entries(kept)) Object.defineProperty(all, kind, { configurable: true, enumerable: true, writable: true, value: d }); Object.assign(ExtraDefs, extra); clearPropCache(); } };
}
export const check = (cases: Case[]) => {
  clearPropCache(); const w = watch(), wrong: string[] = []; expect(cases.length).toBeGreaterThan(0);
  try {
    for (const { name, spec } of cases) {
      const map = generateLevel(spec); w.asked.clear(); buildPropsOf(map, Q);
      const have = plansFor(map); for (const kind of w.asked) { const p = planOf(kind); if (p && !have.includes(p)) wrong.push(`${name}: ${kind} (${p})`); }
    }
  } finally { w.undo(); }
  expect(wrong).toEqual([]);
};
