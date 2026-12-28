/** Dunkle Stunde: Am letzten Riss steht ein Portal, und der Wegweiser zeigt zum nächsten statt zum ersten am Start. */
import { describe, expect, it } from 'vitest';
import './helpers';
import { dist } from '../src/core/math';
import { navOf } from '../src/sim/ai/nav';
import { usePace } from '../src/data/pace';
import { nearestExit, questAim } from '../src/sim/world/quests';
import { MISSIONS, specOf } from './missions.rules';
import { playRun } from './world.bot';

usePace(true);
describe('Heimweg der Dunklen Stunde', () => {
  it.each(MISSIONS.filter((m) => m.text.kind === 'dark').map((m) => [m.id, m] as const))('%s', { timeout: 90_000 }, (_id, m) => {
    let far = Infinity, walk = Infinity, rift: { x: number; z: number } | null = null; const shut = new Set<number>(); const r = playRun({ region: m.site.region, seed: 404, cls: 'guardian', level: m.level + 4, maxMin: 20, quest: specOf(m, 404).quest, watch: (w, p) => {
      for (const i of w.state.interactables) if (i.kind === 'quest' && i.state && !shut.has(i.id)) { shut.add(i.id); rift = { x: i.x, z: i.z }; }
      const q = w.state.run.quest!; if (q.done < q.need || far < Infinity) return; far = Math.min(...w.state.interactables.filter((i) => i.kind === 'exit_portal').map((i) => dist(i.x, i.z, rift!.x, rift!.z))); const gate = w.state.interactables.filter((i) => i.kind === 'exit_portal').sort((a, b) => dist(a.x, a.z, rift!.x, rift!.z) - dist(b.x, b.z, rift!.x, rift!.z))[0]!; walk = navOf(w).pathLength(gate.x, gate.z, rift!.x, rift!.z, 0.45); /* Der Held selbst kann weiter weg stehen, wenn er dem letzten Gegner nachgelaufen ist */ const at = nearestExit(w)!; expect(questAim(w).at).toBe(at); expect(dist(at.x, at.z, p.x, p.z)).toBeLessThan(45);
    } });
    // Liegt der Riss in einer Nische, steht das Portal auf dem breiten Platz davor, aber nie um die Ecke
    if (r.phase === 'victory') { expect(far, 'Abstand vom letzten Riss zum Portal').toBeLessThan(8); expect(walk, 'Weg vom letzten Riss zum Portal').toBeLessThan(10); } else expect(r.stuck).toBe('');
  });
});
