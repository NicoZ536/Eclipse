/** Elementreaktionen: Blitzketten und geteilter Schaden der Seelenbindung. */
import type { Actor } from '../../contracts/sim';
import type { World } from '../World';
import { dist2 } from '../../core/math';
import { fv } from './effects';

/** Blitztreffer auf elektrisierte oder durchnässte Ziele springen auf nahe Gegner über. */
export function chainLightning(w: World, src: Actor, t: Actor, amount: number) {
  const shock = t.statuses.find((s) => s.id === 'shock')?.stacks ?? 0, wet = w.has(t, 'wet') ? 1 : 0;
  if (!shock && !wet) return;
  const jumps = shock + wet + fv(src, 'chain_jumps'), frac = 0.3 + 0.12 * wet;
  const near = w.query(t.x, t.z, 6, (b) => b.team === t.team && b.id !== t.id).sort((a, b) => dist2(a.x, a.z, t.x, t.z) - dist2(b.x, b.z, t.x, t.z) || a.id - b.id);
  for (const b of near.slice(0, jumps)) {
    w.emit({ type: 'fx', fx: 'chain_lightning', x: t.x, z: t.z, x2: b.x, z2: b.z, r: 1, element: 'lightning' });
    w.damage(src, b, { amount: amount * frac, flat: true, raw: true, element: 'lightning', secondary: true, canCrit: false, poise: 4, x: t.x, z: t.z });
  }
}

/** Seelenbindung: Der Partner erleidet den angegebenen Anteil des Schadens mit. */
export function shareSoulbind(w: World, src: Actor | null, t: Actor, amount: number) {
  const s = t.statuses.find((x) => x.id === 'soulbind'); if (!s?.linkId) return;
  const o = w.actor(s.linkId); if (!w.isAlive(o)) return;
  const caster = w.actor(s.srcId) ?? src;
  w.damage(caster, o, { amount: amount * (s.value || 0.4), flat: true, raw: true, element: 'spirit', linked: true, secondary: true, canCrit: false, dot: true });
}
