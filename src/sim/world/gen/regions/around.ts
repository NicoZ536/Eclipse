/** Lage rund um einen Raum: Richtung zur Kamera, Punkte im Kreis, Zugänge und das Umland. */
import { exact } from '../../../../core/exact';
import { dist, hypot } from '../../../../core/math';
import { BACK, type Pt, type Sdf } from '../canvas';
import type { RoomCtx } from '../stage';

export const FRONT = BACK + Math.PI;
export const around = (r: Pt, a: number, d: number): Pt => ({ x: r.x + exact.sin(a) * d, z: r.z + exact.cos(a) * d });
/** Verbindungen eines Raums mit der Breite, die frei bleiben muss */
export const mouths = (x: RoomCtx) => x.plan.links.filter((l) => l.a === x.room || l.b === x.room).flatMap((l) => l.pts.filter((q) => dist(q.x, q.z, x.room.x, x.room.z) < x.room.r + 9).map((q) => ({ ...q, h: Math.max(2.3, l.width / 2 - 0.2) })));
/** Alles außerhalb von `inner`, was kein Zugang ist, bis `reach` Meter hinter den Raumrand */
export function beyond(x: RoomCtx, inner: Sdf, reach: number): Sdf {
  const r = x.room, ways = mouths(x);
  return (px, pz) => { const d = Math.max(0.01 - inner(px, pz), hypot(px - r.x, pz - r.z) - r.r - reach); return d > 0 ? d : ways.reduce((m, q) => Math.max(m, q.h - hypot(px - q.x, pz - q.z)), d); };
}
