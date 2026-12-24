/** Gemeinsames der Gegner im Land im Morgen: Tücher als Schutz, helle Plätze suchen, meiden, ansagen und zuhängen. Regel: sim/world/light. */
import type { EffectDef } from '../../contracts/defs';
import type { Actor, Interactable } from '../../contracts/sim';
import type { World } from '../World';
import { angleTo, dist } from '../../core/math';
import { covers, isLit, setCover } from '../world/light';
import { navOf } from './nav';

/** Das Leintuch eines Tuchgängers: Ein schwerer Treffer reißt es herunter, bevor der Schaden zählt. */
export const VEIL_EFFECT: EffectDef = { id: 'ai_veil', incoming: ({ a, heavy }) => { if (heavy && a.mem.veiled && a.shield > 0) { a.shield = 0; a.mem.tornBy = 'heavy'; } return 1; } };

/** Sagt an, dass ein heller Platz verdunkelt wird. Der Schatten verschwindet sofort, wenn der Gegner dabei unterbrochen wird. */
export function foretell(w: World, a: Actor, i: Interactable, dur: number) {
  const id = a.action?.id; w.spawnZone({ look: 'shade_falling', element: 'shadow', team: a.team, ownerId: a.id, x: i.x, z: i.z, rot: i.rot, shape: { k: 'circle', r: 2.2 }, arm: 0, life: dur, tags: ['mark'], mem: { onTick: (w2: World, z: { mem: Record<string, any> }) => { const b = w2.actor(a.id); if (!b || b.dead || b.action?.id !== id || i.state !== 1) z.mem.done = true; } } });
}
/** Hängt einen hellen Platz zu. Das Tuch liegt sichtbar darüber, bis jemand den Platz wieder öffnet. */
export function shroud(w: World, a: Actor, i: Interactable): boolean {
  if (i.state !== 1) return false; setCover(w, i, false, a);
  w.spawnZone({ look: 'shade_cloth', element: 'shadow', team: 'heroes', ownerId: 0, x: i.x, z: i.z, rot: i.rot, shape: i.kind === 'sun_cloth' ? { k: 'circle', r: 1.5 } : { k: 'rect', l: 2.4, w: 4 }, arm: 0, life: 1e6, tags: ['mark', 'shade'], mem: { onTick: (_w: World, z: { mem: Record<string, any> }) => { if (i.state === 1) z.mem.done = true; } } });
  return true;
}
/** Plätze, um die ein Boss kämpft: die mit `data.arena`, sonst alle in seinem Raum */
export function arenaCovers(w: World, c: { x: number; z: number; r: number }): Interactable[] { const all = covers(w).filter((i) => dist(i.x, i.z, c.x, c.z) < c.r + 2), own = all.filter((i) => i.data.arena); return own.length ? own : all; }

/** Nächste dunkle Stelle, die erreichbar ist und nicht beim Ziel liegt; null, wenn ringsum alles hell ist */
export function shadeNear(w: World, a: Actor, away: { x: number; z: number } | null, max = 12): { x: number; z: number } | null {
  const n = navOf(w), base = away ? angleTo(away.x, away.z, a.x, a.z) : a.facing;
  for (let r = 1.5; r <= max; r += 1.5) for (let k = 0; k < 12; k++) { const an = base + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 6), x = a.x + Math.sin(an) * r, z = a.z + Math.cos(an) * r; if ((away && dist(x, z, away.x, away.z) < 2.5) || isLit(w, x, z, a.radius) || !n.fits(x, z, a.radius) || !n.walkable(a.x, a.z, x, z, a.radius)) continue; return { x, z }; }
  return null;
}
