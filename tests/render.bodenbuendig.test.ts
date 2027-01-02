/** Kein Ding hat eine waagerechte Fläche genau auf Bodenhöhe: Dinge stehen 3 cm tief im Boden (propField.ts). Liegt ihre Fläche genau so hoch, streiten beide um jeden Bildpunkt, und die Fläche flackert, sobald sich die Kamera bewegt. */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import type * as THREE from 'three';
import { ExtraDefs, propGeometry } from '../src/render/props';
import { PropDefs } from '../src/render/props/kit';
import { THEMES } from '../src/render/environment/theme';

const SINK = 0.03, NEAR = 0.006, /** Häuser der Zuflucht: raue Platten, zum größten Teil unter Wänden und Waren; im Bild mit und ohne Versatz des Bodens gleich */ HOUSES = /^b_/;
/** Waagerechte, nach oben zeigende Fläche in der Höhe des Bodens (m²) */
export function level(g: THREE.BufferGeometry): number {
  const P = g.getAttribute('position'), I = g.index!; let sum = 0;
  for (let i = 0; i < I.count; i += 3) { const a = I.getX(i), b = I.getX(i + 1), c = I.getX(i + 2), ux = P.getX(b) - P.getX(a), uy = P.getY(b) - P.getY(a), uz = P.getZ(b) - P.getZ(a), vx = P.getX(c) - P.getX(a), vy = P.getY(c) - P.getY(a), vz = P.getZ(c) - P.getZ(a), nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz); if (ny > l * 0.998 && Math.abs((P.getY(a) + P.getY(b) + P.getY(c)) / 3 - SINK) < NEAR) sum += l / 2; }
  return sum;
}
describe('Dinge und Boden', () => {
  it('die Einsinktiefe ist die, gegen die hier geprüft wird', () => expect(readFileSync('src/render/environment/propField.ts', 'utf8')).toContain('ctx.field.heightAt(p.x, p.z) - 0.03'));
  it('keine waagerechte Fläche liegt bündig mit dem Boden', () => {
    const bad: string[] = []; for (const [kind, d] of [...Object.entries(PropDefs), ...Object.entries(ExtraDefs)]) if (!HOUSES.test(kind)) for (let v = 0; v < d.n; v++) { const s = level(propGeometry(kind, v, THEMES.woods)); if (s > 0.1) bad.push(`${kind} ${v}: ${s.toFixed(2)} m²`); } expect(bad).toEqual([]);
  }, 300000);
});
