import type { Element, } from '../../contracts/ids';
import type { Actor } from '../../contracts/sim';
import type { StatusApply } from '../../contracts/defs';
import type { World } from '../World';
import { angleTo, angleDiff, clamp } from '../../core/math';
import { setAction, playAnim } from './actions';
import { runEffects, mulEffects } from './effects';
import { checkSynergies } from './synergies';
import { knockDown } from './downed';

export interface DamageSpec {
  /** Koeffizient auf src.stats.power (oder absoluter Wert mit flat) */ amount: number; flat?: boolean;
  element: Element; heavy?: boolean; tags?: string[]; knockback?: number; poise?: number; status?: StatusApply[];
  /** Herkunftspunkt für Rückstoß/Blockrichtung; Standard: Position der Quelle */ x?: number; z?: number;
  dot?: boolean; canCrit?: boolean; unblockable?: boolean; /** Folgeschaden löst keine weiteren Effekte/Synergien aus */ secondary?: boolean;
}

export const armorFactor = (armor: number, level: number) => 1 - armor / (armor + 60 + 12 * level);

/** Zentrale Schadensberechnung. Gibt den tatsächlich verursachten Schaden zurück. */
export function dealDamage(w: World, src: Actor | null, t: Actor, s: DamageSpec): number {
  if (t.dead || t.downed || t.hp <= 0) return 0;
  if (w.has(t, 'invulnerable')) { if (!s.dot) w.emit({ type: 'miss', dstId: t.id, reason: 'invulnerable' }); return 0; }
  if (t.action?.id === 'dodge' && t.action.phase === 'active' && !s.dot) { w.emit({ type: 'miss', dstId: t.id, reason: 'dodge' }); return 0; }
  const ox = s.x ?? src?.x ?? t.x, oz = s.z ?? src?.z ?? t.z, dir = angleTo(ox, oz, t.x, t.z);
  let blocked = false;

  if (t.guarding && !s.dot && !s.unblockable && Math.abs(angleDiff(t.facing, dir + Math.PI)) < 1.2) {
    if (src && t.mem.guardT !== undefined && t.mem.guardT < 0.2) {
      w.emit({ type: 'parry', srcId: src.id, dstId: t.id, x: t.x, z: t.z });
      damagePoise(w, src, 60); runEffects(w, t, 'onParry', { source: src }); t.stamina = Math.min(t.stats.maxStamina, t.stamina + 15);
      return 0;
    }
    blocked = true;
  }

  let v = s.flat ? s.amount : s.amount * (src?.stats.power ?? 10);
  let crit = false;
  if (src && !s.dot) {
    crit = s.canCrit !== false && w.rng.chance(src.stats.critChance); if (crit) v *= src.stats.critDamage;
    if (!s.secondary) v *= mulEffects(w, src, 'outgoing', { target: t, element: s.element, heavy: !!s.heavy, tags: s.tags ?? [] });
  }
  if (src) { v *= 1 + (src.stats.elem[s.element] ?? 0); if (w.has(src, 'weaken')) v *= 0.75; if (w.has(src, 'empower')) v *= 1.3; if (w.has(src, 'enrage')) v *= 1.25; }
  v *= s.element === 'physical' ? armorFactor(t.stats.armor, src?.level ?? t.level) : 1 - clamp(t.stats.resist, 0, 0.75);
  if (w.has(t, 'vulnerable')) v *= 1.25; if (w.has(t, 'mark')) v *= 1.2; if (w.has(t, 'fortify')) v *= 0.5;
  v *= mulEffects(w, t, 'incoming', { source: src, element: s.element });
  if (blocked) { const cost = v * 0.6; v *= 0.2; t.stamina -= Math.min(45, cost); if (t.stamina <= 0) { t.stamina = 0; t.guarding = false; stagger(w, t); } }
  if (!s.flat || !s.dot) v *= w.rng.range(0.94, 1.06);
  v = Math.max(0, v);

  let shielded = false;
  if (t.shield > 0) { const ab = Math.min(t.shield, v); t.shield -= ab; v -= ab; shielded = ab > 0; }
  const amount = Math.min(t.hp, v); t.hp -= amount;
  w.emit({ type: 'hit', srcId: src?.id ?? 0, dstId: t.id, x: t.x, z: t.z, amount: Math.round(v), crit, element: s.element, heavy: !!s.heavy, blocked, shielded, dot: !!s.dot, dir });

  const owner = src ? ownerOf(w, src) : null;
  if (owner?.kind === 'player') w.lootOf(owner.id).damage += amount;
  if (src && src.team !== t.team) { (t.mem.threat ??= {})[src.id] = (t.mem.threat[src.id] ?? 0) + amount; t.mem.alert = true; if (!s.dot && src.stats.lifesteal > 0) healActor(w, src, src, amount * src.stats.lifesteal, true); if (!s.dot && src.kind === 'player') src.ult = Math.min(100, src.ult + 0.9 + (s.heavy ? 0.9 : 0)); }

  if (!s.dot && !blocked) {
    if (s.knockback) w.push(t, dir, s.knockback);
    damagePoise(w, t, s.poise ?? (s.heavy ? 34 : 12));
    for (const st of s.status ?? []) if (st.chance === undefined || w.rng.chance(st.chance)) w.status(t, st.id, st.dur, { src, stacks: st.stacks, value: st.value });
  }
  if (src && !s.dot && !s.secondary) {
    checkSynergies(w, src, t, s, amount);
    runEffects(w, src, 'onHit', { target: t, amount, crit, heavy: !!s.heavy, element: s.element, tags: s.tags ?? [] });
  }
  if (amount > 0) runEffects(w, t, 'onHurt', { source: src, amount });
  if (t.hp <= 0) { if (t.kind === 'player' || t.kind === 'companion') knockDown(w, t); else kill(w, t, src); }
  return amount;
}

