import { STATUS_MODS, statusFactor } from './status';
import { classKin } from '../../contracts/ids';
import type { AnimClip, ClassId } from '../../contracts/ids';
import type { Actor, ActionState } from '../../contracts/sim';
import type { AbilityCtx, AbilityDef, HitSpec } from '../../contracts/defs';
import type { World } from '../World';
import { Abilities } from '../registry';
import { angleDiff, angleTo, clamp, dist, hypot } from '../../core/math';
import { FIGHT, RULES, gripOf } from '../rules';
import { barredFor, temper } from '../ai/temper';
import { face, lineClear } from '../movement';
import { fv, runEffects } from './effects';
import { hitShape, shapeHits } from './shapes';
import { updateGuard } from './guard';
export { hitShape, shapeHits } from './shapes';

export function playAnim(a: Actor, clip: AnimClip, dur = 0) { a.anim.clip = clip; a.anim.t = 0; a.anim.dur = dur; a.anim.seq = (a.anim.seq + 1) & 0xffff; }
export function setAction(a: Actor, id: string, windup: number, active: number, recover: number, clip: AnimClip, aim = a.facing) {
  a.action = { id, phase: windup > 0 ? 'windup' : active > 0 ? 'active' : 'recover', t: 0, windup, active, recover, aim, aimX: a.x + Math.sin(aim) * 3, aimZ: a.z + Math.cos(aim) * 3, targetId: 0, hit: 0 };
  a.mem.armored = false; a.mem.cost = undefined; endDash(a); playAnim(a, clip, windup + active + recover);
}

// ------------------------------------------------------------ Fähigkeiten starten
/** Abklingzeit nach Werten und Talenten (`cd_<id>` = Verkürzung in Prozent). */
export function cooldownOf(a: Actor, d: AbilityDef) {
  // Zusammen höchstens 55 % Verkürzung, sonst werden Schutzfähigkeiten zum Dauerzustand.
  return (temper(a, 'cooldowns')?.[d.id] ?? d.cooldown) * (temper(a, 'cooldown') ?? 1) * Math.max(0.45, (1 - clamp(a.stats.cdr, 0, 0.5)) * (1 - clamp(fv(a, `cd_${d.id}`), 0, 80) / 100));
}
export function energyOf(a: Actor, d: AbilityDef) { return (d.energy ?? 0) * (1 - clamp(fv(a, `en_${d.id}`) + fv(a, 'st_thrift'), 0, 80) / 100); }
export function canCast(w: World, a: Actor, d: AbilityDef): 'ok' | 'cooldown' | 'energy' | 'stamina' | 'none' {
  if (a.dead || a.downed || w.has(a, 'stun') || w.has(a, 'freeze') || barredFor(a, d.id)) return 'none';
  // Verstummt: Helden ohne Fähigkeiten, Gegner ohne Magie. Körperliche Hiebe bleiben.
  if (w.has(a, 'silence') && (d.slot === 'active' || d.slot === 'ultimate' || (d.slot === 'enemy' && d.element !== 'physical'))) return 'none';
  if ((a.cooldowns[d.id] ?? 0) > 0) return 'cooldown';
  if (d.slot === 'ultimate' && a.kind === 'player' && a.ult < 100) return 'energy';
  if (d.energy && a.energy < energyOf(a, d)) return 'energy';
  if (d.stamina && a.stamina < Math.min(d.stamina, 8)) return 'stamina';
  return 'ok';
}

/** Laufender Vorstoß: verbleibende Strecke, Tempo und das Ziel, auf das die Nahkampf-Hilfe zielt. */
interface Lunge { left: number; speed: number; targetId: number }
/** Winkel, bis zu dem die Nahkampf-Hilfe eindreht. */
const ASSIST = 0.6;
/** Nahkampf-Hilfe: dreht leicht zum Ziel und endet kurz davor. Ziele hinter Wänden oder außerhalb der Schlagrichtung zählen nicht. */
function assistMelee(w: World, a: Actor, d: AbilityDef, aim: number, target: Actor | null): { aim: number; lunge: number; targetId: number } {
  const lunge = d.lunge ?? 0, reach = d.range + lunge + 0.6;
  const fits = (b: Actor) => { const p = w.seenBy(a, b); return b.team !== a.team && dist(a.x, a.z, p.x, p.z) < reach + b.radius && Math.abs(angleDiff(aim, angleTo(a.x, a.z, p.x, p.z))) < ASSIST && lineClear(w, a.x, a.z, p.x, p.z); };
  const t = target && w.standsFor(a, target) && fits(target) ? target : w.nearestTo(a, a.x, a.z, reach, fits);
  if (!t) return { aim, lunge, targetId: 0 };
  const p = w.seenBy(a, t); return { aim: angleTo(a.x, a.z, p.x, p.z), lunge: clamp(dist(a.x, a.z, p.x, p.z) - a.radius - t.radius - 0.35, 0, lunge * 1.8), targetId: t.id };
}

