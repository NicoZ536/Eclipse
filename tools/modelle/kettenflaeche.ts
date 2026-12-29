/** Fläche des fertigen Netzes (Modelldatei und was der Bauplan dazu zeichnet) an den Stoff- und Haarketten einer Figur */
import type { BufferGeometry } from 'three';
import type { Rig } from '../../src/render/figures/core/rig';

export interface Hung { name: string; hair: boolean; joints: number; /** Fläche (cm²) an der Kette: jedes Dreieck mal dem mittleren Anteil seiner Ecken */ area: number; /** höchster Anteil, mit dem ein Punkt an ihr hängt */ most: number }
/** Nur Körperflächen zählen, nicht die Tuschehülle dahinter */
export function hung(g: BufferGeometry, rig: Rig): Hung[] {
  const P = g.getAttribute('position'), J = g.getAttribute('skinIndex'), W = g.getAttribute('skinWeight'), T = g.index!, end = (g.userData.body as number | undefined) ?? T.count, owner = new Int32Array(rig.names.length).fill(-1);
  const out = rig.chains.map((c, i): Hung => { owner.fill(i, c.first, c.first + c.count); return { name: c.name, hair: !!c.hair, joints: c.count, area: 0, most: 0 }; }), share = new Float64Array(out.length);
  const at = (v: number) => [P.getX(v), P.getY(v), P.getZ(v)] as const;
  for (let t = 0; t < end; t += 3) {
    let any = false; share.fill(0);
    for (let e = 0; e < 3; e++) { const v = T.getX(t + e), sums = new Map<number, number>(); for (let k = 0; k < 4; k++) { const w = W.getComponent(v, k), c = w ? owner[J.getComponent(v, k)]! : -1; if (c >= 0) { any = true; share[c]! += w / 3; sums.set(c, (sums.get(c) ?? 0) + w); } } for (const [c, w] of sums) out[c]!.most = Math.max(out[c]!.most, w); }
    if (!any) continue;
    const [a, b, c] = [at(T.getX(t)), at(T.getX(t + 1)), at(T.getX(t + 2))], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]] as const;
    const area = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) * 5000; share.forEach((s, i) => { if (s) out[i]!.area += area * s; });
  }
  return out;
}
