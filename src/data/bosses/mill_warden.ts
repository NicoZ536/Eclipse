/** Gunnar, der Eintreiber: schwingt einen Mühlstein an der Kette und holt sich, wer zahlen soll. */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { angleTo, clamp, dist } from '../../core/math';
import { arenaOf, expose } from '../../sim/ai/bosses/core';
import { area, groundWave } from '../../sim/ai/kit';
import { navOf } from '../../sim/ai/nav';
import { visibleHeroes } from '../../sim/ai/senses';
import { DISC, spinOf } from '../../sim/world/doors/mill';
import type { Actor, Zone } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { bossDef, heavy } from './kit';

/** Halbmesser des liegenden Steins */ export const STONE_R = 1.2;
/** Eigenes Rolltempo in m/s, zusätzlich zum Boden */ const ROLL = 2.6;
export const stoneOf = (w: World, a: Actor): Zone | undefined => w.state.zones.find((z) => z.look === 'millstone' && z.ownerId === a.id);
/** Lage des Steins zur Mitte: Halbmesser der Bahn, Drehsinn, Tempo auf der Bahn */
export function orbit(w: World, a: Actor, z: Zone) { const c = arenaOf(w, a), r = Math.max(0.5, dist(z.x, z.z, c.x, c.z)), dir = (z.mem.dir ?? 1) as number; return { c, r, dir, speed: dir * ROLL + spinOf(w) * r }; }

/** Der Stein rollt im Kreis um die Mitte. Vor ihm läuft eine Warnfläche her: eine Sekunde Weg. */
function roll(w: World, z: Zone, dt: number) {
  const a = w.actor(z.ownerId); if (!a) return; const o = orbit(w, a, z), spin = spinOf(w); if (spin && Math.abs(spin) > 0.04) z.mem.dir = Math.sign(spin);
  // Zu nah an der Mitte kreiselte er auf der Stelle; er wandert nach außen, bis die Bahn weit genug ist.
  const an = Math.atan2(z.x - o.c.x, z.z - o.c.z) + (o.dir * ROLL * dt) / Math.max(3, o.r), r = o.r < 4.5 ? o.r + 1.2 * dt : o.r; z.x = o.c.x + Math.sin(an) * r; z.z = o.c.z + Math.cos(an) * r; z.rot = an + (Math.sign(o.speed) * Math.PI) / 2;
  let p = w.state.zones.find((q) => q.id === z.mem.path); if (!p) { p = area(w, a, { x: z.x, z: z.z, rot: z.rot, shape: { k: 'rect', l: 4, w: STONE_R * 2 }, look: 'millstone_path', element: 'physical', arm: 1, tags: ['danger', 'stone'] }); z.mem.path = p.id; }
  p.x = z.x; p.z = z.z; p.rot = z.rot; p.t = 0.05; p.shape = { k: 'rect', l: Math.round((STONE_R + Math.abs(o.speed)) * 5) / 5, w: STONE_R * 2 };
  const seen = (z.mem.seen ??= {}) as Record<number, number>;
  for (const h of w.heroes) if (w.isAlive(h) && dist(h.x, h.z, z.x, z.z) < STONE_R + h.radius * 0.5 && z.t > (seen[h.id] ?? 0)) { seen[h.id] = z.t + 1.2; w.damage(a, h, { amount: a.stats.power * 0.8, flat: true, element: 'physical', heavy: true, knockback: 2.2, unblockable: true, x: z.x, z: z.z, tags: ['aoe', 'zone'] }); }
  // Sein eigener Stein haut ihn um.
  if (dist(a.x, a.z, z.x, z.z) < STONE_R + a.radius * 0.85 && !w.has(a, 'invulnerable') && a.action?.id !== 'stagger') { w.emit({ type: 'fx', fx: 'millstone_crack', x: z.x, z: z.z, r: 2, element: 'physical' }); w.emit({ type: 'shake', x: z.x, z: z.z, power: 0.8 }); w.damage(null, a, { amount: a.stats.maxHp * 0.12, flat: true, element: 'physical', heavy: true, secondary: true }); expose(w, a, 3.8); w.status(a, 'vulnerable', 3.8); z.mem.done = z.mem.broken = true; }
}
const vanish = (w: World, z: Zone) => { const a = w.actor(z.ownerId), p = w.state.zones.find((q) => q.id === z.mem.path); if (p) { p.mem = {}; p.t = p.arm + p.life; } if (a && !a.dead && !z.mem.broken) w.emit({ type: 'fx', fx: 'millstone_back', x: z.x, z: z.z, r: STONE_R, element: 'physical', x2: a.x, z2: a.z }); };