/** Startet eine Fähigkeit, wenn erlaubt. Bricht eine laufende Aktion nur in deren Ausklang ab. */
export function tryCast(w: World, a: Actor, id: string, aimX: number, aimZ: number, targetId: number): boolean {
  const d = Abilities.get(id); if (canCast(w, a, d) !== 'ok') return false;
  if (a.action && (a.action.phase !== 'recover' || a.action.id === 'stagger' || a.action.id === 'hit')) return false;
  const energy = energyOf(a, d);
  a.energy -= energy; if (d.stamina) a.stamina = Math.max(0, a.stamina - d.stamina);
  const ult = d.slot === 'ultimate' && a.kind === 'player' ? a.ult : 0; if (ult) a.ult = 0;
  const wait = cooldownOf(a, d); if (wait) a.cooldowns[d.id] = wait;
  const target = targetId ? w.actor(targetId) ?? null : null;
  if (d.aim === 'target' && target) { aimX = target.x; aimZ = target.z; }
  let aim = d.aim === 'self' ? a.facing : dist(a.x, a.z, aimX, aimZ) > 0.05 ? angleTo(a.x, a.z, aimX, aimZ) : a.facing;
  if (d.aim === 'point' && dist(a.x, a.z, aimX, aimZ) > d.range) { aimX = a.x + Math.sin(aim) * d.range; aimZ = a.z + Math.cos(aim) * d.range; }
  let lunge = d.lunge ?? 0, assisted = 0;
  if (a.kind === 'player' && d.lunge && !d.tags.includes('ranged')) ({ aim, lunge, targetId: assisted } = assistMelee(w, a, d, aim, target));
  const sp = d.hasted ? 1 / a.stats.attackSpeed : 1;
  setAction(a, d.id, d.windup * sp, d.active * sp, d.recover * sp, d.anim, aim);
  const act = a.action!; act.aimX = aimX; act.aimZ = aimZ; act.targetId = targetId;
  if (a.kind === 'player') a.facing = aim;
  a.mem.lunge = d.lunge ? { left: lunge, speed: Math.max(lunge, d.lunge) / Math.max(0.05, act.active), targetId: assisted } satisfies Lunge : undefined;
  a.mem.armored = !!d.armored; a.mem.cost = { id: d.id, energy, ult }; a.guarding = false;
  const c = ctx(w, a, d, act); d.onStart?.(c); w.emit({ type: 'cast', actorId: a.id, ability: d.id, phase: 'windup' });
  runEffects(w, a, 'onCast', { ability: d });
  if (act.phase === 'active') begin(w, a, d, c);
  return true;
}
/** Wird eine Fähigkeit im Ausholen abgebrochen, kommen Energie/Ultimate zurück und die Abklingzeit fällt auf 1 s. */
export function refundCast(a: Actor) {
  const c = a.mem.cost as { id: string; energy: number; ult: number } | undefined;
  if (a.kind !== 'player' || !c || a.action?.id !== c.id || a.action.phase !== 'windup') return;
  a.energy = Math.min(a.stats.maxEnergy, a.energy + c.energy); if (c.ult) a.ult = c.ult;
  if ((a.cooldowns[c.id] ?? 0) > 1) a.cooldowns[c.id] = 1;
}
const ctx = (w: World, a: Actor, def: AbilityDef, act: ActionState): AbilityCtx => ({ w, a, def, aim: act.aim, aimX: act.aimX, aimZ: act.aimZ, target: act.targetId ? w.actor(act.targetId) ?? null : null });
/**
 * Vorstoß eines Gegners: Seine Warnfläche liegt vom Absprung aus fest am Boden (render/fx/telegraphs). Drängt ihn unterwegs etwas ab
 * oder rollt er aus, trifft er trotzdem nur, wer darin steht.
 */
