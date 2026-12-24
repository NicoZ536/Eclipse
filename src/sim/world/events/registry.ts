/** Modulare Ereignisse: Platzierung in der Karte und Verhalten im Lauf stehen zusammen in einer Definition (data/events). */
import type { RegionId } from '../../../contracts/ids';
import type { Actor, Interactable } from '../../../contracts/sim';
import type { World } from '../../World';
import type { RoomCtx, Stage } from '../gen/stage';
import type { Keep } from './keep';

export interface EventDef {
  id: string; name: string; /** Raumart, die dieses Ereignis aufnehmen kann */ room: 'event' | 'merchant'; weight: number; regions?: RegionId[];
  /** Tore des Raums werden gebraucht (Prüfungen) */ lock?: boolean;
  /** Setzt Requisiten und Interaktionsobjekte; deren `data.event` verweist hierher */ place(s: Stage, x: RoomCtx): void;
  /** Interaktion */ use(w: World, i: Interactable, by: Actor): void;
  canUse?(w: World, i: Interactable, by: Actor): boolean;
  tick?(w: World, i: Interactable, dt: number): void;
  /** Merker, die einen Umzug der Mission überstehen */ keep?: Keep;
  /** Antwort auf einen Dialog dieses Ereignisses */ choose?(w: World, playerId: number, option: string, i: Interactable): void;
}
const defs = new Map<string, EventDef>();
export const addEvent = (d: EventDef) => { if (defs.has(d.id)) throw new Error(`Ereignis doppelt: ${d.id}`); defs.set(d.id, d); };
export const eventDef = (id: string) => defs.get(id);
export const allEvents = () => [...defs.values()];
