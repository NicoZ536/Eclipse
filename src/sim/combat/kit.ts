/** Werkzeugkasten für Fähigkeiten, Effekte und Synergien. */
import type { Element, SummonId } from '../../contracts/ids';
import type { Actor, Projectile, Zone } from '../../contracts/sim';
import type { AbilityCtx, StatusApply } from '../../contracts/defs';
import type { World } from '../World';
import { angleDiff, angleTo, dist, dist2 } from '../../core/math';
import { lineClear } from '../movement';
import { wallBetween } from './shapes';
import { fv } from './effects';
import type { DamageSpec } from './damage';

/** Der nächste Mitstreiter: kampffähige Mitspieler vor Gefallenen und Getrennten, Mitspieler vor Begleiter; nie endgültig Tote. Läuft je Treffer, daher ohne Zwischenlisten. */
export function partnerOf(w: World, a: Actor): Actor | null {
  let mate: Actor | null = null, helper: Actor | null = null, bd = Infinity;
  for (const h of w.state.actors) {
    if (h.id === a.id || h.dead) continue; if (h.kind === 'companion') { helper ??= h; continue; } if (h.kind !== 'player') continue;
    const d = dist2(a.x, a.z, h.x, h.z) + (h.downed || h.mem.absent ? 1e8 : 0); if (d < bd) { bd = d; mate = h; }
  }
  return mate ?? helper;
}
/** Getrennte sind unverwundbar und handeln nicht: Keiner von ihnen zieht Hilfe an, die ein Anwesender braucht. */
export const away = (_w: World, h: Actor) => !!h.mem.absent;
/** Der am stärksten verletzte kampffähige Mitstreiter in Reichweite, bei Gleichstand der nächste. */
export function woundedMate(w: World, a: Actor, r: number): Actor | null {
  let best: Actor | null = null, bf = Infinity, bd = Infinity;
  for (const h of w.state.actors) {
    if (h.kind !== 'player' || h.id === a.id || !w.isAlive(h) || away(w, h)) continue; const d = dist(a.x, a.z, h.x, h.z), f = h.hp / h.stats.maxHp; if (d > r) continue;
    if (f < bf - 1e-6 || (f <= bf + 1e-6 && d < bd)) { best = h; bf = f; bd = d; }
  }
  if (best) return best; const p = partnerOf(w, a); return p?.kind === 'companion' && w.isAlive(p) && dist(a.x, a.z, p.x, p.z) <= r ? p : null;
}
/** Anteil je Kopf, wenn eine Wirkung alle Helden im Umkreis erreicht: Sie ist für zwei bemessen. Getrennte zählen nicht mit. */
export const perHead = (receivers: Actor[]) => (receivers.filter((h) => !h.mem.absent).length > 2 ? 2 / 3 : 1);
/** Lebende Helden im Umkreis, auf Wunsch ohne `a`. */
export const alliesNear = (w: World, a: Actor, x: number, z: number, r: number, self = true) =>
  w.query(x, z, r, (b) => b.team === a.team && (b.kind === 'player' || b.kind === 'companion') && (self || b.id !== a.id));

/** Gegner von `a` im Umkreis eines Punktes, die nicht hinter einer Wand oder einem geschlossenen Tor stehen. */
export const foesNear = (w: World, a: Pick<Actor, 'team'>, x: number, z: number, r: number, fits?: (b: Actor) => boolean) =>
  w.query(x, z, r, (b) => b.team !== a.team && (!fits || fits(b)) && !wallBetween(w, x, z, b.x, b.z));