export function promised(a: Actor, d: AbilityDef, aim: number, t: Actor) { const o = a.mem.from as { id: string; x: number; z: number } | undefined; return !d.telegraph || o?.id !== d.id || shapeHits(d.telegraph, o.x, o.z, aim, t.x, t.z, t.radius); }
/** Ebenso ehrlich in der Gegenrichtung: Auf der gezeigten Bahn trifft er auch, an wem er schon vorbei ist. Weiter als bis zu ihm selbst reicht das nicht, denn eine Wand kann ihn aufgehalten haben. */
function passed(w: World, a: Actor, d: AbilityDef, aim: number, already: readonly Actor[]): Actor[] {
  const o = a.mem.from as { id: string; x: number; z: number } | undefined, s = d.telegraph; if (o?.id !== d.id || s?.k !== 'rect') return [];
  const way = (a.x - o.x) * Math.sin(aim) + (a.z - o.z) * Math.cos(aim); return way <= 0 ? [] : hitShape(w, a, { ...s, l: Math.min(s.l, way) }, o.x, o.z, aim).filter((t) => !already.includes(t));
}
function begin(w: World, a: Actor, d: AbilityDef, c: AbilityCtx | null) { if (d.slot === 'enemy' && d.lunge && d.telegraph) a.mem.from = { id: d.id, x: a.x, z: a.z }; d.onActive?.(c!); w.emit({ type: 'cast', actorId: a.id, ability: d.id, phase: 'active' }); }

/** Löst einen deklarativen Treffer aus und liefert die Getroffenen. */
export function applyHit(w: World, a: Actor, def: AbilityDef, h: HitSpec, aim: number, aimX: number, aimZ: number): Actor[] {
  const x = h.origin === 'aim' ? aimX : a.x, z = h.origin === 'aim' ? aimZ : a.z, el = h.element ?? def.element;
  const grow = 1 + fv(a, `area_${def.id}`) / 100, shape = grow === 1 ? h.shape : h.shape.k === 'rect' ? { ...h.shape, l: h.shape.l * grow, w: h.shape.w * grow } : { ...h.shape, r: h.shape.r * grow };
  let list = hitShape(w, a, shape, x, z, aim); const tags = h.tags ? [...def.tags, ...h.tags] : def.tags;
  if (def.slot === 'enemy' && def.lunge && def.telegraph) list = [...list, ...passed(w, a, def, aim, list)].filter((t) => promised(a, def, aim, t));
  if (h.fx) {
    const off = shape.k === 'circle' ? shape.offset ?? 0 : 0;
    w.emit({ type: 'fx', fx: h.fx, x: x + Math.sin(aim) * off, z: z + Math.cos(aim) * off, r: shape.k === 'rect' ? shape.l : shape.r, element: el, dir: aim });
  }
  for (const t of list) w.damage(a, t, { amount: h.damage, element: el, heavy: h.heavy, tags, knockback: h.knockback, poise: h.poise, status: h.status, x: h.origin === 'aim' ? x : a.x, z: h.origin === 'aim' ? z : a.z, unblockable: def.unblockable, ability: def.id });
  h.after?.({ w, a, def, aim, aimX, aimZ, target: list[0] ?? null }, list);
  return list;
}

