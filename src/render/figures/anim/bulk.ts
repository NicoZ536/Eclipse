/** Maße aus dem Netz einer Figur: Umfang des Kopfs und Länge des hinteren Waffenendes. So weichen Arme und Stäbe jedem Körper aus, ohne dass jemand Zahlen pflegt. */
import type { FigureModel } from '../model';
import { B } from '../core/rig';

export interface Bulk { /** Mitte des Kopfs im Raum seines Knochens */ x: number; y: number; z: number; /** Halbmesser samt halber Armdicke; 0 = kein Kopf */ r: number; /** so weit ragt die rechte Waffe hinter die Hand (m) */ tail: number }
const known = new WeakMap<object, Bulk>();
export function bulkOf(m: FigureModel): Bulk {
  const g = m.geometry; let o = known.get(g); if (o) return o; o = { x: 0, y: 0, z: 0, r: 0, tail: 0 }; known.set(g, o);
  const P = g.getAttribute('position')?.array, J = g.getAttribute('skinIndex')?.array, w = g.getAttribute('skinIndex')?.itemSize ?? 1, rest = m.rig.pos; if (!P || !J || m.rig.kind === 'quad') return o;
  const ax: number[][] = [[], [], []]; let back = 0;
  for (let i = 0, n = P.length / 3; i < n; i++) { const b = J[i * w]!; if (b === B.head) for (let k = 0; k < 3; k++) ax[k]!.push(P[i * 3 + k]! - rest[b * 3 + k]!); else if (b === B.wpnR) back = Math.min(back, P[i * 3 + 2]! - rest[b * 3 + 2]!); }
  o.tail = -back; const n = ax[0]!.length; if (n < 12) return o;
  const [x, y, z] = ax.map((l) => { l.sort((a, b) => a - b); const lo = l[Math.floor(n * 0.1)]!, hi = l[Math.floor(n * 0.9)]!; return [(lo + hi) / 2, (hi - lo) / 2] as const; }); // Hörner und Zacken zählen nicht
  o.x = x![0]; o.y = y![0]; o.z = z![0]; o.r = (x![1] + y![1] + z![1]) / 3 + 0.04 * (m.rig.body.armU + m.rig.body.armL) / 0.56; return o;
}
