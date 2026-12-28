import { BTN } from '../../contracts/sim';
import type { Actor, Interactable } from '../../contracts/sim';
import type { World } from '../World';
import { dist } from '../../core/math';
import { InteractableHandlers } from '../registry';
import './handlers';
import { takenBy } from './taken';

/** Nächstes benutzbares Objekt – auch von der UI für die Aktionsanzeige verwendet (nur `state`-Daten nötig). */
export function nearestInteractable(list: Interactable[], x: number, z: number, /** für diesen Spieler */ who?: number): Interactable | null {
  /* Liegt eine Auftragslast neben einem Bewohner, geht sie vor: Reden kann man einen Schritt weiter. */ const shy = list.some((i) => i.kind === 'quest' && i.state !== 2 && !!i.prompt) ? 1.4 : 0;
  let best: Interactable | null = null, bd = Infinity;
  for (const i of list) { if (i.state === 2 || !i.prompt || (who !== undefined && takenBy(i, who)) || i.data.wait /* erst ist der Ablauf dran (quests/beats) */) continue; const d = dist(i.x, i.z, x, z) - i.radius - (i.data?.sled ? 1 : 0) /* Der Schlitten steht oft neben anderem, das im Kampf gesperrt ist: Er geht vor */, rank = d + (i.kind === 'npc' ? shy : 0); if (d < (i.data?.sled ? 0.4 : 1.4) && rank < bd) { bd = rank; best = i; } }
  return best;
}
/** Hände je Objekt in diesem Tick: Ab der dritten geht es nicht mehr schneller. */ const hands = new Map<number, number>();
function fallenNear(w: World, a: Actor): boolean { for (const h of w.heroes) if (h.downed && !h.dead && dist(h.x, h.z, a.x, a.z) < 2.2) return true; return false; }
export function updateInteractables(w: World, dt: number) {
  const list = w.state.interactables;
  for (const i of list) InteractableHandlers.find(i.kind)?.tick?.(w, i, dt);
  hands.clear();
  // Nach dem Laufende bleibt alles zu: Was eine Truhe jetzt noch auswürfe, läge beim Übergang zur Auswertung auf dem Boden. Aufsammeln geht weiter.
  const { phase } = w.state.run, over = phase === 'victory' || phase === 'failed';
  if (!over) for (const a of w.players) {
    const b = w.inputs.get(a.id)?.buttons ?? 0, held = !!(b & BTN.interact), was = !!a.mem.interactHeld; a.mem.interactHeld = held;
    if (!held || !w.isAlive(a)) { a.mem.interactLock = false; continue; }
    if (a.mem.interactLock || fallenNear(w, a)) continue;
    const i = nearestInteractable(list, a.x, a.z, a.id), h = i && InteractableHandlers.find(i.kind); if (!i || !h || (h.canUse && !h.canUse(w, i, a))) continue;
    if (i.hold > 0) { const n = (hands.get(i.id) ?? 0) + 1; hands.set(i.id, n); if (n < 3) i.progress += (dt / i.hold) * (a.mem.quick && (i.kind === 'firebowl' || i.data.shovel || i.data.sled) ? a.mem.quick : 1) * (a.mem.lightPerk?.shears && (i.kind === 'sun_cloth' || i.kind === 'sun_shutter' || i.data.dusk || i.data.veil) ? 2 : 1); if (i.progress < 1) continue; } else if (was) continue;
    i.progress = 0; a.mem.interactLock = true; use(w, i, a);
  }
  for (const i of list) if (i.progress > 0 && !hands.has(i.id)) i.progress = Math.max(0, i.progress - dt * 2);
}
export function use(w: World, i: Interactable, by: Actor) { w.emit({ type: 'interact', actorId: by.id, interactableId: i.id, kind: i.kind }); InteractableHandlers.get(i.kind).use(w, i, by); }
