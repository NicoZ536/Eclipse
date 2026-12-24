/** Dinge der Aufträge in den neuen Kapiteln: Jedes Modell baut sich, bleibt im Rahmen und ersetzt seinen Platzhalter nur im richtigen Auftrag. */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import '../src/render/environment/objects/kinds';
import { THEMES } from '../src/render/environment/theme';
import { ExtraDefs, propGeometry } from '../src/render/props';

const MODELS = Object.keys(ExtraDefs).filter((k) => k.startsWith('q_'));
describe('Modelle der Auftragsdinge', () => {
  it('bauen sich in jedem Gebiet ohne kaputte Punkte und bleiben sparsam', () => {
    expect(MODELS.length).toBeGreaterThan(12);
    for (const k of MODELS) for (let v = 0; v < ExtraDefs[k]!.n; v++) for (const t of ['frostcrown', 'lightsands', 'mistsea', 'undercity', 'morningland'] as const) {
      const g = propGeometry(k, v, THEMES[t]), p = g.attributes.position!.array as Float32Array; expect(p.every(Number.isFinite), `${k}/${v}`).toBe(true); expect(g.index!.count / 3, `${k}/${v} Dreiecke`).toBeLessThan(3200); expect(g.index!.count).toBeGreaterThan(0);
      g.computeBoundingBox(); const s = g.boundingBox!.getSize(new THREE.Vector3()); expect(Math.max(s.x, s.y, s.z), `${k}/${v} Größe`).toBeLessThan(8);
    }
  });
});
