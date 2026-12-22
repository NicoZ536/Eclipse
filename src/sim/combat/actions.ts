import type { AnimClip } from '../../contracts/ids';
import type { Actor, ActionState, Shape } from '../../contracts/sim';
import type { AbilityCtx, AbilityDef, HitSpec } from '../../contracts/defs';
import type { World } from '../World';
import { Abilities } from '../registry';
import { angleDiff, angleTo, clamp, dist } from '../../core/math';
import { face } from '../movement';
import { runEffects } from './effects';

export function playAnim(a: Actor, clip: AnimClip, dur = 0) { a.anim.clip = clip; a.anim.t = 0; a.anim.dur = dur; a.anim.seq = (a.anim.seq + 1) & 0xffff; }
export function setAction(a: Actor, id: string, windup: number, active: number, recover: number, clip: AnimClip, aim = a.facing) {
  a.action = { id, phase: windup > 0 ? 'windup' : active > 0 ? 'active' : 'recover', t: 0, windup, active, recover, aim, aimX: a.x + Math.sin(aim) * 3, aimZ: a.z + Math.cos(aim) * 3, targetId: 0, hit: 0 };
  a.mem.armored = false; playAnim(a, clip, windup + active + recover);
}

/** Trifft eine Form (verankert bei x/z, Richtung rot) einen Kreis? */
export function shapeHits(s: Shape, x: number, z: number, rot: number, tx: number, tz: number, tr: number): boolean {
  const dx = tx - x, dz = tz - z, fx = Math.sin(rot), fz = Math.cos(rot);
  if (s.k === 'circle') { const o = s.offset ?? 0; return Math.hypot(dx - fx * o, dz - fz * o) <= s.r + tr; }
  if (s.k === 'ring') { const d = Math.hypot(dx, dz); return d <= s.r + tr && d >= s.inner - tr; }
  if (s.k === 'cone') { const d = Math.hypot(dx, dz); if (d > s.r + tr) return false; if (d <= tr + 0.4) return true; return Math.abs(angleDiff(rot, Math.atan2(dx, dz))) <= s.arc / 2 + Math.asin(clamp(tr / d, 0, 1)) * 0.8; }
  const f = dx * fx + dz * fz - (s.offset ?? 0), side = Math.abs(dx * fz - dz * fx); return f >= -tr && f <= s.l + tr && side <= s.w / 2 + tr;
}
export function hitShape(w: World, a: Actor, s: Shape, x: number, z: number, rot: number): Actor[] {
  const reach = s.k === 'rect' ? s.l + s.w + (s.offset ?? 0) : s.r + (s.k === 'circle' ? s.offset ?? 0 : 0);
  return w.query(x, z, reach, (b) => b.team !== a.team && shapeHits(s, x, z, rot, b.x, b.z, b.radius));
}

export function cooldownOf(a: Actor, d: AbilityDef) { return d.cooldown * (1 - clamp(a.stats.cdr, 0, 0.5)); }
export function canCast(w: World, a: Actor, d: AbilityDef): 'ok' | 'cooldown' | 'energy' | 'stamina' | 'none' {
  if (a.dead || a.downed || w.has(a, 'stun') || w.has(a, 'freeze')) return 'none';
  if (w.has(a, 'silence') && (d.slot === 'active' || d.slot === 'ultimate')) return 'none';
  if ((a.cooldowns[d.id] ?? 0) > 0) return 'cooldown';
  if (d.slot === 'ultimate' && a.kind === 'player' && a.ult < 100) return 'energy';
  if (d.energy && a.energy < d.energy) return 'energy';
  if (d.stamina && a.stamina < Math.min(d.stamina, 5)) return 'stamina';
  return 'ok';
}
/** Startet eine Fähigkeit, wenn erlaubt. Bricht eine laufende Aktion nur in deren Ausklang ab. */
export function tryCast(w: World, a: Actor, id: string, aimX: number, aimZ: number, targetId: number): boolean {
  const d = Abilities.get(id); if (canCast(w, a, d) !== 'ok') return false;
  if (a.action && a.action.phase !== 'recover') return false;
  if (a.action && (a.action.id === 'stagger' || a.action.id === 'hit')) return false;
  if (d.energy) a.energy -= d.energy; if (d.stamina) a.stamina = Math.max(0, a.stamina - d.stamina); if (d.slot === 'ultimate' && a.kind === 'player') a.ult = 0;
  if (d.cooldown) a.cooldowns[d.id] = cooldownOf(a, d);
  const target = targetId ? w.actor(targetId) ?? null : null;
  if (d.aim === 'target' && target) { aimX = target.x; aimZ = target.z; }
  let aim = d.aim === 'self' ? a.facing : dist(a.x, a.z, aimX, aimZ) > 0.05 ? angleTo(a.x, a.z, aimX, aimZ) : a.facing;
  if (d.aim === 'point') { const r = dist(a.x, a.z, aimX, aimZ); if (r > d.range) { aimX = a.x + Math.sin(aim) * d.range; aimZ = a.z + Math.cos(aim) * d.range; } }
  const sp = d.hasted ? 1 / a.stats.attackSpeed : 1;
  setAction(a, d.id, d.windup * sp, d.active * sp, d.recover * sp, d.anim, aim);
  const act = a.action!; act.aimX = aimX; act.aimZ = aimZ; act.targetId = targetId; a.facing = a.kind === 'player' ? aim : a.facing; a.mem.armored = !!d.armored;
  a.guarding = false;
  const c = ctx(w, a, d, act); d.onStart?.(c); w.emit({ type: 'cast', actorId: a.id, ability: d.id, phase: 'windup' });
  runEffects(w, a, 'onCast', { ability: d });
  if (act.phase === 'active') { d.onActive?.(c); w.emit({ type: 'cast', actorId: a.id, ability: d.id, phase: 'active' }); }
  return true;
}
const ctx = (w: World, a: Actor, def: AbilityDef, act: ActionState): AbilityCtx => ({ w, a, def, aim: act.aim, aimX: act.aimX, aimZ: act.aimZ, target: act.targetId ? w.actor(act.targetId) ?? null : null });

