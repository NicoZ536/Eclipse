/** Kürzel für Bossdefinitionen. Schwere Angriffe kündigen sich mindestens 0,8 s an. */
import type { AbilityDef, EnemyDef } from '../../contracts/defs';
import type { BossId } from '../../contracts/ids';
import { aliveHeroes } from '../../sim/ai/util';
import { angleTo } from '../../core/math';
export const heavy = (id: string, name: string, range: number, windup: number, cooldown: number, o: Partial<AbilityDef> = {}): AbilityDef => ({
  id, name, desc: '', icon: id, slot: 'enemy', element: 'physical', cooldown, windup, active: 0.2, recover: 0.7, anim: 'slam', move: 0, turn: 2, range, aim: 'target', armored: true, tags: ['heavy'], ...o,
});
/**
 * Strafe für verfehlte Mechaniken: drei Druckwellen über die aktive Phase (≥ 0,8 s), zusammen `share` der Lebenspunkte.
 * Nicht ausweichbar (dot umgeht die Unverwundbarkeit der Rolle), Schutzschilde helfen.
 */
export const doom = (share: number): NonNullable<AbilityDef['onTick']> => ({ w, a, def }, t, dt) => {
  for (let i = 0; i < 3; i++) { const at = (i * def.active) / 3; if (t < at || t - dt >= at) continue; for (const h of aliveHeroes(w)) w.damage(a, h, { amount: (h.stats.maxHp * share) / 3, flat: true, element: def.element, heavy: true, dot: true, canCrit: false, tags: ['mechanic', 'zone'] }); if (!i) for (const h of aliveHeroes(w)) w.push(h, angleTo(a.x, a.z, h.x, h.z), 2.5); }
};
export const bossDef = (id: BossId, name: string, title: string, desc: string, epitaph: string, o: Pick<EnemyDef, 'hp' | 'abilities'> & Partial<EnemyDef>): EnemyDef => ({
  id, name, desc, family: 'boss', role: 'boss', brain: `boss_${id}`, power: 26, armor: 35, speed: 2.8, radius: 1.4, scale: 2.2, poise: 500, xp: 400, sense: 40, keep: 2, cost: 99, ...o, boss: { id, title, phases: [0.68, 0.36], epitaph },
});
