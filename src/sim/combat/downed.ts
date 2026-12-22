import { BTN } from '../../contracts/sim';
import type { Actor } from '../../contracts/sim';
import type { World } from '../World';
import { dist } from '../../core/math';
import { playAnim } from './actions';

export const REVIVE_TIME = 3, BLEEDOUT = 45;
export function knockDown(w: World, a: Actor) {
  if (w.state.run.phase === 'hub') { a.hp = a.stats.maxHp; return; }
  a.hp = 0; a.downed = true; a.revive = 0; a.bleedout = BLEEDOUT; a.action = null; a.statuses = []; a.guarding = false; a.shield = 0; a.vx = a.vz = a.kx = a.kz = 0;
  playAnim(a, 'downed'); if (a.kind === 'player') w.lootOf(a.id).downs++; w.emit({ type: 'downed', actorId: a.id });
}
export function reviveActor(w: World, a: Actor, byId: number, frac = 0.4) {
  a.downed = false; a.revive = 0; a.hp = a.stats.maxHp * frac; playAnim(a, 'revive', 0.8); w.status(a, 'invulnerable', 1.5); w.emit({ type: 'revived', actorId: a.id, byId });
}
/** Wiederbelebung: Spieler halten Interagieren, Begleiter setzen `mem.reviving = zielId`. */
export function updateDowned(w: World, dt: number) {
  if (w.state.run.phase !== 'active') return;
  const heroes = w.heroes, players = heroes.filter((h) => h.kind === 'player');
  for (const a of heroes) {
    if (!a.downed || a.dead) continue;
    const by = heroes.find((h) => h !== a && w.isAlive(h) && dist(h.x, h.z, a.x, a.z) < 2.2 && (h.kind === 'player' ? !!((w.inputs.get(h.id)?.buttons ?? 0) & BTN.interact) : h.mem.reviving === a.id));
    if (by) { a.revive += dt / REVIVE_TIME; if (a.revive >= 1) reviveActor(w, a, by.id); }
    else { a.revive = Math.max(0, a.revive - dt * 0.5); if (a.kind === 'player') { a.bleedout -= dt; if (a.bleedout <= 0) a.dead = true; } else { a.bleedout -= dt; if (a.bleedout < BLEEDOUT - 20) reviveActor(w, a, 0, 0.5); } }
  }
  if (players.length && players.every((p) => p.dead || p.downed) && !heroes.some((h) => h.kind === 'companion' && w.isAlive(h))) w.endRun(false);
  if (players.length && players.every((p) => p.dead)) w.endRun(false);
}
