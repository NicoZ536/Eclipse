/** Der erste Auftritt eines Gegners liest seine Netze nicht mehr: Sie ruhen dann gepackt, und das Auspacken hielt das Bild an. */
import './packs.all';
import './modelle.dateien';
import * as THREE from 'three';
import { expect, it } from 'vitest';
import '../src/sim/content';
import { figureModelSteps, tryPlans } from '../src/render/figures';
import { MODELS } from '../src/render/figures/models';
import { gauge, RiggedFigure } from '../src/render/figures/figure';
import { shadowGeometry } from '../src/render/figures/core/shadow';
import { dropSolid, regainSolid } from '../src/render/figures/core/solid';
import { finishSteps } from '../src/render/figures/core/tables';
import { qualityFor } from '../src/render/quality';

const q = qualityFor('medium');
it('nach dem Vermessen entsteht jede weitere Figur, ohne ein Feld ihres Modells zu lesen', () => {
  for (const id of ['shadow_hunter', 'mist_witch', 'thorn_beast', 'hollow_stag']) {
    const m = finishSteps(figureModelSteps(id, null, 0.65)); shadowGeometry(m.solid ?? m.geometry, m.height, m.solid ? 20 : 34); new RiggedFigure(m, q).dispose(); m.worn = 0; dropSolid(m); expect(m.solid, id).toBeUndefined(); finishSteps(regainSolid(m)); /* so kommt ein Gegner aus dem Vorrat der Zuflucht zurück */ expect(m.solid, id).toBeDefined();
    const read: string[] = [], spy = () => { for (const [n, g] of [['Spielnetz', m.geometry], ['volles Netz', m.solid!]] as const) for (const [k, a] of Object.entries(g.attributes)) { const own = (a as THREE.BufferAttribute).array; Object.defineProperty(a, 'array', { configurable: true, get: () => { read.push(`${id}: ${n}, ${k}`); return own; } }); } };
    finishSteps(gauge(m)); spy(); new RiggedFigure(m, q).dispose(); expect(read).toEqual([]);
  }
});
it('der Probelauf ruft jeden Bauplan einmal, und das Modell danach ist dasselbe', () => {
  const calls: string[] = [], was = MODELS['cursed_knight']!, plain = (g: THREE.BufferGeometry) => Object.fromEntries(Object.entries(g.attributes).map(([k, a]) => [k, a.array])); const before = finishSteps(figureModelSteps('cursed_knight', null, 0.65)); MODELS['cursed_knight'] = (...a) => { calls.push('cursed_knight'); return was(...a); };
  try { finishSteps(tryPlans(['cursed_knight', 'gibt_es_nicht'], q)); finishSteps(tryPlans(['cursed_knight'], q)); expect(calls).toEqual(['cursed_knight']); const after = finishSteps(figureModelSteps('cursed_knight', null, 0.6501)); expect(plain(after.geometry)).toEqual(plain(before.geometry)); } finally { MODELS['cursed_knight'] = was; }
});
