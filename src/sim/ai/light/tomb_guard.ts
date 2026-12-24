/** Gruftwächter: im Dunkeln starr, langsam und kaum zu verletzen. Im Licht erwacht er ganz und bleibt es noch eine Weile. */
import type { Actor } from '../../../contracts/sim';
import type { World } from '../../World';
import { Abilities, reg } from '../../registry';
import { foe } from '../../../data/enemies/abilities';
import { onLit, standsLit } from '../../world/beam';
import { brain } from '../enemies';
import { area } from '../kit';
import { navOf } from '../nav';
import { approach, requestSlot, use } from '../tactics';
import { circle, cone, enemy, res } from './kit';

/** So lange bleibt er nach dem Licht wach */ export const AWAKE = 6;
export const awake = (w: World, a: Actor) => standsLit(a) || (a.mem.wakeTo ?? 0) > w.state.time;
reg(Abilities,
  foe('tg_scythe', 'Weite Sichel', 4.2, 1.1, 3.2, { anim: 'sweep', armored: true, turn: 1.5, recover: 1, tags: ['heavy'], hits: [cone(4.9, 2.5, 1.05, { heavy: true, knockback: 2.4 })] }),
  foe('tg_slam', 'Sichel in den Boden', 4.6, 1.25, 6, { anim: 'slam', armored: true, unblockable: true, turn: 1.1, recover: 1.3, tags: ['heavy', 'aoe'], hits: [circle(2.6, 1.45, 2.7, { heavy: true, knockback: 1.6, fx: 'scythe_slam' })],
    // Nur wach bricht der Boden weiter auf.
    onActive: ({ w, a, aim }) => { w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.7 }); if (!awake(w, a)) return; const x = a.x + Math.sin(aim) * 2.7, z = a.z + Math.cos(aim) * 2.7, n = navOf(w); for (const o of [-0.7, 0, 0.7]) for (let i = 0; i < 3; i++) { const d = 3.5 + i * 2, px = x + Math.sin(aim + o) * d, pz = z + Math.cos(aim + o) * d; if (n.clearance(px, pz) < 0) break; area(w, a, { x: px, z: pz, shape: { k: 'circle', r: 1 }, look: 'grave_crack', element: 'physical', arm: 0.6 + i * 0.22, dmg: 0.75 }); } } }),
  foe('tg_wake', 'Erwachen', 99, 1, 14, { anim: 'roar', aim: 'self', armored: true, telegraph: null, move: 0, turn: 0, recover: 0.6, tags: ['heavy'],
    onStart: ({ w, a }) => { area(w, a, { x: a.x, z: a.z, shape: { k: 'ring', r: 5, inner: 0.5 }, look: 'wake_ring', element: 'physical', arm: 1, dmg: 0.8, heavy: true, knockback: 2.6 }); }, onActive: ({ w, a }) => { w.emit({ type: 'fx', fx: 'tomb_wake', x: a.x, z: a.z, r: 3, element: 'fire' }); w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.5 }); } }),
);
enemy('tomb_guard', 'Gruftwächter', 'Ein Riese aus Stein, der die Grüfte bewacht. Im Dunkeln prallt vieles an ihm ab, erst im Turmlicht könnt ihr ihn richtig verletzen.', 'giant', 'bruiser', { hp: 1900, power: 58, armor: 36, speed: 1.9, radius: 1.3, scale: 2, poise: 340, xp: 67, abilities: ['tg_wake', 'tg_slam', 'tg_scythe'], sense: 13, keep: 2.3, cost: 8, resist: res({ fire: 0.3, poison: 0.5, lightning: -0.25 }) });
/** wach statt geblendet */
onLit('tomb_guard', (w, a, s) => { if (s.lit) { if (!((a.mem.wakeTo ?? 0) > w.state.time)) a.mem.rouse = true; a.mem.wakeTo = w.state.time + AWAKE; w.clearStatus(a, 'fortify'); } return true; });
brain('tomb_guard', (c) => {
  const { w, a } = c, m = a.mem, up = awake(w, a); requestSlot(c, false, 2.6, true);
  if (m.rouse) { m.rouse = false; m.next = 0; if (use(c, 'tg_wake', [0.4, 0.8], { sight: false })) return; }
  const rest: [number, number] = up ? [0.9, 1.7] : [2, 3.2]; if (w.rng.chance(0.4) && use(c, 'tg_slam', rest)) return; if (use(c, 'tg_scythe', rest)) return; if (use(c, 'tg_slam', rest)) return;
  if (c.gap > 1.3) approach(c, up ? 1.1 : 0.5); else a.intent.face = c.dir;
}, (w, a) => {
  if (awake(w, a)) { a.mem.stone = false; return; } if (!a.mem.stone) { a.mem.stone = true; if (a.mem.wakeTo) w.emit({ type: 'fx', fx: 'tomb_sleep', x: a.x, z: a.z, r: 2, element: 'physical' }); }
  const f = a.statuses.find((s) => s.id === 'fortify'); if (!f || f.t < 1) w.status(a, 'fortify', 3);
});
