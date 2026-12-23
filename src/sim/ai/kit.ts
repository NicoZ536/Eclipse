/** Bausteine für Fähigkeiten von Gegnern, Begleitern und Bossen. Nutzt nur die World-Fassade. */
import type { Element, EnemyId } from '../../contracts/ids';
import type { Actor, Projectile, Shape, Tone, Zone } from '../../contracts/sim';
import type { StatusApply } from '../../contracts/defs';
import type { World } from '../World';
import { foeRoom } from '../party';
import { navOf } from './nav';

export interface AreaOpts {
  x: number; z: number; shape: Shape; look: string; element: Element; /** Vorwarnzeit */ arm: number;
  /** Koeffizient auf die Kraft des Verursachers */ dmg?: number; rot?: number; /** Wirkdauer; Standard: kurzer Einschlag */ life?: number; /** Schadensintervall bei Dauerflächen */ every?: number;
  heavy?: boolean; knockback?: number; status?: StatusApply[]; tags?: string[]; unblockable?: boolean; follow?: number; mem?: Record<string, unknown>;
}
/** Bodenfläche mit Vorwarnung. Der Schaden steht beim Legen fest, damit sie auch nach dem Tod des Verursachers stimmt. */
export function area(w: World, a: Actor, o: AreaOpts): Zone {
  return w.spawnZone({
    look: o.look, element: o.element, team: a.team, ownerId: a.id, x: o.x, z: o.z, rot: o.rot ?? 0, shape: o.shape, arm: o.arm, life: o.life ?? 0.2, followId: o.follow ?? 0, tags: ['aoe', ...(o.tags ?? [])],
    mem: { ...(o.dmg ? { spec: { amount: o.dmg * a.stats.power, flat: true, element: o.element, heavy: o.heavy, knockback: o.knockback, status: o.status, unblockable: o.unblockable ?? true, tags: ['aoe', 'zone', ...(o.tags ?? [])] } } : {}), ...(o.every ? { every: o.every } : {}), ...o.mem },
  });
}

export interface ShotOpts { look: string; element: Element; dir: number; speed: number; dmg: number; radius?: number; life?: number; homing?: number; targetId?: number; pierce?: number; heavy?: boolean; knockback?: number; status?: StatusApply[]; tags?: string[]; explode?: { r: number; dmg: number }; x?: number; z?: number; unblockable?: boolean }
export function shot(w: World, a: Actor, o: ShotOpts): Projectile {
  const p = a.stats.power, f = a.radius + 0.2;
  return w.spawnProjectile({
    look: o.look, element: o.element, team: a.team, ownerId: a.id, x: o.x ?? a.x + Math.sin(o.dir) * f, z: o.z ?? a.z + Math.cos(o.dir) * f, dir: o.dir, speed: o.speed, radius: o.radius ?? 0.35, life: o.life ?? 2, homing: o.homing ?? 0, targetId: o.targetId ?? 0, pierce: o.pierce ?? 0,
    mem: { spec: { amount: o.dmg * p, flat: true, element: o.element, heavy: o.heavy, knockback: o.knockback, status: o.status, tags: o.tags ?? [], unblockable: o.unblockable }, ...(o.explode ? { explode: { r: o.explode.r, amount: o.explode.dmg * p } } : {}) },
  });
}
/** Fächer aus `n` Geschossen über den Winkel `arc`. */
export function fan(w: World, a: Actor, n: number, arc: number, o: ShotOpts) { for (let i = 0; i < n; i++) shot(w, a, { ...o, dir: o.dir + (n > 1 ? (i / (n - 1) - 0.5) * arc : 0) }); }

