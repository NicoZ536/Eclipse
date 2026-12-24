/**
 * Wenzel, der Ausrufer. Er ist der Lauteste im Raum. Schweigen alle Helden, während er ruft, hören die Blinden nur noch ihn und zerren ihn zu Boden.
 */
import { dist } from '../../../core/math';
import type { World } from '../../World';
import { ringWave } from '../kit';
import { activeHeroes } from '../util';
import { DIN, isBlind } from '../../world/noise';
import { callMinions } from '../kit';
import { defineBoss, every, expose, type Boss } from './core';

/** So lange müssen alle still sein */ export const QUIET = 1.6;
const silent = (w: World) => activeHeroes(w).filter((h) => h.kind === 'player').every((h) => (h.mem.din ?? 0) <= DIN.sneak + 0.1);
function proclaim(b: Boss): boolean {
  const { w, a, m } = b; if (a.action?.id !== 'wz_proclaim' || a.action.phase !== 'active') { m.hush = 0; return false; }
  if (!m.told) { m.told = true; for (const p of w.players) w.toast(p.id, 'Wenzel ruft die Blinden herbei. Bleibt still stehen, dann hören sie nur ihn und fallen über ihn her!', 'info'); }
  const crowd = w.state.actors.filter((f) => !f.dead && f.ownerId === a.id && isBlind(w, f));
  if (!crowd.length && every(b, 'fill', 3, 0)) callMinions(w, a, 'cellar_dweller', 2, 2, 4);
  if (every(b, 'yell', 1.5, 0)) ringWave(w, a, { look: 'sound_ring', element: 'spirit', arm: 0.6, dmg: 0.6, radii: [3, 7.5], width: 1.3, delay: 0.5 });
  if (!silent(w)) { m.hush = 0; return true; }
  m.hush = (m.hush ?? 0) + b.dt; for (const f of crowd) f.mem.lure = { x: a.x, z: a.z, until: b.now + 1, hp: f.hp };
  if (m.hush < QUIET) return true; m.hush = 0; w.state.run.tricked = (w.state.run.tricked ?? 0) + 1;
  for (const f of crowd) if (dist(f.x, f.z, a.x, a.z) < 14) { f.x = f.px = a.x + (f.x - a.x) * 0.35; f.z = f.pz = a.z + (f.z - a.z) * 0.35; }
  w.emit({ type: 'fx', fx: 'crowd_grab', x: a.x, z: a.z, r: 3, element: 'spirit' }); expose(w, a, 6, 'Nein, hier bin nur ich! Lasst mich los!'); m.next = b.now + 6.5;
  w.damage(null, a, { amount: a.stats.maxHp * 0.04, flat: true, element: 'physical', secondary: true }); return true;
}
defineBoss({
  id: 'town_crier',
  keep: 1.6, rest: [[1.1, 1.8], [0.8, 1.4]], speed: [1, 1.2], arena: [0, 0], eclipse: [0, 0],
  moves: [
    { id: 'wz_bell', w: 4, then: (b) => (b.phase > 1 && b.w.rng.chance(0.5) ? ['wz_staff'] : []) }, { id: 'wz_staff', w: 3 }, { id: 'wz_shout', w: 3.5, min: 2 }, { id: 'wz_plaster', w: 3 }, { id: 'wz_toll', w: 4, phases: [2] },
    { id: 'wz_gather', w: 6, max: 99 }, { id: 'wz_proclaim', w: 6, max: 99, when: (b) => b.now - b.m.introAt > 12 },
  ],
  tick(b) { return proclaim(b); },
});