/** Bestes gegnerisches Ziel: gewähltes Ziel, sonst nahe am Zielpunkt, sonst das nächste in Blickrichtung. */
export function pickFoe(c: AbilityCtx, range = c.def.range): Actor | null {
  const { w, a, target } = c, hostile = (b: Actor) => { const p = w.seenBy(a, b); return b.team !== a.team && w.isAlive(b) && !wallBetween(w, a.x, a.z, p.x, p.z); }, away = (b: Actor) => { const p = w.seenBy(a, b); return dist(a.x, a.z, p.x, p.z); };
  if (target && hostile(target) && away(target) <= range + target.radius + 1) return target;
  const inRange = (b: Actor) => hostile(b) && away(b) <= range + b.radius;
  return w.nearestTo(a, c.aimX, c.aimZ, 3, inRange)
    ?? w.nearestTo(a, a.x, a.z, range, (b) => { const p = w.seenBy(a, b); return inRange(b) && Math.abs(angleDiff(c.aim, angleTo(a.x, a.z, p.x, p.z))) < 0.9; })
    ?? w.nearestTo(a, a.x, a.z, Math.min(range, 5), hostile);
}
/** Gewählter Verbündeter oder der am schwersten verletzte in Reichweite (auch der Anwender selbst). Das Autoziel der Steuerung kennt Getrennte nicht, daher gilt auch die Wahl nur für Anwesende. */
export function pickAlly(c: AbilityCtx, range = c.def.range): Actor {
  const { w, a, target } = c;
  if (target && w.isAlive(target) && target.team === a.team && target.kind !== 'summon' && !away(w, target) && dist(a.x, a.z, target.x, target.z) <= range + 1) return target;
  let best = a;
  for (const h of alliesNear(w, a, a.x, a.z, range)) if (!away(w, h) && h.hp / h.stats.maxHp < best.hp / best.stats.maxHp) best = h;
  return best;
}

// ------------------------------------------------------------ Bewegung
/** Erzwungene Bewegung während der laufenden Aktion; height > 0 = Sprungbogen. */
export function dash(a: Actor, dir: number, distance: number, time: number, height = 0) { a.mem.dash = { dir, speed: distance / time, t: 0, dur: time, h: height, id: a.action?.id }; }
/** Versetzt einen Akteur an die nächste freie Stelle, die ohne Wand oder Tor dazwischen erreichbar ist. */
export function blink(w: World, a: Actor, x: number, z: number): boolean {
  const d = dist(a.x, a.z, x, z), dir = angleTo(a.x, a.z, x, z);
  for (let s = d; s > 0.4; s -= 0.5) {
    const nx = a.x + Math.sin(dir) * s, nz = a.z + Math.cos(dir) * s;
    if (!lineClear(w, a.x, a.z, nx, nz, 0.1)) continue;
    const p = w.freeSpot(nx, nz, a.radius);
    if (dist(p.x, p.z, nx, nz) > 1.6 || !lineClear(w, a.x, a.z, p.x, p.z, 0.05)) continue;
    w.emit({ type: 'fx', fx: 'blink', x: a.x, z: a.z, x2: p.x, z2: p.z, r: 1, element: 'shadow', dir });
    a.x = a.px = p.x; a.z = a.pz = p.z; a.kx = a.kz = 0;
    return true;
  }
  return false;
}

// ------------------------------------------------------------ Schaden und Schutz
/** Flächentreffer um einen Punkt. */
export function burst(w: World, src: Actor, x: number, z: number, r: number, spec: DamageSpec, fx?: string, except = 0): Actor[] {
  if (fx) w.emit({ type: 'fx', fx, x, z, r, element: spec.element });
  const list = foesNear(w, src, x, z, r, (b) => b.id !== except);
  for (const t of list) w.damage(src, t, { ...spec, x, z });
  return list;
}
/** Schild, der nach `dur` Sekunden rasch zerfällt. Schilde stapeln bis 60 % des maximalen Lebens. */
export function grantShield(w: World, src: Actor | null, t: Actor, amount: number, dur = 6) {
  if (!w.isAlive(t)) return;
  amount *= 1 + fv(src, 'shield_power') / 100;
  const cap = Math.max(t.shield, t.stats.maxHp * 0.6);
  t.shield = Math.min(cap, t.shield + amount); t.mem.shieldT = Math.max(t.mem.shieldT ?? 0, dur);
  w.emit({ type: 'fx', fx: 'shield_gain', x: t.x, z: t.z, r: 1.2, element: 'arcane' });
}
export function giveEnergy(a: Actor, v: number) { a.energy = Math.min(a.stats.maxEnergy, a.energy + v); }
export function giveUlt(a: Actor, v: number) { if (a.kind === 'player') a.ult = Math.min(100, a.ult + v * (1 + fv(a, 'st_ult') / 100)); }
/** Verkürzt laufende Abklingzeiten um `sec` (alle oder nur eine Fähigkeit). */
export function reduceCooldowns(a: Actor, sec: number, only?: string) {
  const spare = only ? a.charges?.[only]?.spare : undefined;
  for (const k in a.cooldowns) if (!only || k === only || k === spare) { a.cooldowns[k]! -= sec; if (a.cooldowns[k]! <= 0) delete a.cooldowns[k]; }
}
/** Der nächste Angriff trifft sicher kritisch und mit Bonus. */
export function readyStrike(w: World, a: Actor, dur: number, mul = 1) { a.mem.sure = { until: w.state.time + dur, mul, tick: -1 }; }

