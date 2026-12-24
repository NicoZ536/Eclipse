/** Sandschakal: jagt im Rudel, springt aus dem Dunkeln und läuft vor dem Strahl davon. */
import { Abilities, reg } from '../../registry';
import { foe } from '../../../data/enemies/abilities';
import { isLit } from '../../world/beam';
import { brain, press } from '../enemies';
import { navOf, walkTo } from '../nav';
import { orbit, requestSlot, retreat, use } from '../tactics';
import { cone, darkSpot, enemy, lane, res } from './kit';

reg(Abilities,
  foe('sj_bite', 'Biss', 1.9, 0.45, 1.4, { lunge: 0.7, recover: 0.4, hits: [cone(2.2, 1.3, 0.9, { knockback: 0.2 })] }),
  foe('sj_leap', 'Sprung aus dem Dunkeln', 5.6, 0.6, 5, { anim: 'leap', lunge: 4.2, active: 0.3, recover: 0.7, telegraph: { k: 'rect', l: 5.6, w: 1.4 }, hits: [lane(2, 1.4, 1.25, { at: 0.24, status: [{ id: 'bleed', dur: 3, chance: 0.4 }] })] }),
  foe('sj_howl', 'Heulen', 12, 0.8, 17, { anim: 'roar', aim: 'self', telegraph: null, move: 0, recover: 0.5, tags: ['buff'], onActive: ({ w, a }) => { w.emit({ type: 'fx', fx: 'jackal_howl', x: a.x, z: a.z, r: 9, element: 'physical' }); for (const b of w.query(a.x, a.z, 9, (x) => x.team === a.team && x.defId === 'sand_jackal')) w.status(b, 'haste', 5, { src: a }); } }),
);
enemy('sand_jackal', 'Sandschakal', 'Er jagt im Rudel und springt dich aus dem Dunkeln an. Vor dem Turmlicht läuft er weg.', 'beast', 'skirmisher', { hp: 252, power: 29, speed: 5.6, radius: 0.5, poise: 32, xp: 15, abilities: ['sj_howl', 'sj_leap', 'sj_bite'], sense: 16, cost: 2, resist: res({ fire: 0.2, ice: -0.3 }) });
brain('sand_jackal', (c) => {
  const { w, a, t, now } = c, m = a.mem, dark = darkSpot(w, a); if (dark && walkTo(w, a, dark.x, dark.z, 1.1)) return;
  // Ins Licht folgt er nicht: Er wartet am Rand, bis es weiterzieht.
  if (isLit(w, t.x, t.z)) { if (c.gap < 3.5 && retreat(c)) return; orbit(c, 5, 0.6); if (isLit(w, a.x + a.intent.mx, a.z + a.intent.mz)) a.intent.mx = a.intent.mz = 0; return; }
  const mates = w.query(a.x, a.z, 9, (b) => b.team === a.team && b.defId === 'sand_jackal' && b !== a);
  if (c.gap > 3 && mates.length && use(c, 'sj_howl', [0.4, 0.9], { sight: false })) return;
  if (c.gap > 1.8 && navOf(w).walkable(a.x, a.z, t.x, t.z, a.radius) && requestSlot(c) && use(c, 'sj_leap', [0.7, 1.5])) return;
  if (m.lastCast === 'sj_leap' || m.lastCast === 'sj_bite') { m.lastCast = ''; m.backUntil = now + (mates.length ? 0.8 : 1.4); }
  if (now < (m.backUntil ?? 0) && c.gap < 4 && retreat(c)) return;
  if (requestSlot(c) && use(c, 'sj_bite', [0.6, 1.3])) return; press(c, 3.8);
});
