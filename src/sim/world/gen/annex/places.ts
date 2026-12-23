/** Raumform und Einrichtung der acht Orte hinter vereisten Türen. Die Mitte (62 % des Radius) bleibt frei: Dort wird gekämpft. */
import { GROUND as G, SOLID, type DoorId } from '../../../../contracts/ids';
import type { Sdf } from '../canvas';
import type { GenRoom } from '../plan';
import type { RoomCtx } from '../stage';

export interface Place {
  r: number; base: number; ground: number; rough?: number;
  /** Grundform; ohne Angabe ein Kreis */ sdf?(r: GenRoom): Sdf;
  shape?(x: RoomCtx): void; dress(x: RoomCtx): void;
}
const none = () => {};
export const PLACES: Record<DoorId, Place> = {
  mill: { r: 14, base: SOLID.wall, ground: G.wood, dress: none },
  lodge: { r: 14, base: SOLID.forest, ground: G.dirt, dress: none },
  archive: { r: 14, base: SOLID.wall, ground: G.tile, dress: none },
  belfry: { r: 13, base: SOLID.wall, ground: G.stone, dress: none },
  bath: { r: 15, base: SOLID.wall, ground: G.tile, dress: none },
  boathouse: { r: 15, base: SOLID.wall, ground: G.ice, dress: none },
  chainforge: { r: 15, base: SOLID.wall, ground: G.stone, dress: none },
  kiln: { r: 13, base: SOLID.cliff, ground: G.ash, dress: none },
};
