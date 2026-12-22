import type { World } from '../World';
import { Brains, Companions, Enemies, Summons } from '../registry';
import './brains';

/** Schreibt für alle nicht vom Spieler gesteuerten Akteure `intent`. */
export function runAI(w: World, dt: number) {
  for (const a of w.state.actors) {
    if (a.kind === 'player' || a.dead) continue;
    const i = a.intent; i.cast = null; i.dodge = false; i.guard = false; i.sprint = false; i.mx = i.mz = 0; i.speed = 1; i.face = null;
    if (a.downed) continue;
    if (a.kind === 'summon' && (a.mem.life -= dt) <= 0) { a.dead = true; w.emit({ type: 'fx', fx: 'summon_fade', x: a.x, z: a.z, r: 1, element: 'spirit' }); continue; }
    const id = a.kind === 'enemy' ? Enemies.get(a.defId).brain : a.kind === 'companion' ? Companions.get(a.defId).brain : Summons.get(a.defId).brain;
    (Brains.find(id) ?? Brains.get('basic'))(w, a, dt);
  }
}
