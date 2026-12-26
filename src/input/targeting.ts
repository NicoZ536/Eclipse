/** Zielwahl als reine Funktionen: Punktzahl je Gegner, kleinster Wert gewinnt. */
import type { AbilityDef } from '../contracts/defs';
import type { TargetMode } from '../contracts/meta';
import type { Actor, Gate, LevelMap } from '../contracts/sim';
import { SOLID } from '../contracts/ids';

export const TARGET_RANGE = 14, BOSS_RANGE = 26, LOCK_SLACK = 8, CURSOR_RADIUS = 2.2;
/** Verdeckte Gegner nur aus der Nähe wählen. */ const BLIND_RANGE = 6;

export interface AimPoint { x: number; z: number; targetId: number }
export interface TargetQuery {
  actors: readonly Actor[]; me: Pick<Actor, 'id' | 'x' | 'z' | 'facing' | 'team'>; mode: TargetMode;
  map: Pick<LevelMap, 'w' | 'h' | 'solid' | 'fill'> | null; gates?: readonly Gate[];
  /** Bewegungs- oder Zielrichtung in der Welt, 0/0 = keine */ dirX: number; dirZ: number;
  /** bisheriges Ziel, wird bevorzugt */ current: number;
  /** Reichweite, Standard 14 m (Bosse weiter) */ range?: number;
  /** nur Gegner innerhalb dieses halben Winkels um die Richtung */ cone?: number;
}

export const targetable = (a: Actor, team: Actor['team'] = 'heroes') => {
  if (a.team === team || a.dead || a.downed || a.hp <= 0) return false;
  for (const s of a.statuses) if (s.id === 'invisible') return false;
  return true;
};
/** Abstand bis zum Rand des Gegners. */
const reach = (a: Actor, x: number, z: number) => Math.max(0, Math.hypot(a.x - x, a.z - z) - a.radius);

/** Freie Sicht über das Kartenraster. Über Wasser, Lava und Abgründe hinweg darf gezielt werden. */
export function sightClear(map: TargetQuery['map'], gates: readonly Gate[] | undefined, ax: number, az: number, bx: number, bz: number): boolean {
  if (!map) return true; const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5));
  for (let i = 1; i < n; i++) {
    const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n, cx = Math.floor(x), cz = Math.floor(z); if (cx < 0 || cz < 0 || cx >= map.w || cz >= map.h) return false;
    const at = cz * map.w + cx; if (map.solid[at] === 1) { const f = map.fill[at]; if (f !== SOLID.void && f !== SOLID.water && f !== SOLID.lava) return false; }
    if (gates) for (const g of gates) if (g.closed) { const ux = Math.cos(g.rot), uz = -Math.sin(g.rot), dx = x - g.x, dz = z - g.z; if (Math.abs(dx * ux + dz * uz) < g.len / 2 && Math.abs(dx * uz - dz * ux) < 0.4) return false; }
  }
  return true;
}

/** Stehen Spiegelbilder herum (Hanno), darf nichts den echten Boss verraten: kein Vorrang bei der Zielwahl, kein Stern auf der Karte. */
export const posing = (actors: readonly Actor[]) => { for (const a of actors) if (a.defId === 'twin_image' && !a.dead) return true; return false; };
function score(a: Actor, d: number, cos: number, steering: boolean, mode: TargetMode, boss: boolean): number {
  const hp = a.hp / Math.max(1, a.stats.maxHp);
  if (mode === 'nearest') return d;
  if (mode === 'facing') return (1 - cos) * 9 + d * 0.3;
  if (mode === 'weakest') return hp * 14 + d * 0.2;
  return d + (1 - cos) * (steering ? 3.4 : 1.5) - (1 - hp) * 1.6 - (boss ? 2 : a.elite.length || a.midboss ? 1.1 : 0);
}