reg(Abilities,
  heavy('gu_swing', 'Mühlstein schwingen', 4.8, 1, 2.6, { anim: 'sweep', turn: 1.9, hits: [{ at: 0.05, shape: { k: 'cone', r: 5.4, arc: 2.7 }, damage: 1.15, heavy: true, knockback: 2.6 }] }),
  // Die Kette holt heran, wer weit weg steht. Danach steht man vor ihm.
  heavy('gu_chain', 'Schulden eintreiben', 9.5, 1, 7, { anim: 'thrust', turn: 1.9, recover: 0.8, hits: [{ at: 0.05, shape: { k: 'rect', l: 10.5, w: 1.8 }, damage: 0.8, heavy: true, knockback: -3.6, fx: 'debt_chain' }] }),
  heavy('gu_slam', 'Mühlstein aufschlagen', 5, 1.15, 6, { turn: 1.5, recover: 1, unblockable: true, hits: [{ at: 0, shape: { k: 'circle', r: 2.8, offset: 2.6 }, damage: 1.55, heavy: true, knockback: 1.4, fx: 'mill_slam' }],
    onActive: ({ w, a, aim }) => { w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.7 }); if ((a.boss?.phase ?? 1) > 1) for (const o of [-0.55, 0, 0.55]) groundWave(w, a, aim + o, { look: 'plank_burst', element: 'physical', len: 10, width: 1.7, speed: 11, from: 5, arm: 0.45, dmg: 0.8 }); } }),
  // Phase 2: drei Umdrehungen auf der Stelle, der Boden trägt ihn dabei weiter
  heavy('gu_whirl', 'Mahlgang', 5.5, 1.1, 12, { anim: 'spin', aim: 'self', turn: 0, active: 1.6, recover: 1.2, telegraph: { k: 'circle', r: 4.6 }, hits: [0.05, 0.6, 1.15].map((at) => ({ at, shape: { k: 'circle' as const, r: 4.6 }, damage: 0.75, heavy: true, knockback: 1.6 })) }),
  // Der Stein bleibt liegen und rollt dann im Kreis. Solange er unterwegs ist, wirft Gunnar keinen zweiten.
  heavy('gu_throw', 'Mühlstein werfen', 15, 1, 9, { anim: 'throw', turn: 2.4, recover: 0.8, telegraph: null, onActive: ({ w, a, target, aimX, aimZ }) => {
    const c = arenaOf(w, a), t = target && visibleHeroes(w, a).includes(target) ? target : null; let x = t ? t.x + t.vx * 0.3 : aimX, z = t ? t.z + t.vz * 0.3 : aimZ; const d = dist(x, z, c.x, c.z), max = DISC - 1.4; if (d > max) { x = c.x + ((x - c.x) / d) * max; z = c.z + ((z - c.z) / d) * max; }
    w.emit({ type: 'fx', fx: 'millstone_throw', x: a.x, z: a.z, r: STONE_R, element: 'physical', x2: x, z2: z });
    area(w, a, { x, z, shape: { k: 'circle', r: 2.2 }, look: 'millstone_drop', element: 'physical', arm: 1.1, dmg: 1.1, heavy: true, knockback: 1.8, tags: ['floor'], mem: { onArm: (w2: World, q: Zone) => { if (!a.dead) area(w2, a, { x: q.x, z: q.z, shape: { k: 'circle', r: STONE_R }, look: 'millstone', element: 'physical', arm: 1, life: (a.boss?.phase ?? 1) > 1 ? 16 : 13, tags: ['mark', 'stone', 'floor'], mem: { onTick: roll, onEnd: vanish, dir: Math.sign(spinOf(w2)) || (w2.rng.chance(0.5) ? 1 : -1) } }); } } });
  } }),
);
/** Läuft der Stein gleich über diese Stelle? Bogenabstand voraus in Metern, sonst null */
export function rolling(w: World, a: Actor, z: Zone, x: number, zz: number, wide: number): number | null {
  const o = orbit(w, a, z), r = dist(x, zz, o.c.x, o.c.z); if (Math.abs(r - o.r) > STONE_R + wide) return null; let d = (Math.atan2(x - o.c.x, zz - o.c.z) - Math.atan2(z.x - o.c.x, z.z - o.c.z)) * Math.sign(o.speed); while (d < -0.6) d += Math.PI * 2; while (d > Math.PI * 2 - 0.6) d -= Math.PI * 2; return clamp(d, 0, 9) * o.r;
}
/** Schritt aus der Bahn: nach innen oder außen, wo mehr Platz ist */
export function sidestep(w: World, a: Actor, z: Zone): number { const o = orbit(w, a, z), r = dist(a.x, a.z, o.c.x, o.c.z), out = Math.atan2(a.x - o.c.x, a.z - o.c.z), wide = r >= o.r && navOf(w).fits(o.c.x + Math.sin(out) * (o.r + 3), o.c.z + Math.cos(out) * (o.r + 3), a.radius); return r < 0.3 ? angleTo(z.x, z.z, a.x, a.z) : wide ? out : out + Math.PI; }

reg(Enemies, bossDef('mill_warden', 'Gunnar, der Eintreiber', 'Lässt niemanden aus der Mühle', 'Er hat für Karhaz Schulden eingetrieben. Weil der Müller nicht zahlen wollte, hat er ihn eingesperrt.', 'Er sitzt auf einem Mehlsack und zählt das Geld, das er zurückgeben will.', {
  hp: 6500, power: 28, armor: 28, speed: 2.8, radius: 1.1, scale: 1.8, poise: 420, xp: 230, resist: { physical: 0.1 }, abilities: ['gu_swing', 'gu_chain', 'gu_slam', 'gu_whirl', 'gu_throw'],
}));
Enemies.get('mill_warden').boss!.phases = [0.5];
