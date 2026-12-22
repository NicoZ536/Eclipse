/** Kürzel für Bossdefinitionen. Schwere Angriffe kündigen sich mindestens 0,8 s an. */
import type { AbilityDef, EnemyDef } from '../../contracts/defs';
import type { BossId, Element } from '../../contracts/ids';
import type { Actor } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { aliveHeroes } from '../../sim/ai/util';
import { angleTo } from '../../core/math';
export const heavy = (id: string, name: string, range: number, windup: number, cooldown: number, o: Partial<AbilityDef> = {}): AbilityDef => ({
  id, name, desc: '', icon: id, slot: 'enemy', element: 'physical', cooldown, windup, active: 0.2, recover: 0.7, anim: 'slam', move: 0, turn: 2, range, aim: 'target', armored: true, tags: ['heavy'], ...o,
});
/** Verlust aus einer Mechanik: umgeht Rolle und Deckung, tötet aber nie allein – auch nicht, wer verwundbar oder markiert ist. */
export function drain(w: World, a: Actor, h: Actor, share: number, keep: number, element: Element = 'shadow') {
  const more = (w.has(h, 'vulnerable') ? 1.25 : 1) * (w.has(h, 'mark') ? 1.2 : 1) * (w.has(a, 'empower') ? 1.3 : 1), v = Math.min(h.stats.maxHp * share, h.hp + h.shield - Math.max(1, h.hp * keep)) / more;
  return v > 0 ? w.damage(a, h, { amount: v, flat: true, dot: true, element, unblockable: true }) : 0;
}
/** Strafe für verfehlte Mechaniken: drei Druckwellen über die aktive Phase, zusammen `share` der Lebenspunkte. Schutzschilde helfen, Rollen nicht. */
export const doom = (share: number): NonNullable<AbilityDef['onTick']> => ({ w, a, def }, t, dt) => {
  for (let i = 0; i < 3; i++) { const at = (i * def.active) / 3; if (t < at || t - dt >= at) continue; for (const h of aliveHeroes(w)) { drain(w, a, h, share / 3, 0.02, def.element); if (!i) w.push(h, angleTo(a.x, a.z, h.x, h.z), 2.5); } }
};
export const bossDef = (id: BossId, name: string, title: string, desc: string, epitaph: string, o: Pick<EnemyDef, 'hp' | 'abilities'> & Partial<EnemyDef>): EnemyDef => ({
  id, name, desc, family: 'boss', role: 'boss', brain: `boss_${id}`, power: 26, armor: 35, speed: 2.8, radius: 1.4, scale: 2.2, poise: 500, xp: 400, sense: 40, keep: 2, cost: 99, ...o, boss: { id, title, phases: [0.68, 0.36], epitaph },
});