// ------------------------------------------------------------ Geschosse, Zonen, Beschwörungen
export interface BoltOpts {
  look: string; element: Element; amount: number; dir?: number; speed?: number; range?: number; radius?: number; pierce?: number; homing?: number; targetId?: number;
  explode?: { r: number; amount: number }; heavy?: boolean; tags?: string[]; status?: StatusApply[]; knockback?: number; poise?: number; ability?: string; secondary?: boolean;
  /** seitlicher Versatz beim Abschuss */ side?: number; x?: number; z?: number;
  onHit?(w: World, p: Projectile, t: Actor): void;
}
export function bolt(w: World, a: Actor, o: BoltOpts): Projectile {
  const dir = o.dir ?? a.facing, speed = o.speed ?? 17, sx = Math.cos(dir) * (o.side ?? 0), sz = -Math.sin(dir) * (o.side ?? 0);
  return w.spawnProjectile({
    look: o.look, element: o.element, team: a.team, ownerId: a.id, x: (o.x ?? a.x + Math.sin(dir) * 0.4) + sx, z: (o.z ?? a.z + Math.cos(dir) * 0.4) + sz, dir, speed,
    life: (o.range ?? 12) / speed, radius: o.radius ?? 0.35, pierce: o.pierce ?? 0, homing: o.homing ?? 0, targetId: o.targetId ?? 0,
    mem: { spec: { amount: o.amount, element: o.element, heavy: o.heavy, tags: o.tags, status: o.status, knockback: o.knockback ?? 0.2, poise: o.poise, ability: o.ability, secondary: o.secondary } satisfies DamageSpec, explode: o.explode, onHit: o.onHit },
  });
}
export interface FieldOpts {
  look: string; element: Element; x: number; z: number; r: number; life: number; arm?: number; tags?: string[]; followId?: number;
  every?: number; spec?: DamageSpec; pull?: number; blockShots?: boolean;
  allies?(w: World, z: Zone, t: Actor, dt: number): void; onArm?(w: World, z: Zone): void; onTick?(w: World, z: Zone, dt: number): void; onEnd?(w: World, z: Zone): void;
}
export function field(w: World, a: Actor, o: FieldOpts): Zone {
  return w.spawnZone({
    look: o.look, element: o.element, team: a.team, ownerId: a.id, x: o.x, z: o.z, shape: { k: 'circle', r: o.r }, arm: o.arm ?? 0, life: o.life, followId: o.followId ?? 0, tags: o.tags ?? [],
    mem: { spec: o.spec, every: o.every, pull: o.pull, blockShots: o.blockShots, allies: o.allies, onArm: o.onArm, onTick: o.onTick, onEnd: o.onEnd },
  });
}

export const spiritsOf = (w: World, a: Actor) => w.state.actors.filter((s) => s.kind === 'summon' && s.ownerId === a.id && !s.dead);
/** Beschwört einen Geist mit allen Boni des Rufers. `max` begrenzt gleichartige Geister; der älteste weicht. */
export function callSpirit(w: World, a: Actor, id: SummonId, x: number, z: number, o: { life?: number; power?: number; max?: number } = {}): Actor {
  if (o.max) { const own = spiritsOf(w, a).filter((s) => s.defId === id); while (own.length >= o.max) own.shift()!.mem.life = 0; }
  const s = w.spawnSummon(id, a, x, z), totem = a.setup?.weapon === 'totem' ? 1.25 : 1;
  s.mem.life = (o.life ?? s.mem.life) * (1 + fv(a, 'summon_life') / 100);
  s.stats.power *= (o.power ?? 1) * totem * (1 + fv(a, 'summon_power') / 100);
  s.stats.maxHp *= 1 + fv(a, 'summon_hp') / 100; s.hp = s.stats.maxHp;
  s.stats.critChance = a.stats.critChance; s.stats.critDamage = a.stats.critDamage; s.stats.attackSpeed = a.stats.attackSpeed;
  s.stats.elem = { ...a.stats.elem };
  return s;
}