// ------------------------------------------------------------ Ausweichen
const DODGE = { time: 0.42, iframes: 0.3, dist: 4.6, stamina: 28 };
export { DODGE };
/** Schritt des Wächters kurz und billig, Rolle des Schattenläufers weit. */
const DODGE_BY_CLASS: Record<ClassId, Partial<typeof DODGE>> = {
  guardian: { dist: 3.9, stamina: 25 }, shade: { dist: 5.4, time: 0.38, stamina: 24 }, arcanist: { dist: 4.8, stamina: 30 }, soulcaller: { dist: 4.5 },
};
export function dodgeOf(a: Actor): typeof DODGE {
  const base = a.setup ? { ...DODGE, ...DODGE_BY_CLASS[classKin(a.setup.classId)] } : DODGE;
  return { ...base, time: base.time * FIGHT.dodgeTime, iframes: base.iframes * FIGHT.dodgeSafe, stamina: base.stamina * FIGHT.dodgeStamina * (1 - Math.min(0.6, fv(a, 'dodge_cost') / 100)), dist: base.dist * FIGHT.dodgeDist * (1 + fv(a, 'dodge_dist') / 100) };
}
/** Eigene Uhr eines Spielers: Sie zählt seine Schritte, nicht die der Welt. Auf schlechter Leitung holt der Server Schritte nach (`World.catchUp`); nur so laufen Eingabepuffer, Ketten und Rollen dort genauso ab wie in der Vorhersage seines Browsers. */
export const ownTime = (w: World, a: Actor): number => (a.mem.clock as number | undefined) ?? w.state.time;

/** Warum gerade nicht ausgewichen werden kann. */
export function canDodge(w: World, a: Actor): 'ok' | 'stamina' | 'none' {
  if (a.dead || a.downed || w.has(a, 'root') || w.has(a, 'stun') || w.has(a, 'freeze') || a.action?.id === 'dodge' || a.action?.id === 'stagger') return 'none';
  return a.stamina < dodgeOf(a).stamina * 0.6 ? 'stamina' : 'ok';
}
export function startDodge(w: World, a: Actor, dir: number): boolean {
  if (canDodge(w, a) !== 'ok') return false;
  const d = dodgeOf(a);
  // Kettenrollen: Wer sofort wieder rollt, ist nur kurz unverwundbar.
  const now = ownTime(w, a), chained = now - (a.mem.dodgeEnd ?? -9) < 0.35, iframes = chained ? d.iframes * 0.5 : d.iframes;
  refundCast(a); a.stamina = Math.max(0, a.stamina - d.stamina);
  setAction(a, 'dodge', 0, iframes, d.time - iframes, 'dodge', dir); a.mem.dodge = d; a.mem.dodgeEnd = now + d.time; a.facing = dir; a.guarding = false;
  w.emit({ type: 'dodge', actorId: a.id }); runEffects(w, a, 'onDodge', {}); return true;
}

// ------------------------------------------------------------ Ablauf je Tick
/** Handlungstempo durch Status. */
const tempo = (w: World, a: Actor) => (w.has(a, 'chill') ? 0.85 : 1) * (w.has(a, 'haste') ? 1.12 : 1);

function advance(w: World, a: Actor, act: ActionState, dt: number) {
  if (act.id !== 'stagger' && act.id !== 'hit' && act.id !== 'dodge') dt *= tempo(w, a);
  act.t += dt;
  const d = Abilities.find(act.id);
  if (d && act.phase === 'windup') {
    if (d.turn && act.t < act.windup - (d.lock?.() ?? 0)) {
      const t = act.targetId ? w.actor(act.targetId) : null; if (t && d.aim !== 'point') { act.aimX = t.x; act.aimZ = t.z; }
      face(a, angleTo(a.x, a.z, act.aimX, act.aimZ), d.turn, dt); act.aim = a.facing;
    } else face(a, act.aim, 14, dt);
  }
  // Der Kontext wird nur gebaut, wenn ihn in diesem Tick jemand liest: Ausholen und Ausklang brauchen keinen.
  const c = d && (d.onActive || d.onTick || d.onEnd) && (act.phase === 'active' || (act.phase === 'windup' && act.t >= act.windup)) ? ctx(w, a, d, act) : null;
  if (act.phase === 'windup' && act.t >= act.windup) { act.phase = 'active'; if (d) begin(w, a, d, c); }
  if (act.phase === 'active' && a.action === act) {
    const t = act.t - act.windup, k = d && d.active > 0 ? act.active / d.active : 1;
    if (d) {
      d.onTick?.(c!, t, dt);
      while (a.action === act && d.hits && act.hit < d.hits.length && t >= d.hits[act.hit]!.at * k && !closing(w, a, d.hits[act.hit]!, act)) applyHit(w, a, d, d.hits[act.hit++]!, act.aim, act.aimX, act.aimZ);
    }
    if (a.action === act && t >= act.active) {
      act.phase = 'recover';
      if (d) { while (a.action === act && d.hits && act.hit < d.hits.length) applyHit(w, a, d, d.hits[act.hit++]!, act.aim, act.aimX, act.aimZ); d.onEnd?.(c!); }
    }
  }
  if (a.action === act && act.t >= act.windup + act.active + act.recover) a.action = null;
}

