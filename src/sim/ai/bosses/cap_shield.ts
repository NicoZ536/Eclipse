/** Baldur: dreht sich schwerfällig nach seinem Ziel. Hinter ihm und nach einem Aufprall an der Wand ist er verwundbar. */
import type { EffectDef } from '../../../contracts/defs';
import type { Actor } from '../../../contracts/sim';
import type { World } from '../../World';
import { angleDiff, angleTo, dist, turnTowards } from '../../../core/math';
import { visibleHeroes } from '../senses';
import { falter, home, passive } from './captain';
import { defineBoss, stalk, type Boss } from './core';

/** halber Winkel, den der Schild deckt */ export const FRONT = 1.2;
/** Drehtempo je Phase in rad/s */ const TURN = [1.3, 1.7];
/** So lange hängt der Schild nach dem Aufprall fest */ export const STUCK = 5;
/** Liegt der Schild gerade nicht vor ihm? */
export const bare = (w: World, a: Actor) => a.mem.exposed > w.state.time || a.action?.id === 'stagger' || (a.action?.id === 'bd_gate' && a.action.phase === 'recover');
export const covers = (w: World, a: Actor, s: { x: number; z: number }) => !bare(w, a) && Math.abs(angleDiff(a.facing, angleTo(a.x, a.z, s.x, s.z))) < FRONT;
export const gate: EffectDef = { id: 'cap_gate', incoming: ({ w, a, source }) => {
  if (!source || source === a || !covers(w, a, source)) return 1;
  if (!(a.mem.clangAt > w.state.time)) { a.mem.clangAt = w.state.time + 0.18; w.emit({ type: 'fx', fx: 'gate_clang', x: a.x + Math.sin(a.facing) * a.radius, z: a.z + Math.cos(a.facing) * a.radius, r: 1.2, element: 'physical', dir: a.facing }); } return 0;
} };
const aimed = (b: Boss) => Math.abs(angleDiff(b.a.facing, angleTo(b.a.x, b.a.z, b.t.x, b.t.z))) < 0.7;
/** Helden in seinem Rücken, die er mit dem Schild erreicht */
const behind = (b: Boss) => visibleHeroes(b.w, b.a).filter((h) => dist(h.x, h.z, b.a.x, b.a.z) < 4 && Math.abs(angleDiff(b.a.facing, angleTo(b.a.x, b.a.z, h.x, h.z))) > 1.6).length;

defineBoss({
  id: 'cap_shield',
  keep: 1.2, rest: [[1.1, 1.8], [0.8, 1.4]], speed: [1, 1.12], arena: [0, 0], eclipse: [0, 0],
  moves: [
    { id: 'bd_bash', w: 4, when: aimed, then: (b) => (b.phase > 1 && b.w.rng.chance(0.35) ? ['bd_gate'] : []) }, { id: 'bd_gate', w: 4, when: aimed }, { id: 'bd_ram', w: 8, max: 99, phases: [1], when: aimed },
    { id: 'bd_shove', w: 8, phases: [2], when: aimed, then: ['bd_shove'] }, { id: 'bd_swing', w: 9, when: (b) => behind(b) > 0 }, { id: 'bd_planks', w: 3, min: 4, when: aimed },
  ],
  tick(b) {
    const { w, a, m } = b; passive(a, gate);
    if (m.crashed && m.crashed !== m.crashSeen) { m.crashSeen = m.crashed; w.emit({ type: 'fx', fx: 'gate_stuck', x: a.x + Math.sin(a.facing) * a.radius, z: a.z + Math.cos(a.facing) * a.radius, r: 2, element: 'physical', dir: a.facing }); falter(w, a, STUCK, 0.05); }
    // Ein Tor dreht sich nicht schnell: Gerüst und Bewegung sehen nur die Richtung, die er in diesem Schritt schafft.
    b.dir = turnTowards(a.facing, b.dir, TURN[b.phase - 1]! * b.dt); return home(b);
  },
  move(b) { stalk(b, 1.2, Math.abs(angleDiff(b.a.facing, angleTo(b.a.x, b.a.z, b.t.x, b.t.z))) > 1 ? 0.3 : b.phase > 1 ? 1.12 : 1); b.a.intent.face = b.dir; },
});