export function applyHit(w: World, a: Actor, def: AbilityDef, h: HitSpec, aim: number, aimX: number, aimZ: number): Actor[] {
  const x = h.origin === 'aim' ? aimX : a.x, z = h.origin === 'aim' ? aimZ : a.z, el = h.element ?? def.element;
  const list = hitShape(w, a, h.shape, x, z, aim), tags = [...def.tags, ...(h.tags ?? [])];
  if (h.fx) w.emit({ type: 'fx', fx: h.fx, x: h.shape.k === 'circle' && h.shape.offset ? x + Math.sin(aim) * h.shape.offset : x, z: h.shape.k === 'circle' && h.shape.offset ? z + Math.cos(aim) * h.shape.offset : z, r: h.shape.k === 'rect' ? h.shape.l : h.shape.r, element: el, dir: aim });
  for (const t of list) w.damage(a, t, { amount: h.damage, element: el, heavy: h.heavy, tags, knockback: h.knockback, poise: h.poise, status: h.status, x, z, unblockable: def.unblockable });
  return list;
}

const DODGE = { time: 0.42, iframes: 0.3, dist: 4.6, stamina: 28 };
export { DODGE };
export function startDodge(w: World, a: Actor, dir: number): boolean {
  if (a.stamina < DODGE.stamina * 0.6 || w.has(a, 'root') || w.has(a, 'stun') || w.has(a, 'freeze') || a.dead || a.downed) return false;
  if (a.action && (a.action.id === 'dodge' || a.action.id === 'stagger')) return false;
  a.stamina = Math.max(0, a.stamina - DODGE.stamina); setAction(a, 'dodge', 0, DODGE.iframes, DODGE.time - DODGE.iframes, 'dodge', dir); a.facing = dir; a.guarding = false;
  w.emit({ type: 'dodge', actorId: a.id }); runEffects(w, a, 'onDodge', {}); return true;
}

