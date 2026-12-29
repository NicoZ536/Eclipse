import { SOLID, type DoorId } from '../../../contracts/ids';
import type { MapRoom } from '../../../contracts/sim';
import type { EnvCtx } from '../types';
import { runsOf, simplify, type BorderKit, type Contour } from './common';
import './hallModels';

/** Orte hinter vereisten Türen sind Innenräume: hinten hohe Wände im Bau des Ortes, seitlich halbhohe, vorn nur ein Sockel. Dahinter liegt Tusche statt Landschaft. */
export const hallOf = (c: EnvCtx): MapRoom | undefined => c.map.rooms.find((r) => r.tags.includes('annex'));
/** Der Streifen des Ortes beginnt 26 m über seiner Mitte (STRIP in sim/world/gen/annex) */
export const hallTop = (r: MapRoom) => r.z - 26;
/** Kühles Licht unter den Fenstern: Draußen ist Winter */
const PANE = '#bcd9f2';
/** Fensterlose Orte und wie oft sonst ein Fenster kommt */
const PANES: Record<DoorId, number> = { mill: 4, lodge: 5, archive: 5, belfry: 4, bath: 4, boathouse: 4, chainforge: 5, kiln: 0 };

export function buildHall(b: BorderKit, lines: Contour[], room: MapRoom) {
  const { c, r } = b, id = (room.tags.find((t) => t.startsWith('door:'))?.slice(5) ?? 'mill') as DoorId, exit = c.map.interactables.find((i) => i.kind === 'ice_door' && i.data.exit); let k = 0;
  /** Ein Wandstück entfällt nie, auch wenn etwas daran lehnt: Durch die Lücke sähe man ins Nichts. Die Einrichtung hält Abstand (gen/annex) */ const wall = (x: number, z: number, o: { rot: number; y: number; variant: number; scale: number; sy: number }) => c.place({ kind: `hall_${id}`, x, z, ...o });
  for (const line of lines) for (const run of runsOf(c, line, SOLID.wall)) {
    const p = run.pts, half = p.length >> 1, q = run.closed ? [...simplify(p.slice(0, half + 1), 0.24).slice(0, -1), ...simplify([...p.slice(half), p[0]!], 0.24)] : simplify(p, 0.24);
    for (let i = 0; i < q.length - 1; i++) {
      const A = q[i]!, B = q[i + 1]!, L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 0.2) continue; const dx = (B[0] - A[0]) / L, dz = (B[1] - A[1]) / L, n = Math.max(1, Math.round(L / 2.2)), w = L / n;
      for (let j = 0; j < n; j++) {
        const x = A[0] + dx * w * (j + 0.5) - dz * 0.3, z = A[1] + dz * w * (j + 0.5) + dx * 0.3, ex = x - room.x, ez = z - room.z, front = ((ex + ez) * 0.7071) / Math.hypot(ex, ez), pane = PANES[id] && k++ % PANES[id] === 2 && w > 1.5, tier = front > 0.22 ? 5 : front > -0.12 ? 4 : pane ? 2 : r.weighted([{ w: 3, v: 0 }, { w: 3, v: 1 }, { w: 1.4, v: 3 }]);
        // Am Ausgang bleibt die Brüstung offen
        if (tier === 5 && exit && Math.hypot(exit.x - x, exit.z + 1.4 - z) < Math.max(1, w * 0.5)) { wall(x, z, { rot: Math.atan2(dz, -dx), y: -0.03, variant: 6, scale: (w + 0.08) / 2, sy: 1 }); continue; }
        wall(x, z, { rot: Math.atan2(dz, -dx), y: -0.03, variant: tier, scale: (w + 0.08) / 2, sy: 1 });
        if (tier === 2) c.light({ x: x + dz * 1.6, z: z - dx * 1.6, y: 2, color: PANE, intensity: 9, range: 7, flicker: 0 });
      }
    }
  }
}
