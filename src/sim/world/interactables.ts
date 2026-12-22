import { BTN } from '../../contracts/sim';
import type { Actor, Interactable } from '../../contracts/sim';
import type { World } from '../World';
import { dist } from '../../core/math';
import { InteractableHandlers } from '../registry';
import './handlers';

/** Nächstes benutzbares Objekt – auch von der UI für die Aktionsanzeige verwendet (nur `state`-Daten nötig). */
export function nearestInteractable(list: Interactable[], x: number, z: number): Interactable | null {
  let best: Interactable | null = null, bd = Infinity;
  for (const i of list) { if (i.state === 2 || !i.prompt) continue; const d = dist(i.x, i.z, x, z) - i.radius; if (d < 1.4 && d < bd) { bd = d; best = i; } }
  return best;
}
export function updateInteractables(w: World, dt: number) {
  const list = w.state.interactables;
  for (const i of list) InteractableHandlers.find(i.kind)?.tick?.(w, i, dt);
  const active = new Map<number, number>(); // Hände je Objekt: Ab der dritten geht es nicht mehr schneller.
  for (const a of w.players) {
    const b = w.inputs.get(a.id)?.buttons ?? 0, held = !!(b & BTN.interact), was = !!a.mem.interactHeld; a.mem.interactHeld = held;
    if (!held || !w.isAlive(a)) { a.mem.interactLock = false; continue; }
    if (a.mem.interactLock || w.heroes.some((h) => h.downed && !h.dead && dist(h.x, h.z, a.x, a.z) < 2.2)) continue;
    const i = nearestInteractable(list, a.x, a.z), h = i && InteractableHandlers.find(i.kind); if (!i || !h || (h.canUse && !h.canUse(w, i, a))) continue;
    if (i.hold > 0) { const hands = (active.get(i.id) ?? 0) + 1; active.set(i.id, hands); if (hands < 3) i.progress += dt / i.hold; if (i.progress < 1) continue; } else if (was) continue;
    i.progress = 0; a.mem.interactLock = true; use(w, i, a);
  }
  for (const i of list) if (i.progress > 0 && !active.has(i.id)) i.progress = Math.max(0, i.progress - dt * 2);
}
export function use(w: World, i: Interactable, by: Actor) { w.emit({ type: 'interact', actorId: by.id, interactableId: i.id, kind: i.kind }); InteractableHandlers.get(i.kind).use(w, i, by); }
