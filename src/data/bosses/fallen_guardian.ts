/** Der Gefallene Wächter: Schwerthiebe und Bodenwellen, dann Schatten, zuletzt der gebrochene Schwur. */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { angleTo } from '../../core/math';
import { chargeTick } from '../enemies/abilities';
import { area, groundWave, ringWave } from '../../sim/ai/kit';
import { aliveHeroes } from '../../sim/ai/util';
import { bossDef, heavy } from './kit';

const wave = { look: 'ground_wave', element: 'physical' as const, len: 13, width: 2.2, speed: 11, arm: 0.35, dmg: 1.1, heavy: true, knockback: 1.2 };
reg(Abilities,
  heavy('fg_cleave', 'Schwerthieb', 4.6, 1, 2, { anim: 'sweep', lunge: 0.8, hits: [{ at: 0.04, shape: { k: 'cone', r: 5.6, arc: 2.4 }, damage: 1.25, heavy: true, knockback: 1.6 }] }),
  heavy('fg_backswing', 'Rückhandhieb', 4.8, 0.8, 0, { anim: 'sweep', lunge: 1.4, turn: 3.2, hits: [{ at: 0.04, shape: { k: 'cone', r: 5.6, arc: 2.2 }, damage: 1.15, heavy: true, knockback: 1.6 }] }),
  heavy('fg_overhead', 'Richtschlag', 6, 1.2, 6, { unblockable: true, turn: 1.6, recover: 1.2, hits: [{ at: 0, shape: { k: 'rect', l: 7.2, w: 2.4 }, damage: 1.8, heavy: true, knockback: 1, fx: 'slam' }], onActive: ({ w, a }) => w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.8 }) }),
  // Bodenwelle: in Phase 1 eine, danach drei Bahnen
  heavy('fg_wave', 'Bodenwelle', 13, 1.1, 6, { turn: 1.4, recover: 0.9, telegraph: { k: 'rect', l: 4, w: 2.2 }, onActive: ({ w, a, aim }) => { for (const o of a.boss!.phase > 1 ? [-0.5, 0, 0.5] : [0]) groundWave(w, a, aim + o, wave); w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.6 }); } }),
  // Phase 2: Schatten
  heavy('fg_shadowrush', 'Schattensturm', 11, 0.9, 7, { element: 'shadow', anim: 'dash', active: 0.45, lunge: 9.5, recover: 0.4, telegraph: { k: 'rect', l: 11, w: 2.8 }, onTick: chargeTick({ dmg: 1.2, width: 1.5, knockback: 1.6 }) }),
  heavy('fg_pools', 'Schattenfelder', 14, 0.8, 9, { element: 'shadow', anim: 'castGround', telegraph: null, recover: 0.5, onActive: ({ w, a }) => {
    const put = (x: number, z: number, arm: number) => area(w, a, { x, z, shape: { k: 'circle', r: 2.2 }, look: 'shadow_pool', element: 'shadow', arm, life: 2.6, every: 0.65, dmg: 0.55, status: [{ id: 'weaken', dur: 3 }] });
    const hs = aliveHeroes(w); for (const h of hs) { put(h.x, h.z, 1.05); put(h.x + h.vx * 0.9, h.z + h.vz * 0.9, 1.35); } for (let i = hs.length * 2; i < 8; i++) { const an = w.rng.range(0, 6.283), r = w.rng.range(3, 9); put(a.x + Math.sin(an) * r, a.z + Math.cos(an) * r, 1.05 + i * 0.08); }
  } }),
  // Phase 3: Eclipse-Energie
  heavy('fg_rings', 'Eclipse-Ringe', 9, 1.1, 10, { element: 'arcane', aim: 'self', turn: 0, recover: 1, unblockable: true, hits: [{ at: 0, shape: { k: 'circle', r: 3.4 }, damage: 1.5, heavy: true, knockback: 1.5, fx: 'eclipse_burst' }], onActive: ({ w, a }) => ringWave(w, a, { look: 'eclipse_ring', element: 'arcane', arm: 0.6, radii: [4.6, 8.2, 11.8], width: 2, delay: 0.6, dmg: 1.1, heavy: true }) }),
  heavy('fg_crescent', 'Eclipse-Klinge', 12, 1, 5, { element: 'arcane', anim: 'sweep', turn: 1.8, telegraph: { k: 'rect', l: 11, w: 1.6 }, onActive: ({ w, a, target, aim }) => { groundWave(w, a, aim, { ...wave, look: 'eclipse_wave', element: 'arcane', width: 1.6, arm: 0.1 }); for (const h of aliveHeroes(w)) if (h !== target) groundWave(w, a, angleTo(a.x, a.z, h.x, h.z), { ...wave, look: 'eclipse_wave', element: 'arcane', width: 1.6, arm: 0.5 }); } }),
  // Mechanik: nur zwei gleichzeitig gehaltene Siegel brechen den Schwur (Ablauf in sim/ai/bosses/fallen_guardian)
  heavy('fg_judgement', 'Gebrochener Schwur', 99, 11, 0, { element: 'arcane', aim: 'self', anim: 'channel', turn: 0, unblockable: true, telegraph: null, active: 0.3, recover: 1.6, tags: ['heavy', 'mechanic'], onActive: ({ w, a }) => {
    w.emit({ type: 'fx', fx: 'eclipse_nova', x: a.x, z: a.z, r: 16, element: 'arcane' }); w.emit({ type: 'shake', x: a.x, z: a.z, power: 1.4 }); for (const h of aliveHeroes(w)) w.damage(a, h, { amount: h.stats.maxHp * 0.55, flat: true, element: 'arcane', heavy: true, unblockable: true, canCrit: false, knockback: 3 }); w.status(a, 'empower', 8, { src: a });
  } }),
);
reg(Enemies, bossDef('fallen_guardian', 'Der Gefallene Wächter', 'Letzter Schild von Valtheris', 'Er hielt das Tor, bis es nichts mehr zu bewachen gab.', 'Sein Schwert liegt still. Die Stadt atmet aus.', {
  hp: 7600, power: 25, armor: 45, speed: 2.7, radius: 1.4, scale: 2.4, xp: 520, abilities: ['fg_cleave', 'fg_backswing', 'fg_overhead', 'fg_wave', 'fg_shadowrush', 'fg_pools', 'fg_rings', 'fg_crescent', 'fg_judgement'], resist: { shadow: 0.3, spirit: -0.15 },
}));