/** Bestes Ziel nach gewähltem Verfahren; `manual` wählt nie von selbst. */
export function pickTarget(q: TargetQuery): Actor | null {
  if (q.mode === 'manual') return null;
  const { me } = q, l = Math.hypot(q.dirX, q.dirZ), steering = l > 0.2, fx = steering ? q.dirX / l : Math.sin(me.facing), fz = steering ? q.dirZ / l : Math.cos(me.facing);
  let best: Actor | null = null, bs = Infinity; const masked = posing(q.actors);
  for (const a of q.actors) {
    if (!targetable(a, me.team)) continue;
    const d = reach(a, me.x, me.z), kept = a.id === q.current, max = (q.range ?? (a.boss || a.defId === 'twin_image' ? BOSS_RANGE : TARGET_RANGE)) + (kept ? 1.5 : 0); if (d > max) continue;
    const dx = a.x - me.x, dz = a.z - me.z, len = Math.hypot(dx, dz) || 1, cos = (dx * fx + dz * fz) / len; if (q.cone !== undefined && cos < Math.cos(q.cone) && d > 0.5) continue;
    let s = score(a, d, cos, steering, q.mode, !!a.boss && !masked); if (kept) s -= 1.6 + Math.abs(s) * 0.12;
    if (s >= bs) continue; // billige Prüfung zuerst, Sichtlinie nur für Anwärter
    if (!sightClear(q.map, q.gates, me.x, me.z, a.x, a.z)) { if (d > BLIND_RANGE) continue; s += 7; if (s >= bs) continue; }
    bs = s; best = a;
  }
  return best;
}

/** Gegner, der einem Punkt am Boden am nächsten steht (Mauszeiger). */
export function nearestToPoint(actors: readonly Actor[], team: Actor['team'], x: number, z: number, radius = CURSOR_RADIUS, current = 0): Actor | null {
  let best: Actor | null = null, bd = radius;
  for (const a of actors) { if (!targetable(a, team)) continue; const d = reach(a, x, z) - (a.id === current ? 0.35 : 0); if (d < bd) { bd = d; best = a; } }
  return best;
}

const TAP_RADIUS = 46, TAP_ALLY = 34;
/** Antippen auf dem Bildschirm: Gegner unter dem Finger, `null` = ins Leere, `undefined` = nur ein Verbündeter; das gilt weder als Ziel noch als Lösen. */
export function tapTarget(actors: readonly Actor[], me: Pick<Actor, 'id' | 'team'>, tx: number, ty: number, at: (a: Actor) => { x: number; y: number; visible: boolean }): Actor | null | undefined {
  let best: Actor | null = null, bd = TAP_RADIUS, ally = false;
  for (const a of actors) {
    const foe = targetable(a, me.team); if (!foe && a.team !== me.team) continue; const p = at(a); if (!p.visible) continue;
    const d = Math.hypot(p.x - tx, p.y - ty) - (a.scale - 1) * 22; if (!foe) { if (d < TAP_ALLY && a.id !== me.id && !a.dead) ally = true; } else if (d < bd) { bd = d; best = a; }
  }
  return best ?? (ally ? undefined : null);
}

/** Ein festgelegtes Ziel hält, bis es fällt, verschwindet oder deutlich zu weit weg ist. */
export const keepsLock = (a: Actor | undefined, me: Pick<Actor, 'x' | 'z' | 'team'>): a is Actor => !!a && targetable(a, me.team) && reach(a, me.x, me.z) <= (a.boss ? BOSS_RANGE * 1.6 : TARGET_RANGE) + LOCK_SLACK;

/** Reihenfolge beim Durchschalten: nächstbestes Ziel, das noch nicht an der Reihe war. */
export function nextLock(q: TargetQuery, visited: ReadonlySet<number>): Actor | null {
  return pickTarget({ ...q, mode: q.mode === 'manual' ? 'smart' : q.mode, current: 0, actors: q.actors.filter((a) => !visited.has(a.id)) });
}