export function ownerOf(w: World, a: Actor): Actor { return a.ownerId ? w.actor(a.ownerId) ?? a : a; }

export function kill(w: World, t: Actor, src: Actor | null) {
  if (t.dead) return;
  t.hp = 0; t.dead = true; t.deadT = 0; t.action = null; t.vx = t.vz = 0; playAnim(t, 'death', 1.2);
  w.emit({ type: 'death', actorId: t.id, killerId: src?.id ?? 0, kind: t.kind, defId: t.defId, x: t.x, z: t.z, elite: t.elite.length > 0, boss: !!t.boss });
  if (src) { const o = ownerOf(w, src); if (o.kind === 'player') w.lootOf(o.id).kills++; runEffects(w, src, 'onKill', { target: t }); }
}

/** Haltungsschaden; bei 0 taumelt das Ziel. */
export function damagePoise(w: World, t: Actor, v: number) {
  if (t.dead || t.downed) return;
  if (t.action && !t.action.id.startsWith('st') && t.mem.armored) v *= 0.25;
  t.poise -= v; t.mem.poiseT = 2.5;
  if (t.poise <= 0) { t.poise = t.maxPoise; stagger(w, t); }
  else if (t.kind === 'enemy' && !t.boss && !t.action && t.maxPoise < 120) setAction(t, 'hit', 0, 0, 0.22, 'hit');
}
export function stagger(w: World, t: Actor) {
  const d = t.boss ? 2.2 : t.kind === 'player' ? 0.5 : 0.9;
  setAction(t, 'stagger', 0, 0, d, 'stagger'); w.emit({ type: 'stagger', actorId: t.id });
}

export function healActor(w: World, src: Actor | null, t: Actor, amount: number, secondary = false): number {
  if (t.dead || t.downed || t.hp <= 0) return 0;
  if (src && !secondary) amount *= src.stats.healPower * mulEffects(w, src, 'healing', { target: t });
  if (w.has(t, 'curse')) amount *= 0.5;
  const v = Math.min(amount, t.stats.maxHp - t.hp); if (v <= 0) return 0;
  t.hp += v; if (v >= 1 || !secondary) w.emit({ type: 'heal', srcId: src?.id ?? 0, dstId: t.id, amount: Math.round(v) });
  if (src) { const o = ownerOf(w, src); if (o.kind === 'player') w.lootOf(o.id).healing += v; if (!secondary) runEffects(w, src, 'onHeal', { target: t, amount: v }); }
  return v;
}