/** Führt Absichten aus, treibt Aktionen voran, setzt Wunschgeschwindigkeit, regeneriert Werte. */
export function updateActions(w: World, dt: number) {
  for (const a of w.state.actors) {
    a.anim.t += dt; if (a.dead) continue;
    for (const k in a.cooldowns) { const v = a.cooldowns[k]! - dt; if (v <= 0) delete a.cooldowns[k]; else a.cooldowns[k] = v; }
    if (a.downed) { a.vx = a.vz = 0; a.action = null; continue; }
    const i = a.intent, held = w.has(a, 'stun') || w.has(a, 'freeze');
    if ((a.mem.poiseT = (a.mem.poiseT ?? 0) - dt) <= 0) a.poise = Math.min(a.maxPoise, a.poise + a.maxPoise * 0.5 * dt);
    if (held) { a.vx = a.vz = 0; if (a.action && !a.boss) a.action = null; if (a.anim.clip !== 'stun') playAnim(a, 'stun'); continue; }
    a.hp = Math.min(a.stats.maxHp, a.hp + a.stats.hpRegen * dt); a.energy = Math.min(a.stats.maxEnergy, a.energy + a.stats.energyRegen * dt);

    if (i.dodge) startDodge(w, a, Math.hypot(i.mx, i.mz) > 0.1 ? Math.atan2(i.mx, i.mz) : a.facing);
    else if (i.cast) tryCast(w, a, i.cast, i.aimX, i.aimZ, i.targetId);
    const wasGuard = a.guarding; a.guarding = i.guard && !a.action && a.stamina > 0; a.mem.guardT = a.guarding ? (wasGuard ? a.mem.guardT + dt : 0) : undefined;

    let mv = 1; const act = a.action;
    if (act) {
      act.t += dt; const d = Abilities.find(act.id); mv = d ? d.move ?? 0 : 0;
      if (d && act.phase === 'windup' && d.turn) { const t = act.targetId ? w.actor(act.targetId) : null; if (t && d.aim !== 'point') { act.aimX = t.x; act.aimZ = t.z; } face(a, angleTo(a.x, a.z, act.aimX, act.aimZ), d.turn, dt); act.aim = a.facing; }
      else if (d && act.phase === 'windup') face(a, act.aim, 14, dt);
      const c = d ? ctx(w, a, d, act) : null;
      if (act.phase === 'windup' && act.t >= act.windup) { act.phase = 'active'; if (d) { d.onActive?.(c!); w.emit({ type: 'cast', actorId: a.id, ability: d.id, phase: 'active' }); } }
      if (act.phase === 'active' && a.action === act) {
        const t = act.t - act.windup, k = d && d.active > 0 ? act.active / d.active : 1;
        if (d) { d.onTick?.(c!, t, dt); while (d.hits && act.hit < d.hits.length && t >= d.hits[act.hit]!.at * k) { const h = d.hits[act.hit++]!; applyHit(w, a, d, h, act.aim, act.aimX, act.aimZ); if (a.action !== act) break; } }
        if (a.action === act && t >= act.active) { act.phase = 'recover'; if (d) { while (d.hits && act.hit < d.hits.length) applyHit(w, a, d, d.hits[act.hit++]!, act.aim, act.aimX, act.aimZ); d.onEnd?.(c!); } }
      }
      if (a.action === act && act.t >= act.windup + act.active + act.recover) a.action = null;
    }
    // Geschwindigkeit
    const slow = w.has(a, 'root') ? 0 : (w.has(a, 'chill') ? 0.65 : 1) * (w.has(a, 'slow') ? 0.6 : 1) * (w.has(a, 'haste') ? 1.25 : 1) * (a.guarding ? 0.45 : 1);
    const len = Math.min(1, Math.hypot(i.mx, i.mz)); const sprint = i.sprint && len > 0.3 && !a.action && a.stamina > 1;
    if (a.kind === 'player') a.stamina = sprint ? Math.max(0, a.stamina - 9 * dt) : a.guarding || a.action ? a.stamina : Math.min(a.stats.maxStamina, a.stamina + a.stats.staminaRegen * dt);
    let tx = i.mx * a.stats.moveSpeed * i.speed * mv * slow * (sprint ? 1.4 : 1), tz = i.mz * a.stats.moveSpeed * i.speed * mv * slow * (sprint ? 1.4 : 1);
    if (a.action?.id === 'dodge') { const s = (DODGE.dist / DODGE.time) * 1.25 * (1 - 0.5 * (a.action.t / DODGE.time)); a.vx = Math.sin(a.action.aim) * s; a.vz = Math.cos(a.action.aim) * s; }
    else if (a.action?.phase === 'active') { const d = Abilities.find(a.action.id); if (d?.lunge) { const s = d.lunge / Math.max(0.05, a.action.active); a.vx = Math.sin(a.action.aim) * s; a.vz = Math.cos(a.action.aim) * s; } else { a.vx = tx; a.vz = tz; } }
    else { const k = 1 - Math.exp(-(a.kind === 'player' ? 18 : 9) * dt); a.vx += (tx - a.vx) * k; a.vz += (tz - a.vz) * k; }
    if (!a.action) {
      if (i.face !== null) face(a, i.face, 12, dt); else if (len > 0.1) face(a, Math.atan2(i.mx, i.mz), a.kind === 'player' ? 16 : 8, dt);
      const v = Math.hypot(a.vx, a.vz), clip: AnimClip = a.guarding ? 'guard' : v < 0.4 ? 'idle' : sprint ? 'sprint' : v < 2.2 ? 'walk' : 'run';
      if (a.anim.clip !== clip) playAnim(a, clip);
    }
  }
}
