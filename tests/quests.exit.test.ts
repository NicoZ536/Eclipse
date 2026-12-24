/** Dunkle Stunde: Am letzten Riss steht ein Portal, und der Wegweiser zeigt zum nächsten statt zum ersten am Start. */
import { describe, expect, it } from 'vitest';
import './helpers';
import { dist } from '../src/core/math';
import { usePace } from '../src/data/pace';
import { nearestExit, questAim } from '../src/sim/world/quests';
import { MISSIONS, specOf } from './missions.rules';
import { playRun } from './world.bot';

usePace(true);
describe('Heimweg der Dunklen Stunde', () => {
  it.each(MISSIONS.filter((m) => m.text.kind === 'dark').map((m) => [m.id, m] as const))('%s', { timeout: 90_000 }, (_id, m) => {
    let far = Infinity; const r = playRun({ region: m.site.region, seed: 404, cls: 'guardian', level: m.level + 4, maxMin: 20, quest: specOf(m, 404).quest, watch: (w, p) => {
      const q = w.state.run.quest!; if (q.done < q.need || far < Infinity) return; const at = nearestExit(w)!; far = dist(at.x, at.z, p.x, p.z); expect(questAim(w).at).toBe(at);
    } });
    if (r.phase === 'victory') expect(far, 'Weg vom letzten Riss zum Portal').toBeLessThan(18); else expect(r.stuck).toBe('');
  });
});
