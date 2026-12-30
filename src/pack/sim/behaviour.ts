import { TEMPERS, type Temper } from '../../sim/ai/temper';
import type { Applier, SimHost } from '../section';
import { shape, type BehaviourData } from '../shape/behaviour';

/** Verhalten je Art. Die Register bleiben unberührt: Gelesen wird die Abweichung dort, wo die KI entscheidet. Was es nicht mehr gibt, fällt weg. */
export default { shape, mount: ({ registry: { Abilities, Brains } }) => ({
  set(data) {
    const kinds: Record<string, Temper> = {};
    for (const [id, t] of Object.entries(data.kinds)) { const c: Temper = structuredClone(t); if (c.brain && !Brains.find(c.brain)) delete c.brain; if (c.extra) c.extra = c.extra.filter((x) => Abilities.find(x.id)); kinds[id] = c; }
    TEMPERS.kinds = Object.keys(kinds).length ? kinds : null;
  },
}) } satisfies Applier<BehaviourData, SimHost>;
