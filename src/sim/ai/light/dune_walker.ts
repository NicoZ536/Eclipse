/** Wüstengänger: Grundgegner mit Stock. Im Licht hält er sich die Augen zu und schlägt danach daneben. */
import { Abilities, reg } from '../../registry';
import { foe } from '../../../data/enemies/abilities';
import { onLit, standsLit } from '../../world/beam';
import { brain, press } from '../enemies';
import { requestSlot, use } from '../tactics';
import { cone, enemy, lane, res } from './kit';

/** So weit schlägt er im Licht daneben, in rad */ export const MISS = 1.6;
reg(Abilities,
  foe('dw_staff', 'Stockhieb', 2.2, 0.6, 1.6, { recover: 0.6, hits: [cone(2.5, 1.5, 1)] }),
  // Zielt auf die Stelle, an der du beim Ausholen standst: ein Schritt zur Seite genügt.
  foe('dw_crook', 'Stock von oben', 2.9, 0.85, 4, { anim: 'attack2', aim: 'point', turn: 5, recover: 0.8, hits: [lane(3.3, 0.8, 1.45, { heavy: true })] }),
  foe('dw_shade', 'Augen zuhalten', 99, 0.5, 6, { anim: 'guard', aim: 'self', telegraph: null, move: 0.25, turn: 0, active: 0.1, recover: 0.9, tags: ['calm'] }),
);
enemy('dune_walker', 'Wüstengänger', 'Er ist auf dem Weg zum Leuchtturm verdurstet und läuft immer noch. Im Licht hält er sich die Augen zu und schlägt daneben.', 'lost', 'swarm', { hp: 274, power: 28, speed: 3, radius: 0.5, scale: 1.05, poise: 40, xp: 15, abilities: ['dw_staff', 'dw_crook', 'dw_shade'], sense: 12, cost: 1.5, resist: res({ fire: 0.3, ice: -0.3 }) });
onLit('dune_walker', (_w, a, s) => { if (s.first) a.mem.glare = true; });
brain('dune_walker', (c) => {
  const { w, a, t } = c, m = a.mem; if (m.glare && standsLit(a) && use(c, 'dw_shade', [0, 0.1], { sight: false })) { m.glare = false; return; }
  if (requestSlot(c)) {
    if (standsLit(a)) { const d = c.dir + (a.id % 2 ? MISS : -MISS); if (use(c, 'dw_crook', [1, 1.9], { aim: { x: a.x + Math.sin(d) * 2, z: a.z + Math.cos(d) * 2 } })) return; } // blind, also neben das Ziel
    else { if (w.rng.chance(0.35) && use(c, 'dw_crook', [1, 1.9], { aim: t })) return; if (use(c, 'dw_staff', [0.9, 1.8])) return; }
  }
  press(c, 2.5 + (a.id % 3) * 0.5);
});
