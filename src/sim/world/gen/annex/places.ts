/** Raumform und Einrichtung der acht Orte hinter vereisten Türen. Die Mitte (62 % des Radius) bleibt frei: Dort wird gekämpft. */
import { GROUND as G, SOLID, type DoorId } from '../../../../contracts/ids';
import { sdBox, type Sdf } from '../canvas';
import type { GenRoom } from '../plan';
import type { RoomCtx } from '../stage';
import { DRESS } from './scenes';

export interface Place {
  r: number; base: number; ground: number; rough?: number;
  /** Grundform; ohne Angabe ein Kreis */ sdf?(r: GenRoom): Sdf;
  shape?(x: RoomCtx): void; dress(x: RoomCtx): void;
}
/** Rechteckiger Saal mit abgeschrägten Ecken; `h` = halbe Seite */
const hall = (h: number, cut: number) => (r: GenRoom): Sdf => sdBox(r.x, r.z, h, h, 0, cut);
export const PLACES: Record<DoorId, Place> = {
  mill: { r: 14, base: SOLID.wall, ground: G.wood, rough: 0, dress: DRESS.mill },
  lodge: { r: 14, base: SOLID.wall, ground: G.wood, rough: 0, sdf: hall(13, 5.5), dress: DRESS.lodge },
  archive: { r: 14, base: SOLID.wall, ground: G.tile, rough: 0, sdf: hall(13, 7.6), dress: DRESS.archive },
  belfry: { r: 13, base: SOLID.wall, ground: G.stone, rough: 0, dress: DRESS.belfry },
  bath: { r: 15, base: SOLID.wall, ground: G.tile, rough: 0, sdf: hall(14, 6), dress: DRESS.bath },
  boathouse: { r: 15, base: SOLID.wall, ground: G.ice, rough: 0, sdf: hall(14, 6.5), dress: DRESS.boathouse },
  chainforge: { r: 15, base: SOLID.wall, ground: G.stone, rough: 0, sdf: hall(14, 6), dress: DRESS.chainforge },
  kiln: { r: 13, base: SOLID.wall, ground: G.ash, rough: 0, dress: DRESS.kiln },
};
