/** Lichtmotte: sucht das Licht, statt es zu meiden. Darin ist sie stärker und schneller und streut doppelt so viel Staub. */
import type { Zone } from '../../../contracts/sim';
import type { World } from '../../World';
import { dist } from '../../../core/math';
import { Abilities, reg } from '../../registry';
import { foe } from '../../../data/enemies/abilities';
import { isLit, onLit, standsLit } from '../../world/beam';
import { brain, press } from '../enemies';
import { area } from '../kit';
import { navOf, walkTo } from '../nav';
import { orbit, requestSlot, retreat, sidestep, use, type Ctx } from '../tactics';
import { enemy, lane, res } from './kit';

reg(Abilities,
  // Der Staub fällt erst herab: Er liegt unter dem Ziel, im Licht noch einmal daneben.
  foe('lm_dust', 'Flügelstaub', 7, 0.7, 4.5, { element: 'poison', anim: 'cast', aim: 'point', telegraph: null, move: 0, recover: 0.6, onActive: ({ w, a, aimX, aimZ, aim }) => {
    const put = (x: number, z: number, arm: number): Zone => area(w, a, { x, z, shape: { k: 'circle', r: 2.2 }, look: 'moth_dust', element: 'poison', arm, life: 3, every: 0.6, dmg: 0.2, status: [{ id: 'slow', dur: 0.9 }] });
    put(aimX, aimZ, 0.7); if (standsLit(a)) put(aimX + Math.cos(aim) * 3.4 * (a.id % 2 ? 1 : -1), aimZ - Math.sin(aim) * 3.4 * (a.id % 2 ? 1 : -1), 0.9);
  } }),
  foe('lm_dive', 'Sturzflug', 6, 0.65, 4.5, { anim: 'dash', lunge: 5, active: 0.32, recover: 0.8, telegraph: { k: 'rect', l: 6.4, w: 1.3 }, hits: [lane(1.9, 1.3, 1.15, { at: 0.26, knockback: 0.8 })] }),
);
enemy('lamp_moth', 'Lichtmotte', 'Eine Motte, so groß wie ein Hund. Das Turmlicht macht sie nicht schwach, sondern stärker. Lock sie ins Dunkle.', 'beast', 'skirmisher', { hp: 322, power: 28, speed: 4.3, radius: 0.5, poise: 28, xp: 19, abilities: ['lm_dust', 'lm_dive'], sense: 15, keep: 2.6, cost: 2.5, resist: res({ poison: 0.5, fire: -0.4 }) });
onLit('lamp_moth', (w: World, a, s) => { if (s.lit) for (const id of ['empower', 'haste'] as const) { const cur = a.statuses.find((x) => x.id === id); if (!cur || cur.t < 0.5) w.status(a, id, 1.5); } return true; });
/** Liegt Licht nahe beim Ziel, fliegt sie dorthin. */
function toLight(c: Ctx): boolean {
  const { w, a, t } = c, m = a.mem; if (standsLit(a)) return false;
  if (c.now >= (m.glowAt ?? 0)) { m.glowAt = c.now + 0.5; m.glowTo = null; const n = navOf(w); find: for (let r = 1.5; r <= 6; r += 1.5) for (let i = 0; i < 10; i++) { const an = (i / 10) * Math.PI * 2 + a.id, x = t.x + Math.sin(an) * r, z = t.z + Math.cos(an) * r; if (isLit(w, x, z) && n.fits(x, z, a.radius) && dist(a.x, a.z, x, z) < 9) { m.glowTo = { x, z }; break find; } } }
  const g = m.glowTo as { x: number; z: number } | null; return !!g && walkTo(w, a, g.x, g.z, 1);
}
brain('lamp_moth', (c) => {
  if (sidestep(c, false)) return; if (requestSlot(c)) { if (c.gap > 2 && use(c, 'lm_dive', [0.8, 1.6])) return; if (use(c, 'lm_dust', [0.8, 1.6])) return; }
  if (toLight(c)) return; if (c.gap < 1.6 && retreat(c)) return; if (c.gap < 5) orbit(c, 3.4, 0.8); else press(c, 3.4);
});
