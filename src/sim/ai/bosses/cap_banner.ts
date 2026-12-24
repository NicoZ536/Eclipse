/** Gerlind: trägt die Fahne oder verteidigt sie. Steht die Fahne, bleibt sie in deren Kreis; fällt sie, steht Gerlind mit leeren Händen da. */
import type { World } from '../../World';
import type { Actor } from '../../../contracts/sim';
import { ground } from '../../../data/bosses/ash_tyrant';
import { dist } from '../../../core/math';
import { walkTo } from '../nav';
import { endZone, falter, home, takeBack } from './captain';
import { defineBoss, stalk, type Boss } from './core';

/** So lange ist sie fassungslos, wenn die Fahne fällt */ export const SHOCK = 5;
const stands = (b: Boss) => !!b.m.flag;
/** Sie holt die Fahne zurück, ohne dass sie gefallen ist. */
function fetch(w: World, a: Actor) { if (!a.mem.flag) return; endZone(w, a.mem.flagZone); takeBack(w, a.mem.flag, 'banner_back', a); a.mem.flag = 0; w.clearStatus(a, 'fortify'); }
const reset = (w: World, a: Actor) => { ground(w, a); fetch(w, a); };

defineBoss({
  id: 'cap_banner',
  keep: 1.8, rest: [[1.1, 1.8], [0.8, 1.4]], speed: [1, 1.15], arena: [0, 0], eclipse: [0, 0],
  moves: [
    { id: 'gl_pole', w: 4, when: (b) => !stands(b) }, { id: 'gl_wave', w: 4, max: 3, when: (b) => !stands(b) }, { id: 'gl_plant', w: 9, max: 6, phases: [1], when: (b) => !stands(b) }, { id: 'gl_vault', w: 9, max: 12, phases: [2], when: (b) => !stands(b) },
    { id: 'gl_sabre', w: 5, when: stands, then: (b) => (b.phase > 1 && b.w.rng.chance(0.4) ? ['gl_sabre'] : []) }, { id: 'gl_pennant', w: 4, min: 1.5 },
  ],
  tick(b) {
    const { w, a, m } = b; if (a.action?.id !== 'gl_vault') ground(w, a); if (!m.flag) return home(b); const f = w.actor(m.flag);
    if (f && !f.dead) { if (b.now > m.flagEnd && !a.action) fetch(w, a); return home(b); }
    m.flag = 0; endZone(w, m.flagZone); w.clearStatus(a, 'fortify'); w.clearStatus(a, 'empower'); a.cooldowns.gl_plant = a.cooldowns.gl_vault = 6.5;
    w.emit({ type: 'fx', fx: 'banner_fall', x: f?.x ?? a.x, z: f?.z ?? a.z, r: 3, element: 'physical' }); falter(w, a, SHOCK, 0.06);
    return false;
  },
  move(b) {
    const { w, a, t, m, now } = b, z = m.flag ? w.state.zones.find((q) => q.id === m.flagZone) : undefined; if (!z || z.shape.k !== 'circle') return stalk(b, 1.8, b.phase > 1 ? 1.15 : 1);
    // Im Kreis bleiben: höchstens bis kurz vor den Rand, dorthin aber zügig
    const max = z.shape.r - 1.4, d = dist(t.x, t.z, z.x, z.z); void now; if (d <= max + 1) return stalk(b, 1.4, 1.1);
    const x = z.x + ((t.x - z.x) / d) * max, q = z.z + ((t.z - z.z) / d) * max; a.intent.face = b.dir; if (dist(a.x, a.z, x, q) > 0.6) walkTo(w, a, x, q, 1);
  },
  onPhase: (b) => reset(b.w, b.a), onLeave: reset, onEnd: (w, a) => ground(w, a),
});
