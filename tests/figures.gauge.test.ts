/** Der erste Auftritt eines Gegners liest seine Netze nicht mehr: Sie ruhen dann gepackt, und das Auspacken hielt das Bild an. */
import './packs.all';
import './modelle.dateien';
import * as THREE from 'three';
import { expect, it } from 'vitest';
import '../src/sim/content';
import { figureModelSteps, tryPlans } from '../src/render/figures';
import { MODELS } from '../src/render/figures/models';
import { gauge, RiggedFigure } from '../src/render/figures/figure';
import { skinOf } from '../src/render/figures/anim/lie';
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
it('auch die Haut, auf der ein Gefallener liegt, ist dann vermessen: am Stück kostete sie beim ersten Toten seiner Art 30 ms und mehr', () => {
  const m = finishSteps(figureModelSteps('mist_witch', null, 0.65)); finishSteps(gauge(m)); const a = m.geometry.getAttribute('position'), own = a.array; let read = 0; Object.defineProperty(a, 'array', { configurable: true, get: () => { read++; return own; } }); expect(skinOf(m).length).toBeGreaterThan(10); expect(read).toBe(0);
});
it('die Haut trifft je Richtung genau den Punkt, den das Sortieren aller Punkte nennt', () => {
  const m = finishSteps(figureModelSteps('lost', null, 0.65)), P = m.geometry.getAttribute('position').array, J = m.geometry.getAttribute('skinIndex').array, skin = skinOf(m), ways: (readonly number[])[] = [[0, 1, 0], [0, -1, 0]];
  skin.forEach((pts, b) => { const own: number[][] = []; for (let i = 0; i < P.length / 3; i++) if (J[i * 4] === b) own.push([0, 1, 2].map((k) => P[i * 3 + k]! - m.rig.pos[b * 3 + k]!)); if (own.length <= 3) return expect(pts.length).toBe(0); for (const v of ways) { const want = own.map((p) => [p[0]! * v[0]! + p[1]! * v[1]! + p[2]! * v[2]!, p] as const).sort((x, y) => y[0] - x[0])[Math.floor(own.length * 0.06)]![1]; let has = false; for (let i = 0; i < pts.length; i += 3) has ||= pts[i] === want[0] && pts[i + 1] === want[1] && pts[i + 2] === want[2]; expect(has, `Knochen ${b}`).toBe(true); } });
});
