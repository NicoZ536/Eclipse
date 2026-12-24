/**
 * Feste Punkte der acht Orte in Metern um die Raummitte (x rechts, z nach vorn). Regel und Einrichtung lesen dieselbe Tabelle,
 * damit die Strohmatte dort liegt, wo sie schützt. Der Ausgang liegt immer vorn (0, r − 1,6).
 */
import { exact as Math } from '../../core/exact';
import type { DoorId } from '../../contracts/ids';
export interface Spot { x: number; z: number }
/** n Punkte auf einem Kreis; `from` = Winkel des ersten, 0 zeigt nach vorn */
const ring = (n: number, r: number, from = 0): Spot[] => Array.from({ length: n }, (_, i) => { const a = from + (i / n) * Math.PI * 2; return { x: Math.round(Math.sin(a) * r * 100) / 100, z: Math.round(Math.cos(a) * r * 100) / 100 }; });

export const SPOTS: Record<DoorId, Record<string, Spot[]>> = {
  /** Hebel der Bremse */ mill: { levers: [{ x: -11.6, z: 1.5 }, { x: 11.6, z: 1.5 }] },
  /** Fallen zu Beginn */ lodge: { traps: [...ring(5, 5.2, 0.6), ...ring(4, 8.6, 1.1)] },
  archive: { lamps: ring(5, 7.6, Math.PI) },
  /** Strohmatten, Radius 1,8 */ belfry: { mats: ring(4, 6.4, Math.PI / 4) },
  /** Podeste, Radius 2 */ bath: { plinths: ring(4, 7.4, Math.PI / 4) },
  boathouse: { posts: ring(6, 13, 0.5) },
  /** Felder der Fallhämmer, Radius 2,2 */ chainforge: { hammers: ring(6, 6.6, Math.PI / 6) },
  /** Blasebälge am Rand */ kiln: { bellows: [{ x: -10.4, z: -1 }, { x: 0, z: -10.4 }, { x: 10.4, z: -1 }] },
};
export const spotsOf = (id: DoorId, kind: string, room: { x: number; z: number }): Spot[] => (SPOTS[id][kind] ?? []).map((s) => ({ x: room.x + s.x, z: room.z + s.z }));
