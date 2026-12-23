/**
 * Kettenschmiede: Sechs Fallhämmer schlagen im Takt auf feste Felder. Erst zwei gegenüber, in der zweiten Phase vier auf einmal,
 * mit einer Lücke aus zwei Nachbarfeldern. Trifft einer die Aufseherin, taumelt sie.
 */
import type { Actor, Zone } from '../../../contracts/sim';
import type { World } from '../../World';
import { dist } from '../../../core/math';
import { spotsOf } from '../../../data/doors/layout';
import { arenaOf, expose } from '../../ai/bosses/core';
import { area } from '../../ai/kit';
import { rule } from './rules';

/** Radius eines Felds; die Darstellung zeichnet denselben Kreis */ export const FIELD = 2.2;
/** Vorlauf eines Schlags */ export const DROP = 1.5;
/** Takt je Phase und Schläge, bevor die Lücke weiterrückt */ const BEAT = [2.4, 1.9], STAY = 3;
/** So lange taumelt sie, und so lange passt sie danach auf */ const DAZED = 3.6, WARY = 10;

export const fields = (w: World, a: Actor) => spotsOf('chainforge', 'hammers', arenaOf(w, a));
const falls = (w: World, p: { x: number; z: number }) => w.state.zones.some((z) => z.look === 'drop_hammer' && dist(z.x, z.z, p.x, p.z) < 0.5);
/** Lässt einen Hammer fallen. false: Dort fällt schon einer. */
export function drop(w: World, a: Actor, p: { x: number; z: number }, arm = DROP): boolean {
  if (falls(w, p)) return false;
  area(w, a, { x: p.x, z: p.z, shape: { k: 'circle', r: FIELD }, look: 'drop_hammer', element: 'physical', arm, life: 0.35, dmg: 1.45, heavy: true, knockback: 1.6, tags: ['heavy', 'hammer'], mem: { onArm: (w2: World, z: Zone) => land(w2, z) } }); return true;
}
function land(w: World, z: Zone) {
  w.emit({ type: 'fx', fx: 'hammer_fall', x: z.x, z: z.z, r: FIELD, element: 'physical' }); w.emit({ type: 'shake', x: z.x, z: z.z, power: 0.35 });
  const a = w.actor(z.ownerId); if (!a || a.dead || w.has(a, 'invulnerable') || dist(a.x, a.z, z.x, z.z) > FIELD + 0.3 || w.state.time < (a.mem.wary ?? 0)) return;
  a.mem.wary = w.state.time + DAZED + WARY; w.emit({ type: 'fx', fx: 'hammer_hit', x: a.x, z: a.z, r: 2, element: 'physical' });
  w.damage(null, a, { amount: a.stats.maxHp * 0.03, flat: true, element: 'fire', dot: true }); if (a.dead) return; expose(w, a, DAZED); w.status(a, 'vulnerable', DAZED);
}

rule('chainforge', {
  tick({ w, warden: a, t, m }) {
    if (!a || w.has(a, 'invulnerable') || t < 6) return; const phase = Math.min(2, a.boss?.phase ?? 1), l = fields(w, a), n = l.length; if (t < (m.next ?? 0)) return;
    if (m.phase !== phase) { m.phase = phase; m.beat = 0; } const k = m.beat++ as number; m.next = t + BEAT[phase - 1]!;
    if (phase < 2) { for (const o of [0, 3]) drop(w, a, l[(k + o) % n]!); return; }
    const gap = Math.floor(k / STAY); for (let i = 0; i < n; i++) if (i !== gap % n && i !== (gap + 1) % n) drop(w, a, l[i]!);
  },
  calm({ w }) { w.state.zones = w.state.zones.filter((z) => z.look !== 'drop_hammer'); },
});
