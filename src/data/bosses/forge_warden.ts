/** Sigrun, die Aufseherin: Kettenpeitsche und Taktstock. Der Takt der Fallhämmer steht in sim/world/doors/chainforge. */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { angleTo, dist } from '../../core/math';
import { area } from '../../sim/ai/kit';
import { arenaOf } from '../../sim/ai/bosses/core';
import { visibleHeroes } from '../../sim/ai/senses';
import { inTurn } from '../../sim/party';
import { drop, fields } from '../../sim/world/doors/chainforge';
import { chargeTick, halt } from '../enemies/abilities';
import { bossDef, heavy } from './kit';

reg(Abilities,
  heavy('sg_lash', 'Kettenpeitsche', 5.8, 0.85, 2.4, { anim: 'thrust', turn: 2.2, hits: [{ at: 0.05, shape: { k: 'rect', l: 6.8, w: 1.9 }, damage: 1.1, heavy: true, knockback: 1 }] }),
  heavy('sg_whirl', 'Kette im Kreis', 4, 1, 5, { aim: 'self', anim: 'spin', turn: 0, recover: 0.8, hits: [{ at: 0.05, shape: { k: 'circle', r: 4.6 }, damage: 1.1, heavy: true, knockback: 3.4 }] }),
  heavy('sg_crack', 'Kette von oben', 5, 1.1, 6, { anim: 'slam', turn: 1.6, recover: 1, unblockable: true, hits: [{ at: 0, shape: { k: 'rect', l: 6, w: 2.6 }, damage: 1.55, heavy: true, knockback: 1.4, fx: 'chain_smash' }] }),
  heavy('sg_drive', 'Antreiben', 10, 0.95, 7, { anim: 'dash', turn: 1.9, active: 0.8, lunge: 10, recover: 0.8, unblockable: true, telegraph: { k: 'rect', l: 11.4, w: 2.8 }, tags: ['charge', 'heavy'], onTick: chargeTick({ dmg: 1.25, width: 1.4, knockback: 2.6, stunOnWall: 3 }), onEnd: halt }),
  // Mit dem Taktstock zeigt sie auf die Felder, denen die Helden am nächsten stehen.
  heavy('sg_beat', 'Den Takt vorgeben', 99, 1, 10, { anim: 'castUp', turn: 2, recover: 0.7, telegraph: null, onActive: ({ w, a }) => {
    w.emit({ type: 'fx', fx: 'baton', x: a.x, z: a.z, r: 2, element: 'physical' }); const l = fields(w, a);
    for (const h of inTurn(a, 'beat', visibleHeroes(w, a), (a.boss?.phase ?? 1) > 1 ? 3 : 2)) { const p = [...l].sort((q, r) => dist(q.x, q.z, h.x, h.z) - dist(r.x, r.z, h.x, h.z))[0]!; drop(w, a, p, 1.2); }
  } }),
  // Kettenglieder rollen auf den Schienen quer durch die Halle: Bahnen durch die Helden, dazwischen ist Platz.
  heavy('sg_links', 'Glieder rollen lassen', 99, 1.1, 14, { aim: 'self', anim: 'roar', turn: 0, recover: 0.9, telegraph: null, onActive: ({ w, a }) => {
    const c = arenaOf(w, a), hs = inTurn(a, 'links', visibleHeroes(w, a), 3), dir = hs[0] ? angleTo(a.x, a.z, hs[0].x, hs[0].z) + Math.PI / 2 : 0, used: number[] = [];
    hs.forEach((h) => { const s = (h.x - c.x) * Math.cos(dir) - (h.z - c.z) * Math.sin(dir); if (used.some((u) => Math.abs(u - s) < 3.2)) return; area(w, a, { x: c.x + Math.cos(dir) * s - Math.sin(dir) * c.r, z: c.z - Math.sin(dir) * s - Math.cos(dir) * c.r, rot: dir, shape: { k: 'rect', l: c.r * 2, w: 2.4 }, look: 'chain_roll', element: 'physical', arm: 1.3 + used.length * 0.35, life: 0.5, dmg: 1.1, heavy: true, knockback: 2 }); used.push(s); });
  } }),
);
reg(Enemies, bossDef('forge_warden', 'Sigrun, die Aufseherin', 'Gibt den Takt vor', 'Sie hat die Schmiede eingesperrt, bis das letzte Glied der Kette fertig ist. Die Hämmer schlagen immer noch in ihrem Takt.', 'Der Taktstock ist zerbrochen. Es ist so still in der Halle, dass sie zum ersten Mal ihren Atem hört.', {
  hp: 6300, power: 22, armor: 26, speed: 3, radius: 1.05, scale: 1.8, poise: 420, xp: 225, resist: { fire: 0.4, ice: -0.1 }, abilities: ['sg_lash', 'sg_whirl', 'sg_crack', 'sg_drive', 'sg_beat', 'sg_links'],
}));
Enemies.get('forge_warden').boss!.phases = [0.5];
