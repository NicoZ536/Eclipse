/** Kein Ding hat eine waagerechte Fläche genau auf Bodenhöhe: Dinge stehen 3 cm tief im Boden (propField.ts). Liegt ihre Fläche genau so hoch, streiten beide um jeden Bildpunkt, und die Fläche flackert, sobald sich die Kamera bewegt. */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import type * as THREE from 'three';
import type { StageInfo } from '../src/render/geo/stages';
import { ExtraDefs, propGeometry, propStages } from '../src/render/props';
import { PropDefs } from '../src/render/props/kit';
import { THEMES } from '../src/render/environment/theme';

const SINK = 0.03, NEAR = 0.006, /** Kleineres sind Ränder von Haufen und einzelne Bücher (m²) */ MOST = 0.3, /** Häuser der Zuflucht: raue Platten, zum größten Teil unter Wänden und Waren; im Bild mit und ohne Versatz des Bodens gleich */ HOUSES = /^b_/;
/** Fast waagerechte, nach oben zeigende Fläche, die in der Höhe des Bodens liegt (m²), je Detailstufe: In den groben fallen Ober- und Unterseite dünner Platten zusammen */
export function level(g: THREE.BufferGeometry): number[] {
  const P = g.getAttribute('position'), I = g.index!, mid = g.getAttribute('aMid'), far = g.getAttribute('aFar'), st = (g.userData as { stages?: StageInfo }).stages, L = 0.002;
  const at = (i: number, s: number): number[] => (!s || far!.getW(i) > 0.5 ? [P.getX(i), P.getY(i), P.getZ(i)] : [(mid!.getX(i) + (s > 1 ? far!.getX(i) : 0)) * L, (mid!.getY(i) + (s > 1 ? far!.getY(i) : 0)) * L, (mid!.getZ(i) + (s > 1 ? far!.getZ(i) : 0)) * L]);
  return (st ? [0, 1, 2] : [0]).map((s) => {
    let sum = 0; const from = st ? st.from[s]! : 0, to = st ? from + st.count[s]! : I.count;
    for (let i = from; i < to; i += 3) { const a = at(I.getX(i), s), b = at(I.getX(i + 1), s), c = at(I.getX(i + 2), s), u = b.map((q, k) => q - a[k]!), v = c.map((q, k) => q - a[k]!), n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!], l = Math.hypot(...n); if (n[1]! > l * 0.998 && Math.abs((a[1]! + b[1]! + c[1]!) / 3 - SINK) < NEAR) sum += l / 2; } return sum;
  });
}
describe('Dinge und Boden', () => {
  it('die Einsinktiefe ist die, gegen die hier geprüft wird', () => expect(readFileSync('src/render/environment/propField.ts', 'utf8')).toContain('ctx.field.heightAt(p.x, p.z) - 0.03'));
  it('keine waagerechte Fläche liegt bündig mit dem Boden', () => {
    const bad: string[] = []; for (const [kind, d] of [...Object.entries(PropDefs), ...Object.entries(ExtraDefs)]) if (!HOUSES.test(kind)) for (let v = 0; v < d.n; v++) { level(propStages(propGeometry(kind, v, THEMES.woods))).forEach((m, s) => { if (m > MOST) bad.push(`${kind} ${v} Stufe ${s}: ${m.toFixed(2)} m²`); }); } expect(bad).toEqual([]);
  }, 300000);
});
