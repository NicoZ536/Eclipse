/** Maße aus dem Netz einer Figur: Umfang des Kopfs und Länge des hinteren Waffenendes. So weichen Arme und Stäbe jedem Körper aus, ohne dass jemand Zahlen pflegt. */
import type { FigureModel } from '../model';
import { B } from '../core/rig';

export interface Bulk { /** Mitte des Kopfs im Raum seines Knochens */ x: number; y: number; z: number; /** Halbmesser samt halber Armdicke; 0 = kein Kopf */ r: number; /** was eine große Hand über den Arm hinausragt */ fist: number; /** so weit ragt die rechte Waffe hinter die Hand (m) */ tail: number; /** halbe Breite ihres Kopfs: so hoch ruht sie liegend auf */ wide: number }
const known = new WeakMap<object, Bulk>();
export function bulkOf(m: FigureModel): Bulk {
  const g = m.geometry; let o = known.get(g); if (o) return o; o = { x: 0, y: 0, z: 0, r: 0, fist: 0, tail: 0, wide: 0 }; known.set(g, o);
  const P = g.getAttribute('position')?.array, J = g.getAttribute('skinIndex')?.array, w = g.getAttribute('skinIndex')?.itemSize ?? 1, rest = m.rig.pos; if (!P || !J || m.rig.kind === 'quad') return o;
  const ax: number[][] = [[], [], []], side: number[] = [], hand: number[] = []; let back = 0;
  for (let i = 0, n = P.length / 3; i < n; i++) { const b = J[i * w]!; if (b === B.head) for (let k = 0; k < 3; k++) ax[k]!.push(P[i * 3 + k]! - rest[b * 3 + k]!); else if (b === B.handL) hand.push(Math.hypot(P[i * 3]! - rest[b * 3]!, P[i * 3 + 1]! - rest[b * 3 + 1]!, P[i * 3 + 2]! - rest[b * 3 + 2]!)); else if (b === B.wpnR) { const z = P[i * 3 + 2]! - rest[b * 3 + 2]!; back = Math.min(back, z); if (z > 0.2) side.push(Math.max(Math.abs(P[i * 3]! - rest[b * 3]!), Math.abs(P[i * 3 + 1]! - rest[b * 3 + 1]!))); } }
  if (hand.length) { hand.sort((a, b) => a - b); o.fist = Math.max(0, hand[Math.floor(hand.length * 0.7)]! * 0.7 - (0.04 * (m.rig.body.armU + m.rig.body.armL)) / 0.56); }
  o.tail = -back; if (side.length) { side.sort((a, b) => a - b); o.wide = Math.min(0.3, side[Math.floor(side.length * 0.9)]!); } const n = ax[0]!.length; if (n < 12) return o;
  const [x, y, z] = ax.map((l) => { l.sort((a, b) => a - b); const lo = l[Math.floor(n * 0.1)]!, hi = l[Math.floor(n * 0.9)]!; return [(lo + hi) / 2, (hi - lo) / 2] as const; }); // Hörner und Zacken zählen nicht
  o.x = x![0]; o.y = y![0]; o.z = z![0]; o.r = (x![1] + y![1] + z![1]) / 3 + 0.04 * (m.rig.body.armU + m.rig.body.armL) / 0.56; return o;
}

/** Welche Hand nichts hält: Am Waffenknochen dieser Seite hängt keine Fläche. */
export interface Empty { R: boolean; L: boolean }
const bare = new WeakMap<object, Empty>();
export function emptyHands(m: FigureModel): Empty {
  const g = m.geometry; let o = bare.get(g); if (o) return o; bare.set(g, (o = { R: true, L: true })); const J = g.getAttribute('skinIndex'); if (!J || m.rig.kind === 'quad') return o;
  const right = new Set<number>([B.wpnR]), left = new Set<number>([B.wpnL]); m.rig.parent.forEach((p, i) => { if (right.has(p)) right.add(i); if (left.has(p)) left.add(i); }); // was am Waffenknochen hängt, zählt mit (Sehne, schwebende Kugel)
  for (let i = 0; i < J.count && (o.R || o.L); i++) { const b = J.getX(i); if (right.has(b)) o.R = false; else if (left.has(b)) o.L = false; }
  return o;
}