type AimDef = Pick<AbilityDef, 'range' | 'aim' | 'tags'>;
/** Gilt Verbündeten: Heilung am Ziel sowie Schutzflächen, die jemand unter sich braucht (Banner, Brunnen). Was am Helden wirkt, folgt weiter dem Gegner. */
export const isSupport = (d: AimDef) => (d.aim === 'target' && d.tags.includes('heal')) || (d.aim === 'point' && (d.tags.includes('heal') || d.tags.includes('protect')));
const AHEAD = 6;
/** Zielpunkt ohne Gegner: in Bewegungs- bzw. Blickrichtung. */
export function aimAhead(me: Pick<Actor, 'x' | 'z' | 'facing'>, dirX: number, dirZ: number, far = AHEAD): AimPoint {
  const l = Math.hypot(dirX, dirZ), fx = l > 0.2 ? dirX / l : Math.sin(me.facing), fz = l > 0.2 ? dirZ / l : Math.cos(me.facing); return { x: me.x + fx * far, z: me.z + fz * far, targetId: 0 };
}
/** Zählt als Mitstreiter, dem Heilung gelten kann: Mitspieler und Begleiter, keine Beschworenen, keine Gefallenen, keine Getrennten. */
const mendable = (a: Actor, team: Actor['team']) => a.team === team && a.kind !== 'summon' && !a.dead && !a.downed && !a.away;
/** Der Verletzteste aller Verbündeten in Reichweite. Man selbst hat bei fast gleichem Stand Vorrang. */
export function woundedAlly(actors: readonly Actor[], me: Actor, range: number): Actor {
  let best = me, bh = me.hp / Math.max(1, me.stats.maxHp) - 0.02;
  for (const a of actors) { if (!mendable(a, me.team) || a.id === me.id) continue; const hp = a.hp / Math.max(1, a.stats.maxHp); if (hp < bh && reach(a, me.x, me.z) <= range) { bh = hp; best = a; } }
  return best;
}
/** Verbündeter, auf den der Daumen zeigt; niemand in der Richtung = man selbst. */
function allyTowards(actors: readonly Actor[], me: Actor, dx: number, dz: number, range: number): Actor | null {
  let best: Actor | null = null, bc = Math.cos(0.7);
  for (const a of actors) { if (!mendable(a, me.team) || a.id === me.id || reach(a, me.x, me.z) > range) continue; const x = a.x - me.x, z = a.z - me.z, c = (x * dx + z * dz) / (Math.hypot(x, z) || 1); if (c > bc) { bc = c; best = a; } }
  return best;
}
/** Autoziel einer Fähigkeit: Reichweite und Zielart der Definition bestimmen, wer getroffen werden soll. */
export function autoAim(def: AimDef | undefined, me: Actor, target: Actor | null, locked: boolean, q: TargetQuery): AimPoint {
  if (def && isSupport(def)) { const a = woundedAlly(q.actors, me, def.range); return { x: a.x, z: a.z, targetId: a.id }; }
  const range = def ? Math.max(def.range, 2.5) + 1 : TARGET_RANGE;
  if (target && !locked && def && def.aim !== 'self' && reach(target, me.x, me.z) > range) target = pickTarget({ ...q, range, current: 0 }) ?? target;
  if (target) return { x: target.x, z: target.z, targetId: target.id };
  return aimAhead(me, q.dirX, q.dirZ, def?.aim === 'point' ? Math.min(AHEAD, def.range * 0.7) : AHEAD);
}
/** Gegner in Zielrichtung für einen gezogenen Angriff: Nahkampfhilfe und suchende Geschosse sollen den meinen, auf den der Daumen zeigt, nicht den nächstbesten daneben. */
export const alongDrag = (def: AimDef & Pick<AbilityDef, 'lunge'>, dx: number, dz: number, q: TargetQuery): number => pickTarget({ ...q, mode: 'facing', dirX: dx, dirZ: dz, cone: 0.35, range: def.range + (def.lunge ?? 0) + 1, current: 0 })?.id ?? 0;
/** Von Hand gezielt: Richtung (Einheitsvektor, Welt) und Auslenkung 0..1. */
export function dragAim(def: AimDef | undefined, me: Actor, dx: number, dz: number, k: number, q: TargetQuery): AimPoint {
  const range = def?.range ?? 8;
  if (def?.aim === 'target' && isSupport(def)) { const t = allyTowards(q.actors, me, dx, dz, range); return t ? { x: t.x, z: t.z, targetId: t.id } : { x: me.x, z: me.z, targetId: me.id }; }
  if (def?.aim === 'target') { const t = pickTarget({ ...q, mode: 'facing', dirX: dx, dirZ: dz, cone: 0.6, range: range + 1, current: 0 }); if (t) return { x: t.x, z: t.z, targetId: t.id }; }
  const d = def?.aim === 'point' ? Math.min(range, 1.2) + Math.max(0, range - 1.2) * k : range; return { x: me.x + dx * d, z: me.z + dz * d, targetId: 0 };
}
