/** Regeln der Orte hinter vereisten Türen. Jeder Ort meldet seine an; die Laufzeit (./index) ruft sie, solange dort gekämpft wird. */
import type { DoorId } from '../../../contracts/ids';
import type { Actor, Interactable, MapRoom } from '../../../contracts/sim';
import type { World } from '../../World';

export interface Scene { w: World; room: MapRoom; dt: number; /** Zeit seit Kampfbeginn */ t: number; /** Wärter, solange er lebt */ warden: Actor | null; /** Merkzettel des Ortes; nur auf dem Rechner des Gastgebers */ m: Record<string, any> }
export interface Rule { /** einmal beim Eintreten */ enter?(s: Scene): void; /** jeden Schritt, bis der Wärter fällt */ tick(s: Scene): void; /** einmal nach dem Sieg: alles Gefährliche verschwindet */ calm?(s: Scene): void;
  /** Hebel des Ortes (`lever` mit `data.door`): jetzt benutzbar? */ ready?(w: World, i: Interactable): boolean; pull?(w: World, i: Interactable, by: Actor): void }
export const RULES: Partial<Record<DoorId, Rule>> = {};
export const rule = (id: DoorId, r: Rule) => { RULES[id] = r; };
