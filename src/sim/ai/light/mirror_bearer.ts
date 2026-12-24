/** Spiegelträger: Sein erhobener Spiegel deckt ihn von vorn und wirft Geschosse zurück. Steht er im Licht, blendet er eine Bahn vor sich. */
import type { Actor, Projectile } from '../../../contracts/sim';
import type { World } from '../../World';
import { angleDiff, angleTo } from '../../../core/math';
import { Abilities, reg } from '../../registry';
import { foe } from '../../../data/enemies/abilities';
import { SHOT_TURN } from '../../combat/projectiles';
import type { DamageSpec } from '../../combat/damage';
import { litSoon, standsLit } from '../../world/beam';
import { brain, press } from '../enemies';
import { area } from '../kit';
import { approach, orbit, requestSlot, use } from '../tactics';
import { enemy, lane, rayLen, res } from './kit';

/** halber Winkel, den der Spiegel deckt */ export const MIRROR_ARC = 1.15;
/** Schaden und Tempo eines zurückgeworfenen Geschosses */ const BACK = { dmg: 0.7, speed: 0.75 };
reg(Abilities,
  foe('mi_spear', 'Speerstoß', 2.9, 0.7, 2, { anim: 'thrust', turn: 2.6, recover: 0.9, hits: [lane(3.4, 1.1, 1.15)] }),
  foe('mi_flash', 'Mit dem Spiegel blenden', 8, 1, 7, { element: 'fire', anim: 'cast', telegraph: null, move: 0, turn: 0, recover: 0.9, tags: ['light'],
    onStart: ({ w, a, aim }) => { area(w, a, { x: a.x, z: a.z, rot: aim, shape: { k: 'rect', l: rayLen(w, a.x, a.z, aim, 9), w: 2.4 }, look: 'mirror_glare', element: 'fire', arm: 1, life: 0.3, dmg: 0.7, status: [{ id: 'dazzled', dur: 2.5 }], tags: ['light'] }); } }),
);
enemy('mirror_bearer', 'Spiegelträger', 'Er trägt einen mannshohen Messingspiegel vor sich her und wirft damit Geschosse zurück. Greif ihn von der Seite oder von hinten an.', 'lost', 'tank', { hp: 600, power: 31, armor: 44, speed: 2.7, radius: 0.6, scale: 1.12, poise: 100, xp: 26, abilities: ['mi_flash', 'mi_spear'], sense: 12, keep: 2, cost: 4, resist: res({ fire: 0.2, lightning: -0.25, physical: 0.1 }) });

/** Geradeaus zurück zum Schützen, langsamer und ohne nachzulenken: Wer weitergeht, wird nicht getroffen. */
SHOT_TURN.set('mirror_bearer', (w: World, a: Actor, p: Projectile) => {
  if (!a.guarding || Math.abs(angleDiff(a.facing, p.dir + Math.PI)) > MIRROR_ARC) return false; const o = w.actor(p.ownerId), s = p.mem.spec as DamageSpec | undefined;
  p.dir = o ? angleTo(p.x, p.z, o.x, o.z) : p.dir + Math.PI; p.team = a.team; p.ownerId = a.id; p.targetId = 0; p.homing = 0; p.speed *= BACK.speed; p.life = Math.max(p.life, 1.6); p.pierce = 0; p.mem.seen = [a.id]; p.mem.onHit = p.mem.explode = undefined;
  if (s) p.mem.spec = { amount: BACK.dmg * a.stats.power, flat: true, element: s.element, knockback: 0.4, tags: [] } satisfies DamageSpec; a.stamina = Math.max(0, a.stamina - 6);
  w.emit({ type: 'fx', fx: 'mirror_ping', x: a.x + Math.sin(a.facing) * a.radius, z: a.z + Math.cos(a.facing) * a.radius, r: 0.8, element: p.element, dir: p.dir }); return true;
});
brain('mirror_bearer', (c) => {
  const { w, a } = c, m = a.mem; if (a.stamina <= 5) m.down = true; else if (a.stamina > 55) m.down = false; // müde Arme: Der Spiegel sinkt eine Weile
  m.guardOff = c.now; const up = c.gap < 14 && !m.down; a.intent.guard = up;
  if ((standsLit(a) || litSoon(w, a.x, a.z, 0.4)) && c.gap > 0.8 && use(c, 'mi_flash', [0.9, 1.6])) return;
  if (requestSlot(c)) { if (use(c, 'mi_spear', [0.9, 1.8])) return; if (c.gap > 0.5) approach(c, up ? 1.8 : 1); else a.intent.face = c.dir; return; }
  if (c.gap < 7) orbit(c, 3, 1); else press(c, 3);
});
