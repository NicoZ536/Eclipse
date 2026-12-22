import { defineBoss, arenaPoint, every, expose, force, toCenter, type Boss } from './core';
import { placeSeals, removeSeals, tickSeals } from './seals';
import { area, bark } from '../kit';
import { activeHeroes, aliveHeroes } from '../util';
import { isGroup } from '../../party';
import { dist } from '../../../core/math';

const CHANNEL = 12.5, RAIN = 1.8;
/** Der Wächter zieht sich in die Mitte zurück; zwei Siegel müssen gleichzeitig gehalten werden. */
function oath(b: Boss) {
  const { w, a } = b; toCenter(b); force(b, 'fg_judgement'); w.status(a, 'invulnerable', CHANNEL); const base = w.rng.range(0, Math.PI), r = Math.min(b.arena.r * 0.55, 8);
  placeSeals(w, a, [arenaPoint(b, base, r), arenaPoint(b, base + Math.PI, r)], activeHeroes(w).length > 1 ? 3 : 2.4, CHANNEL); bark(w, a, 'Haltet beide Siegel! Dann glaube ich euch, dass ihr es seid!');
}
/** Regen auf jeden abseits der Siegel. In der Gruppe trifft er nur Anwesende, und wer schon unter einem Einschlag steht, zieht keinen zweiten an: Sonst träfen vier Beisammenstehende einander vierfach. */
function rain(b: Boss) {
  const { w, a } = b, group = isGroup(w), set: { x: number; z: number }[] = [];
  for (const h of group ? activeHeroes(w) : aliveHeroes(w)) {
    if (w.state.zones.some((z) => z.tags.includes('seal') && dist(z.x, z.z, h.x, h.z) < 3.2) || (group && set.some((q) => dist(q.x, q.z, h.x, h.z) < RAIN))) continue;
    set.push({ x: h.x, z: h.z }); area(w, a, { x: h.x, z: h.z, shape: { k: 'circle', r: RAIN }, look: 'eclipse_burst', element: 'arcane', arm: 1, dmg: 0.7 });
  }
}
defineBoss({
  id: 'fallen_guardian', intro: 'Halt! Durch dieses Tor kommt kein Lebender. Das habe ich geschworen.', lines: ['Mein Schild ist zerbrochen, aber ich stehe noch!', 'Seht her, was mich mein Schwur gekostet hat!'], death: 'Das Tor … steht offen. Endlich.',
  keep: 1.6, rest: [[1.1, 1.8], [0.7, 1.2], [0.6, 1.1]], speed: [1, 1.35, 1.35], arena: [0, 1, 2], eclipse: [0.2, 0.5, 0.9],
  moves: [
    { id: 'fg_cleave', w: 4, then: (b) => (b.phase === 1 ? [] : b.w.rng.chance(0.6) ? ['fg_backswing'] : ['fg_backswing', 'fg_overhead']) },
    { id: 'fg_overhead', w: 2.5 }, { id: 'fg_wave', w: 3 },
    { id: 'fg_shadowrush', w: 5, phases: [2, 3], min: 3, then: ['fg_backswing'] }, { id: 'fg_fade', w: 4, phases: [2, 3], max: 3.5, then: (b) => (b.phase === 3 && b.w.rng.chance(0.5) ? ['fg_crescent', 'fg_wave'] : ['fg_shadowrush', 'fg_backswing']) }, { id: 'fg_pools', w: 2.5, phases: [2, 3] },
    { id: 'fg_rings', w: 3, phases: [3], max: 7 }, { id: 'fg_crescent', w: 3, phases: [3] },
  ],
  onSettle(b) {
    if (b.phase !== 3) return; // Arena schrumpft: Der Rand gehört der Leere.
    area(b.w, b.a, { x: b.arena.x, z: b.arena.z, shape: { k: 'ring', r: b.arena.r + 7, inner: b.arena.r * 0.8 }, look: 'eclipse_void', element: 'arcane', arm: 2.5, life: 9999, every: 0.5, dmg: 0.3, tags: ['arena'] }); b.m.ev_oath = b.now + 1.2;
  },
  tick(b) {
    const { w, a } = b; if (b.phase < 3) return;
    if (a.action?.id === 'fg_judgement') {
      const s = tickSeals(w, a, b.dt); if (s === 'done') { expose(w, a, 5, 'Der Schwur … bricht …'); return true; } if (a.action.phase !== 'windup') removeSeals(w, a);
      else if (every(b, 'rain', 1.7, 2.5)) rain(b);
      return true;
    }
    if (b.m.seals) { removeSeals(w, a); w.clearStatus(a, 'invulnerable'); } if (!a.action && !b.m.queue.length && every(b, 'oath', 34)) { oath(b); return true; } return;
  },
});
