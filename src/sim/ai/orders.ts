/**
 * Lagebefehle: Bossmechaniken sagen Begleitern (und Testspielern), was jetzt zählt.
 * hold = Punkte gleichzeitig besetzen, safe = einen der Punkte aufsuchen, near = beim Spieler bleiben, apart = Abstand halten.
 */
import type { World } from '../World';
export interface OrderPoint { x: number; z: number; r: number; /** erledigt, muss nicht mehr besetzt werden */ done?: boolean }
export interface Order { kind: 'hold' | 'safe' | 'near' | 'apart'; points: OrderPoint[]; r: number; until: number; by: number }
export function giveOrder(w: World, o: Omit<Order, 'until'> & { dur: number }): Order { const { dur, ...r } = o; return (w.mem.order = { ...r, until: w.state.time + dur }); }
export function currentOrder(w: World): Order | null { const o = w.mem.order as Order | undefined; return o && o.until > w.state.time && w.isAlive(w.actor(o.by)) ? o : null; }
export function clearOrder(w: World) { w.mem.order = undefined; }
