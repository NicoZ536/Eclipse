/** Sigmar, der Verdunkler: löscht Lampen und kommt aus dem Dunkel. */
import { Abilities, Enemies, reg } from '../../sim/registry';
import { angleTo, dist } from '../../core/math';
import { arenaOf } from '../../sim/ai/bosses/core';
import { area, blink, ringWave } from '../../sim/ai/kit';
import { visibleHeroes } from '../../sim/ai/senses';
import { inTurn, isGroup } from '../../sim/party';
import { inLight, lamps, setLamp } from '../../sim/world/doors/archive';
import type { Actor, Zone } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { bossDef, heavy } from './kit';

/** Brennende Lampe, die ihm am nächsten steht */
export const nearLamp = (w: World, a: Actor) => lamps(w).filter((i) => i.state === 1).sort((p, q) => dist(p.x, p.z, a.x, a.z) - dist(q.x, q.z, a.x, a.z))[0];
const douse = (w: World, z: Zone) => { for (const i of lamps(w)) if (i.state === 1 && dist(i.x, i.z, z.x, z.z) < 1) setLamp(w, i, false); };
/** Der Ruß fällt auf die Lampe: Wer dicht daneben steht, bekommt ihn ab. */
const snuff = (w: World, a: Actor, x: number, z: number, arm: number) => { w.emit({ type: 'fx', fx: 'snuff_throw', x: a.x, z: a.z, r: 0.8, element: 'shadow', x2: x, z2: z }); area(w, a, { x, z, shape: { k: 'circle', r: 2.4 }, look: 'snuff', element: 'shadow', arm, dmg: 0.8, heavy: true, knockback: 1.6, mem: { onArm: douse } }); };

reg(Abilities,
  heavy('sm_staff', 'Löschstab stoßen', 5.2, 0.9, 2.6, { element: 'shadow', anim: 'thrust', turn: 2.2, recover: 0.6, hits: [{ at: 0.04, shape: { k: 'rect', l: 5.8, w: 1.8 }, damage: 1.05, heavy: true, knockback: 1.2 }] }),
  heavy('sm_sweep', 'Löschstab schwingen', 4.6, 0.95, 4, { element: 'shadow', anim: 'sweep', turn: 2, hits: [{ at: 0.05, shape: { k: 'cone', r: 5, arc: 2.7 }, damage: 1.05, heavy: true, knockback: 2 }] }),
  heavy('sm_snuff', 'Lampe löschen', 18, 0.9, 13, { element: 'shadow', anim: 'castUp', aim: 'self', turn: 0, recover: 0.7, telegraph: null, onActive: ({ w, a }) => { const i = nearLamp(w, a); if (i) snuff(w, a, i.x, i.z, 1.3); } }),
  // Heißes Wachs aus dem Dunkel: eine Lache je Held
  heavy('sm_wax', 'Heißes Wachs', 16, 0.9, 7, { element: 'fire', anim: 'throw', turn: 2.4, recover: 0.6, telegraph: null, onActive: ({ w, a }) => {
    const all = visibleHeroes(w, a), hs = isGroup(w) ? inTurn(a, 'wax', all, 3) : all; hs.forEach((h, k) => area(w, a, { x: h.x + h.vx * 0.35, z: h.z + h.vz * 0.35, shape: { k: 'circle', r: 2 }, look: 'hot_wax', element: 'fire', arm: 1.05 + k * 0.12, dmg: 0.85, status: [{ id: 'slow', dur: 1.5 }] }));
  } }),
  // Gleitet durchs Dunkel neben sein Ziel. Den Schlag danach kündigt er wie immer an.
  heavy('sm_glide', 'Durch das Dunkel gleiten', 18, 0.6, 7, { element: 'shadow', anim: 'dash', turn: 0, active: 0.1, recover: 0.2, telegraph: null, tags: ['blink'], onActive: ({ w, a, target }) => {
    if (!target) return; const c = arenaOf(w, a), back = angleTo(target.x, target.z, a.x, a.z); for (const o of [Math.PI, 2.4, -2.4, 1.6, -1.6, 0]) { const x = target.x + Math.sin(back + o) * 2.6, z = target.z + Math.cos(back + o) * 2.6; if (dist(x, z, c.x, c.z) < c.r - 1 && blink(w, a, x, z, target, 'dark_glide')) { a.facing = a.pf = angleTo(a.x, a.z, target.x, target.z); return; } } } }),
  // Phase 2: alle Lampen auf einmal, danach laufen Ringe aus Ruß nach außen.
  heavy('sm_blackout', 'Alles aus', 99, 1.5, 26, { element: 'shadow', anim: 'roar', aim: 'self', turn: 0, recover: 1.2, telegraph: null, onActive: ({ w, a }) => {
    for (const i of lamps(w)) if (i.state === 1) snuff(w, a, i.x, i.z, 1); w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.5 }); ringWave(w, a, { look: 'dark_ring', element: 'shadow', arm: 0.9, radii: [2.6, 6, 9.4], width: 1.7, delay: 0.55, dmg: 0.85, heavy: true, knockback: 1.2 });
  } }),
);
export { inLight };
reg(Enemies, bossDef('archive_warden', 'Sigmar, der Verdunkler', 'Löscht jedes Licht', 'Karhaz wollte nicht, dass jemand vom Auftrag für die Kette liest. Sigmar sorgt seit hundert Jahren dafür.', 'Er hat sich zu einer Lampe gesetzt und liest.', {
  hp: 5300, power: 22, armor: 20, speed: 3, radius: 0.95, scale: 1.8, poise: 380, xp: 230, resist: { shadow: 0.4, fire: -0.15 }, abilities: ['sm_staff', 'sm_sweep', 'sm_snuff', 'sm_wax', 'sm_glide', 'sm_blackout'],
}));
Enemies.get('archive_warden').boss!.phases = [0.5];
