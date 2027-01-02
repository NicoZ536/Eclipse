/** Der Rabenjäger: Fangeisen am Boden, Raben aus der Luft, der Sauspieß geradeaus. Wer stehen bleibt, sitzt in der Falle. */
import { rolls } from '../../sim/combat/guard';
import { Abilities, Enemies, reg } from '../../sim/registry';
import { angleTo, dist } from '../../core/math';
import { area, blink } from '../../sim/ai/kit';
import { navOf } from '../../sim/ai/nav';
import { visibleHeroes } from '../../sim/ai/senses';
import { shapeHits } from '../../sim/combat/shapes';
import { inTurn } from '../../sim/party';
import { placeOf, call } from '../../sim/ai/midbosses/core';
import type { Actor, Zone } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { chargeTick, foe, halt, heavy, midbossDef } from './kit';

/** Höchstens so viele Fangeisen liegen zugleich, je Held eines mehr */ const SNARES = 4;
/** Schnappt zu, sobald ein Held hineintritt: hält ihn kurz fest und ist danach verbraucht. */
function snap(w: World, z: Zone) {
  const a = w.actor(z.ownerId); if (!a) { z.mem.done = true; return; } // Der Jäger ist fort (Flucht bei der Jagd): seine Eisen auch
  for (const h of visibleHeroes(w, a)) {
    if (!shapeHits(z.shape, z.x, z.z, z.rot, h.x, h.z, h.radius * 0.5) || rolls(w, h)) continue; // darüber hinwegrollen geht
    w.damage(a, h, { amount: z.mem.bite, flat: true, element: 'physical', unblockable: true, tags: ['zone'], status: [{ id: 'root', dur: 1.1 }, { id: 'bleed', dur: 3 }] }); w.emit({ type: 'fx', fx: 'snare_snap', x: z.x, z: z.z, r: 1.2, element: 'physical' }); z.mem.done = true; return;
  }
}
function snares(w: World, a: Actor) {
  const n = SNARES + w.heroes.length - 1, old = w.state.zones.filter((z) => z.ownerId === a.id && z.look === 'iron_snare'), put = (x: number, z: number) => { if (!navOf(w).fits(x, z, 0.6)) return; w.emit({ type: 'fx', fx: 'trap_toss', x: a.x, z: a.z, r: 0.9, element: 'physical', x2: x, z2: z }); area(w, a, { x, z, shape: { k: 'circle', r: 1.15 }, look: 'iron_snare', element: 'physical', arm: 1, life: 11, tags: ['danger', 'snare'], mem: { bite: 0.7 * a.stats.power, onTick: snap } }); };
  for (const h of inTurn(a, 'snare', visibleHeroes(w, a), 3)) { const back = angleTo(a.x, a.z, h.x, h.z); put(h.x, h.z); for (const s of w.players.length > 1 ? [1] : [1, -1]) put(h.x + Math.sin(back + s * 1.25) * 2.9, h.z + Math.cos(back + s * 1.25) * 2.9); }
  const over = old.length + 3 - n; for (const z of old.slice(0, Math.max(0, over))) z.mem.done = true;
}
/** Raben stürzen in Bahnen vom Jäger weg; zwischen den Bahnen ist Platz. */
const dive = (w: World, a: Actor, dir: number, n: number, gap: number, arm: number) => { for (let i = 0; i < n; i++) { const d = dir + (i - (n - 1) / 2) * gap; area(w, a, { x: a.x, z: a.z, rot: d, shape: { k: 'rect', l: 13, w: 1.7, offset: a.radius * 0.6 }, look: 'raven_dive', element: 'shadow', arm: arm + Math.abs(i - (n - 1) / 2) * 0.08, dmg: 0.85, knockback: 0.6 }); } };

reg(Abilities,
  foe('rh_thrust', 'Spießstoß', 3.6, 0.6, 1.6, { anim: 'thrust', lunge: 0.8, active: 0.18, recover: 0.5, turn: 3, telegraph: { k: 'rect', l: 4.1, w: 1.3 }, hits: [{ at: 0.04, shape: { k: 'rect', l: 3.9, w: 1.3 }, damage: 1.05, knockback: 0.8 }] }),
  foe('rh_hook', 'Hakenschwung', 2.9, 0.65, 2.4, { anim: 'sweep', turn: 3, recover: 0.6, hits: [{ at: 0.02, shape: { k: 'cone', r: 3.4, arc: 2.5 }, damage: 1, knockback: 1.4, status: [{ id: 'bleed', dur: 3 }] }] }),
  // Die Jagd geradeaus: Wer ihn gegen einen Baum lockt, bekommt ihn taumelnd.
  heavy('rh_rush', 'Sauhatz', 9, 0.95, 8, { anim: 'dash', turn: 2.2, active: 0.55, recover: 0.8, lunge: 8.5, unblockable: true, tags: ['charge', 'heavy'], telegraph: { k: 'rect', l: 9.9, w: 1.8 }, onTick: chargeTick({ dmg: 1.45, width: 0.85, knockback: 2.2, stunOnWall: 2 }), onEnd: halt }),
  heavy('rh_snares', 'Fangeisen', 12, 0.8, 11, { anim: 'throw', turn: 3, recover: 0.6, telegraph: null, tags: ['trap'], onActive: ({ w, a }) => { snares(w, a); call({ w, a }, 'snare', 20); } }),
  heavy('rh_ravens', 'Rabensturz', 13, 0.85, 7, { element: 'shadow', anim: 'castUp', turn: 3, recover: 0.8, telegraph: null, onActive: ({ w, a, aim }) => { const two = a.midboss!.phase > 1; dive(w, a, aim, 3, 0.5, 0.95); if (two) dive(w, a, aim, 4, 0.5, 1.75); } }),
  // Im Schwarm verschwinden, neben der Beute wieder auftauchen: Die Hatz folgt sofort, mit voller Vorwarnung.
  heavy('rh_flock', 'Im Schwarm', 14, 0.8, 12, { element: 'shadow', anim: 'roar', turn: 0, active: 0.1, recover: 0.2, telegraph: null, tags: ['blink'], onActive: ({ w, a, target }) => {
    const t = target ?? visibleHeroes(w, a)[0]; if (!t) return; const p = placeOf(w, a), n = navOf(w), base = angleTo(t.x, t.z, p.x, p.z);
    for (const o of [0.4, -0.4, 1, -1, 1.8, -1.8, 2.6, 3.1]) for (const d of [6.5, 5]) { const x = t.x + Math.sin(base + o) * d, z = t.z + Math.cos(base + o) * d; if (dist(x, z, p.x, p.z) > p.r - a.radius || !n.fits(x, z, a.radius) || !blink(w, a, x, z, t, 'raven_step')) continue; a.facing = a.pf = angleTo(x, z, t.x, t.z); return; }
  } }),
);
reg(Enemies, midbossDef('raven_hunter', 'woods', 'Der Rabenjäger', 'Jäger der Holzfäller', 'Ein toter Jäger mit zahmen Raben. Er hält Holzfäller gefangen, damit andere kommen, um sie zu befreien. Achte auf seine Fangeisen und lock ihn beim Rennen gegen einen Baum.', 'lost', {
  hp: 5200, power: 30, armor: 10, speed: 4.1, resist: { shadow: 0.25, spirit: -0.2 }, abilities: ['rh_thrust', 'rh_hook', 'rh_rush', 'rh_snares', 'rh_ravens', 'rh_flock'],
}));
