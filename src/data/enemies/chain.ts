/** Die Kette hinauf: Kettenwurm und Flickgeselle, Angriffe und Werte. Verhalten: sim/ai/chain. */
import type { EnemyDef, HitSpec } from '../../contracts/defs';

import { addShield, area, beam } from '../../sim/ai/kit';
import { Abilities, Enemies, reg } from '../../sim/registry';
import { setBolt } from '../../sim/world/climb/tasks';
import { chargeTick, foe, halt } from './abilities';

const cone = (r: number, arc: number, damage: number, o: Partial<HitSpec> = {}): HitSpec => ({ at: 0, shape: { k: 'cone', r, arc }, damage, knockback: 0.4, ...o });
/** So lange liegt der Wurm nach dem Schnellen offen */ export const SPENT = 1.5;
/** So lange dreht ein Geselle an einem Bolzen */ export const FIX = 2.6;

reg(Abilities,
  // Rollt sich ein und schnellt in gerader Bahn vor. Danach liegt er flach da.
  foe('crawler_spring', 'Schnellen', 8.5, 0.95, 5.5, { anim: 'dash', turn: 1.6, lunge: 7.6, active: 0.34, recover: SPENT, telegraph: { k: 'rect', l: 8.8, w: 1.4 }, tags: ['charge', 'heavy'],
    onTick: chargeTick({ dmg: 1.25, width: 0.95, knockback: 1.6 }), onEnd: ({ w, a }) => { halt({ w, a } as Parameters<typeof halt>[0]); a.mem.spent = w.state.time + SPENT; } }),
  foe('crawler_lash', 'Peitschen', 2, 0.5, 1.8, { anim: 'sweep', recover: 0.5, hits: [cone(2.4, 2, 0.85, { knockback: 0.8 })] }),
  // Glühende Niete im Bogen: Wo sie liegen bleibt, brennt der Boden kurz.
  foe('mender_rivet', 'Glühende Niete', 11, 0.7, 2.6, { anim: 'throw', move: 0, element: 'fire', turn: 2.4, recover: 0.5, telegraph: null, onActive: ({ w, a, target, aimX, aimZ }) => { const x = target ? target.x + target.vx * 0.35 : aimX, z = target ? target.z + target.vz * 0.35 : aimZ; w.emit({ type: 'fx', fx: 'rivet_arc', x: a.x, z: a.z, r: 0.4, element: 'fire', x2: x, z2: z }); area(w, a, { x, z, shape: { k: 'circle', r: 1.5 }, look: 'rivet', element: 'fire', arm: 0.95, life: 1.6, every: 0.5, dmg: 0.5, status: [{ id: 'burn', dur: 2, chance: 0.5 }] }); } }),
  foe('mender_weld', 'Panzerblech anschweißen', 8, 0.9, 7, { anim: 'castUp', element: 'fire', telegraph: null, move: 0, recover: 0.6, tags: ['buff'], onActive: ({ w, a, target }) => { if (!w.isAlive(target) || target.team !== a.team) return; beam(w, 'weld_beam', a, target, 'fire'); addShield(w, target, target.stats.maxHp * (target.elite.length || target.boss ? 0.08 : 0.25)); } }),
  foe('mender_wrench', 'Schraubenschlüssel', 1.9, 0.5, 2.2, { anim: 'sweep', recover: 0.5, hits: [cone(2.3, 1.7, 0.9, { knockback: 1.4 })] }),
  // Kniet am Bolzen. Jeder kräftige Treffer bringt ihn davon ab (sim/ai/chain).
  foe('mender_fix', 'Bolzen festdrehen', 2.6, 0.5, 3, { anim: 'channel', aim: 'point', telegraph: null, move: 0, active: FIX, recover: 0.4, tags: ['fix'],
    onActive: ({ w, a }) => { a.mem.fixHp = a.hp + a.shield; const b = w.state.interactables.find((i) => i.id === a.mem.bolt); if (b) b.data.fixing = true; },
    onTick: ({ w, a }) => { if (a.action && a.hp + a.shield < a.mem.fixHp - a.stats.maxHp * 0.06) { a.action.phase = 'recover'; a.action.t = a.action.windup + a.action.active; a.mem.fixHp = -1; } if (w.state.tick % 24 === 0) w.emit({ type: 'fx', fx: 'fix_spark', x: a.x + Math.sin(a.facing) * 0.9, z: a.z + Math.cos(a.facing) * 0.9, r: 0.6, element: 'fire' }); },
    onEnd: ({ w, a }) => { const b = w.state.interactables.find((i) => i.id === a.mem.bolt); if (b) { delete b.data.fixing; if (b.state === 2 && a.mem.fixHp > 0 && !a.dead) { setBolt(w, b, false); if (!w.mem.fixTold) { w.mem.fixTold = true; for (const p of w.players) w.toast(p.id, 'Ein Flickgeselle hat einen Bolzen wieder festgedreht. Besiegt die Gesellen zuerst!', 'bad'); } } } a.mem.bolt = 0; } }),
);

const e = (o: EnemyDef) => o;
reg(Enemies,
  e({ id: 'link_crawler', name: 'Kettenwurm', desc: 'Lose Kettenglieder, die sich zusammengezogen haben. Er rollt sich ein und schnellt geradeaus. Tritt zur Seite und schlag zu, solange er flach daliegt.', family: 'beast', role: 'skirmisher', brain: 'link_crawler', hp: 330, power: 30, armor: 30, speed: 3.7, radius: 0.5, scale: 1, poise: 46, xp: 15, abilities: ['crawler_spring', 'crawler_lash'], sense: 15, keep: 3.2, cost: 1.8, resist: { fire: 0.25, lightning: -0.3 } }),
  e({ id: 'link_mender', name: 'Flickgeselle', desc: 'Dreht gelöste Bolzen wieder fest und schweißt anderen Panzerbleche an. Besiege ihn zuerst oder triff ihn kräftig, solange er kniet.', family: 'knight', role: 'support', brain: 'link_mender', hp: 300, power: 27, armor: 12, speed: 3.6, radius: 0.45, scale: 1, poise: 30, xp: 21, abilities: ['mender_rivet', 'mender_weld', 'mender_wrench', 'mender_fix'], sense: 15, keep: 7, cost: 3, resist: { fire: 0.4, ice: -0.25 } }),
);
