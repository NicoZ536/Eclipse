import { BTN } from '../../contracts/sim';
import type { Actor } from '../../contracts/sim';
import type { World } from '../World';
import { dist } from '../../core/math';
import { playAnim, refundCast } from './actions';
import { fv } from './effects';

export const REVIVE_TIME = 3, BLEEDOUT = 45, REVIVE_RANGE = 2.2;
/** So lange liegt ein Begleiter ohne Hilfe, bevor er sich selbst aufrafft. */
const COMPANION_RISE = 20;

export function knockDown(w: World, a: Actor) {
  if (w.state.run.phase === 'hub') { a.hp = a.stats.maxHp; return; }
  refundCast(a); for (const s of [...a.statuses]) w.clearStatus(a, s.id);
  a.hp = 0; a.downed = true; a.revive = 0; a.bleedout = BLEEDOUT; a.action = null; a.guarding = false; a.shield = 0; a.vx = a.vz = a.kx = a.kz = 0; a.y = 0; a.mem.dash = a.mem.sure = undefined;
  playAnim(a, 'downed'); if (a.kind === 'player') w.lootOf(a.id).downs++; w.emit({ type: 'downed', actorId: a.id });
}
export function reviveActor(w: World, a: Actor, byId: number, frac = 0.4) {
  if (!a.downed || a.dead) return;
  a.downed = false; a.revive = 0; a.hp = a.stats.maxHp * Math.min(1, frac + fv(w.actor(byId), 'revive_hp') / 100); a.poise = a.maxPoise; a.stamina = Math.max(a.stamina, a.stats.maxStamina * 0.5);
  playAnim(a, 'revive', 0.8); w.status(a, 'invulnerable', 1.5); w.emit({ type: 'revived', actorId: a.id, byId });
}
function bleedOut(w: World, a: Actor) {
  a.dead = true; a.deadT = 0; w.emit({ type: 'death', actorId: a.id, killerId: 0, kind: a.kind, defId: a.defId, x: a.x, z: a.z, elite: false, boss: false });
}
/** Wer gerade zuschlägt, zaubert, ausweicht oder betäubt ist, hilft in diesem Moment nicht. */
const isReviving = (w: World, h: Actor, a: Actor) => h !== a && w.isAlive(h) && dist(h.x, h.z, a.x, a.z) < REVIVE_RANGE
  && (h.kind === 'player' ? !h.action && !w.has(h, 'stun') && !w.has(h, 'freeze') && !!((w.inputs.get(h.id)?.buttons ?? 0) & BTN.interact) : h.mem.reviving === a.id);

/** Wiederbelebung: Spieler halten Interagieren, Begleiter setzen `mem.reviving = zielId`. Die Blutungszeit ruht währenddessen. */
export function updateDowned(w: World, dt: number) {
  if (w.state.run.phase !== 'active') return;
  const heroes = w.heroes;
  for (const a of heroes) {
    if (!a.downed || a.dead) continue;
    const by = heroes.find((h) => isReviving(w, h, a));
    if (by) { a.revive += (dt / REVIVE_TIME) * (1 + fv(by, 'revive_speed') / 100); if (a.revive >= 1) reviveActor(w, a, by.id); continue; }
    a.revive = Math.max(0, a.revive - dt * 0.5); a.bleedout -= dt;
    if (a.kind === 'player') { if (a.bleedout <= 0) bleedOut(w, a); } else if (a.bleedout < BLEEDOUT - COMPANION_RISE) reviveActor(w, a, 0, 0.5);
  }
  const players = heroes.filter((h) => h.kind === 'player');
  if (!players.length) return;
  const helper = heroes.some((h) => h.kind === 'companion' && w.isAlive(h));
  if (players.every((p) => p.dead) || (players.every((p) => p.dead || p.downed) && !helper)) w.endRun(false);
}