/** Der Vorstoß ist noch unterwegs und das anvisierte Ziel noch nicht in Reichweite: Der Hieb wartet, statt ins Leere zu gehen. */
function closing(w: World, a: Actor, h: HitSpec, act: ActionState): boolean {
  const l = a.mem.lunge as Lunge | undefined, t = l?.targetId && l.left > 0 ? w.actor(l.targetId) : null;
  return !!t && w.isAlive(t) && !shapeHits(h.shape, a.x, a.z, act.aim, t.x, t.z, t.radius);
}

/** Führt Absichten aus, treibt Aktionen voran, setzt Wunschgeschwindigkeit, regeneriert Werte. */
export function updateActions(w: World, dt: number, list: readonly Actor[] = w.state.actors) {
  for (const a of list) {
    if (w.held.has(a.id)) continue;
    a.anim.t += dt; if (a.dead) continue;
    for (const k in a.cooldowns) { const v = a.cooldowns[k]! - dt; if (v <= 0) delete a.cooldowns[k]; else a.cooldowns[k] = v; }
    if (a.downed) { a.vx = a.vz = 0; a.action = null; endDash(a); continue; }
    if (a.mem.shieldT !== undefined && (a.mem.shieldT -= dt) <= 0) { a.shield = Math.max(0, a.shield - a.stats.maxHp * 0.25 * dt); if (!a.shield) a.mem.shieldT = undefined; }
    if ((a.mem.poiseT = (a.mem.poiseT ?? 0) - dt) <= 0) a.poise = Math.min(a.maxPoise, a.poise + a.maxPoise * 0.5 * dt);
    if (w.has(a, 'stun') || w.has(a, 'freeze')) {
      a.vx = a.vz = 0; a.guarding = false; endDash(a);
      if (a.action && !a.boss && !a.midboss) { refundCast(a); a.action = null; }
      if (a.anim.clip !== 'stun') playAnim(a, 'stun');
      continue;
    }
    a.hp = Math.min(a.stats.maxHp, a.hp + a.stats.hpRegen * dt); a.energy = Math.min(a.stats.maxEnergy, a.energy + a.stats.energyRegen * dt);

    const i = a.intent;
    if (i.dodge) startDodge(w, a, hypot(i.mx, i.mz) > 0.1 ? Math.atan2(i.mx, i.mz) : a.facing);
    else if (i.cast) tryCast(w, a, i.cast, i.aimX, i.aimZ, i.targetId);
    // Deckung bricht den Ausklang eigener Angriffe ab.
    else if (i.guard && a.kind === 'player' && a.action?.phase === 'recover' && Abilities.find(a.action.id) && a.stamina > 0) a.action = null;
    updateGuard(w, a, i.guard, dt);
    if (a.action) advance(w, a, a.action, dt);
    if (a.dead || a.downed) continue;
    move(w, a, dt);
  }
}
function endDash(a: Actor) { if (a.mem.dash) { a.mem.dash = undefined; a.y = 0; } }