/** Bodenwelle: Schollen, die nacheinander nach außen aufbrechen. Die Fugen entsprechen dem Heldenradius, damit jede Bahn höchstens einmal trifft. */
export function groundWave(w: World, a: Actor, dir: number, o: Omit<AreaOpts, 'x' | 'z' | 'shape' | 'rot'> & { len: number; width: number; speed: number; from?: number }) {
  const step = 1.7, from = o.from ?? a.radius, n = Math.ceil(o.len / step), nav = navOf(w);
  for (let i = 0; i < n; i++) { const d = from + i * step, x = a.x + Math.sin(dir) * d, z = a.z + Math.cos(dir) * d; if (nav.clearance(x, z) < 0) break; area(w, a, { ...o, x, z, rot: dir, shape: { k: 'rect', l: step - 0.9, w: o.width, offset: 0.45 }, arm: o.arm + d / o.speed }); }
}
/** Ringe, die nacheinander nach außen laufen; die Lücken dazwischen sind sicher. */
export function ringWave(w: World, a: Actor, o: Omit<AreaOpts, 'x' | 'z' | 'shape'> & { x?: number; z?: number; radii: number[]; width: number; delay: number }) {
  o.radii.forEach((r, i) => area(w, a, { ...o, x: o.x ?? a.x, z: o.z ?? a.z, shape: { k: 'ring', r: r + o.width, inner: Math.max(0.2, r) }, arm: o.arm + i * o.delay }));
}

/** Versetzt einen Akteur sofort. Nur auf begehbaren, vom Ankerpunkt aus geradlinig erreichbaren Boden. */
export function blink(w: World, a: Actor, x: number, z: number, anchor: { x: number; z: number }, fx = 'blink', element: Element = 'shadow'): boolean {
  const n = navOf(w);
  if (!n.fits(x, z, a.radius) || !n.walkable(anchor.x, anchor.z, x, z, 0.4)) return false;
  w.emit({ type: 'fx', fx, x: a.x, z: a.z, r: a.radius + 0.6, element, x2: x, z2: z });
  a.x = a.px = x; a.z = a.pz = z; a.vx = a.vz = a.kx = a.kz = 0; a.mem.navUntil = 0; return true;
}

/** Beschwört Helfer mit Obergrenze. Sie gehören dem Rufer und verschwinden mit ihm. */
export function callMinions(w: World, a: Actor, id: EnemyId, n: number, max: number, r = 2.5): number {
  const own = w.state.actors.filter((b) => !b.dead && b.ownerId === a.id && b.team === a.team).length, c = Math.min(n, max - own, foeRoom(w));
  for (let i = 0; i < c; i++) {
    const an = a.facing + ((i + 0.5) / c - 0.5) * 3.2; let k = r; while (k > 0.4 && !navOf(w).walkable(a.x, a.z, a.x + Math.sin(an) * k, a.z + Math.cos(an) * k, 0.4)) k -= 0.4; // nie hinter eine Wand
    const s = w.spawnEnemy(id, a.x + Math.sin(an) * k, a.z + Math.cos(an) * k, { level: a.level, look: 'summon', ownerId: a.id, roomId: a.mem.roomId }); s.mem.alert = true; s.facing = a.facing;
  }
  return Math.max(0, c);
}
export const addShield = (w: World, a: Actor, amount: number) => { a.shield = Math.max(a.shield, amount); w.emit({ type: 'fx', fx: 'shield', x: a.x, z: a.z, r: a.radius + 0.5, element: 'arcane' }); };
/** Verbindungsstrahl zwischen zwei Akteuren */
/** Selbstheilung durch Treffer, insgesamt höchstens der Anteil `most` seines Lebens: Einen zähen Gegner heilte es sonst schneller, als ein einzelner Held ihn verletzt. */
export function feed(w: World, a: Actor, amount: number, most: number) { const left = (a.mem.feedLeft as number | undefined) ?? a.stats.maxHp * most, heal = Math.min(amount, left); if (heal > 0) { a.mem.feedLeft = left - heal; w.heal(a, a, heal); } }
export const beam = (w: World, fx: string, a: Actor, b: { x: number; z: number }, element: Element) => w.emit({ type: 'fx', fx, x: a.x, z: a.z, r: 0.4, element, x2: b.x, z2: b.z });
/** Ausruf, höchstens alle `gap` Sekunden je Akteur */
export function bark(w: World, a: Actor, text: string, gap = 0, voice?: string, tone?: Tone) { if (gap && (a.mem.barkAt ?? -99) + gap > w.state.time) return; a.mem.barkAt = w.state.time; w.emit({ type: 'bark', actorId: a.id, text, ...(voice ? { voice } : {}), ...(tone ? { tone } : {}) }); }
