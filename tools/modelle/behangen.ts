/** Was hängt an den Tuch- und Haarketten einer Figur? Grundlage für ketten.mjs und tests/figures.ketten.bosse.test.ts */
import { figureModel } from '../../src/render/figures';
import { bakeNow } from '../../src/render/figures/core/sculpt';

export interface Hung { name: string; parent: string; /** Knochen der Kette */ bones: number; hair: boolean; /** Netzfläche (m²), die an der Kette hängt, nach Anteilen */ area: number; /** davon am letzten Glied: dort schwingt es am weitesten */ tip: number }

/** Fläche je Kette am fertigen Netz, wie es im Spiel steht: Modelldatei samt allem, was der Bauplan daneben zeichnet (Fahne, Umhang, Waffenkette) */
export function hungOn(id: string): Hung[] {
  const { rig, geometry } = figureModel(id, null, 1); bakeNow(geometry);
  const P = geometry.getAttribute('position'), J = geometry.getAttribute('skinIndex'), W = geometry.getAttribute('skinWeight'), T = geometry.index!, share = new Float64Array(rig.names.length);
  const range = geometry.drawRange, end = Math.min(T.count, range.start + range.count);
  for (let t = range.start; t + 2 < end; t += 3) {
    const v = [T.getX(t), T.getX(t + 1), T.getX(t + 2)], at = v.map((i) => [P.getX(i), P.getY(i), P.getZ(i)]), [a, b, c] = at as [number[], number[], number[]];
    const u = [0, 1, 2].map((k) => b[k]! - a[k]!) as [number, number, number], w = [0, 1, 2].map((k) => c[k]! - a[k]!) as [number, number, number];
    const size = Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2;
    for (const i of v) for (let k = 0; k < 4; k++) share[J.getComponent(i, k)]! += (size * W.getComponent(i, k)) / 3;
  }
  return rig.chains.map((c) => ({ name: c.name, parent: rig.names[c.parent]!, bones: c.count, hair: !!c.hair, area: Array.from({ length: c.count }, (_, i) => share[c.first + i]!).reduce((x, y) => x + y, 0), tip: share[c.first + c.count - 1]! }));
}
