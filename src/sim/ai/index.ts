import type { Actor } from '../../contracts/sim';
import type { World } from '../World';
import { Brains, Companions, EliteMods, Enemies, Summons, kinOf } from '../registry';
import { attachPassives } from './passives';
import { navOf } from './nav';
import { AFTERMATH } from './enemies';
import { holdOutside } from './tactics';
import './companions';
import './frost';
import './light';
import './morning';
import './undercity';
import './soldiers';
import './chain';
import './mistsea';
import './summons';
import './bosses';
import './midbosses';
import { endBoss } from './bosses/core';
import { endMidboss } from './midbosses/core';
import { layInWait } from './soldierKit';
import { insight } from './insight';
import { temper } from './temper';
import { tryExtra } from './extra';

/** Schreibt für alle nicht vom Spieler gesteuerten Akteure `intent`. */
export function runAI(w: World, dt: number) {
  navOf(w);
  for (const a of w.state.actors) {
    if (a.kind === 'player') continue;
    if (a.dead) { if (a.kind === 'enemy' && !a.mem.buried) bury(w, a); if (a.fallen) layInWait(w, a); continue; }
    const i = a.intent; i.cast = null; i.dodge = false; i.guard = false; i.sprint = false; i.mx = i.mz = 0; i.speed = 1; i.face = null;
    if (a.downed || (a.kind === 'companion' && w.has(a, 'aboard'))) { a.mem.reviving = 0; continue; }
    if (a.kind === 'summon' && (a.mem.life -= dt) <= 0) { a.dead = true; w.emit({ type: 'fx', fx: 'summon_fade', x: a.x, z: a.z, r: 1, element: 'spirit' }); continue; }
    if (a.kind === 'enemy') {
      if (!a.mem.awakened) { a.mem.awakened = true; seasoned(a); attachPassives(w, a); for (const id of a.elite) EliteMods.find(id)?.onSpawn?.(w, a); }
      for (const id of a.elite) EliteMods.find(id)?.onTick?.(w, a, dt);
      if (w.has(a, 'stun') || w.has(a, 'freeze')) continue;
    }
    const id = (a.mem.brain as string | undefined) ?? temper(a, 'brain') ?? (a.kind === 'enemy' ? Enemies.get(a.defId).brain : a.kind === 'companion' ? Companions.get(a.defId).brain : Summons.get(a.defId).brain);
    if (a.mem.brain || !tryExtra(w, a)) Brains.get(id)(w, a, dt);
    if (a.kind === 'enemy') holdOutside(w, a);
    insight.ear?.done(a);
  }
}
/**
 * Ausrüstung wächst schneller als die Stufe: Gegner halten mit einer eigenen Kurve Schritt, geeicht an simulierten Spielständen.
 * Ab Stufe 30 (Höchststufe der Helden) übernehmen die Schwierigkeitsgrade.
 */
export const gearCurve = (level: number) => 1 + (Math.min(level, 30) - 1) * 0.09;
function seasoned(a: Actor) {
  if (a.defId === 'training_dummy') return; const k = gearCurve(a.level); if (k === 1) return;
  a.stats.maxHp = Math.round(a.stats.maxHp * k); a.hp *= k; a.shield *= k; a.stats.power *= k;
}
/** Einmalig nach dem Tod: Elite-Nachwirkungen, herrenlose Helfer vergehen. */
function bury(w: World, a: Actor) {
  if (a.boss) endBoss(w, a); if (a.midboss) endMidboss(w, a);
  a.mem.buried = true; if (!a.ownerId || w.actor(a.ownerId)?.dead === false) AFTERMATH[kinOf(a.defId)]?.(w, a); for (const id of a.elite) EliteMods.find(id)?.onDeath?.(w, a);
  for (const b of w.state.actors) if (b.ownerId === a.id && !b.dead && b.team === a.team) { b.dead = true; b.deadT = 0; b.action = null; w.emit({ type: 'fx', fx: 'summon_fade', x: b.x, z: b.z, r: 1, element: 'shadow' }); }
}