/** Kältestufe der Frostkrone (Regel in world/cold). Steht hier, weil auch die Vorhersage im Browser danach geht. */
const coldStage = (a: Actor) => { if (a.kind === 'player') for (const s of a.statuses) if (s.id === 'cold') return s.stacks; return 0; };
/** Hitzestufe der Wüste (Regel in world/beam), ebenso */
const heatStage = (a: Actor) => { if (a.kind === 'player') for (const s of a.statuses) if (s.id === 'heat') return s.stacks; return 0; };
/** Ausdauer, ab der nach völliger Erschöpfung wieder gesprintet werden kann. */
const SECOND_WIND = 15;
function move(w: World, a: Actor, dt: number) {
  const i = a.intent, act = a.action, d = act ? Abilities.find(act.id) : undefined, rooted = w.has(a, 'root');
  const slow = rooted ? 0 : (w.has(a, 'chill') ? 0.65 : 1) * (w.has(a, 'slow') ? 0.6 : 1) * (w.has(a, 'dazzled') ? 0.75 : 1) * (w.has(a, 'haste') ? 1.25 : 1) * (a.guarding ? 0.45 : 1) * (coldStage(a) >= 4 ? 0.88 : 1) * (STATUS_MODS.size ? statusFactor(a, 'speed') : 1);
  // Außer Atem: Wer sich leer sprintet, braucht erst wieder etwas Ausdauer. Sonst flackerte der Lauf an der Nullgrenze.
  if (a.stamina <= 1) a.mem.winded = true; else if (a.stamina >= SECOND_WIND) a.mem.winded = false;
  const len = Math.min(1, hypot(i.mx, i.mz)), sprint = i.sprint && len > 0.3 && !act && !a.guarding && !a.mem.winded;
  if (sprint && a.kind === 'player') a.stamina = Math.max(0, a.stamina - FIGHT.sprintCost * (1 - fv(a, 'sprint_cost') / 100) * dt);
  else if (!a.guarding && act?.id !== 'dodge') a.stamina = Math.min(a.stats.maxStamina, a.stamina + a.stats.staminaRegen * (act ? 0.35 : 1) * (coldStage(a) >= 3 || heatStage(a) >= 3 ? 0.7 : 1) * dt);
  const k = a.stats.moveSpeed * i.speed * slow * (act ? d?.move ?? 0 : 1) * (sprint ? FIGHT.sprintSpeed : 1), tx = i.mx * k, tz = i.mz * k;

  const ds = a.mem.dash as { dir: number; speed: number; t: number; dur: number; h: number; id?: string } | undefined;
  if (ds && (ds.t >= ds.dur || rooted || act?.id !== ds.id)) endDash(a);
  if (a.mem.dash && ds) {
    ds.t += dt; const p = clamp(ds.t / ds.dur, 0, 1);
    a.vx = Math.sin(ds.dir) * ds.speed; a.vz = Math.cos(ds.dir) * ds.speed; if (ds.h) a.y = (ds.h * 4 * p * (1 - p)) / RULES.gravity;
  } else if (act?.id === 'dodge') {
    const o = a.mem.dodge ?? DODGE, s = (o.dist / o.time) * 1.25 * (1 - 0.5 * (act.t / o.time)); a.vx = Math.sin(act.aim) * s; a.vz = Math.cos(act.aim) * s;
  } else if (act?.phase === 'active' && d?.lunge) {
    const l = a.mem.lunge as Lunge | undefined, step = l && !rooted ? Math.min(l.left, l.speed * tempo(w, a) * dt) : 0; if (l) l.left -= step;
    a.vx = (Math.sin(act.aim) * step) / dt; a.vz = (Math.cos(act.aim) * step) / dt;
  } else if (act?.phase === 'recover' && a.mem.lunge && (a.mem.lunge.targetId || a.kind !== 'player')) {
    a.mem.lunge = undefined; a.vx = tx; a.vz = tz; // am Ziel stehen bleiben, statt hineinzurutschen; Gegner nie weiter als angekündigt
  } else if (act?.phase === 'active') { a.vx = tx; a.vz = tz; }
  else { const s = 1 - Math.exp(-(a.kind === 'player' ? 18 : 9) * gripOf(a) * dt); a.vx += (tx - a.vx) * s; a.vz += (tz - a.vz) * s; }

  if (a.action) return;
  if (i.face !== null) face(a, i.face, 12, dt);
  else if (a.kind === 'player' && a.guarding) face(a, angleTo(a.x, a.z, i.aimX, i.aimZ), 14, dt); // Deckung zeigt zum Ziel
  else if (len > 0.1) face(a, Math.atan2(i.mx, i.mz), a.kind === 'player' ? 16 : 8, dt);
  const v = hypot(a.vx, a.vz), clip: AnimClip = a.guarding ? 'guard' : v < 0.4 ? 'idle' : sprint ? 'sprint' : v < 2.2 ? 'walk' : 'run';
  if (a.anim.clip !== clip && !(a.anim.clip === 'revive' && a.anim.t < a.anim.dur)) playAnim(a, clip);
}
