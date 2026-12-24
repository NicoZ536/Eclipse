/** Hirne der Gegner, die auf der alten Straße je eine Sache zeigen. Gewählt über `mem.brain`. */
import { exact as Math } from '../../../core/exact';
import { Brains } from '../../registry';
import { approach, begin, orbit, ready, requestSlot, use, type Ctx } from '../../ai/tactics';

/** Takt der Schützen in Sekunden: Je einer schießt auf die Eins, der andere auf die Zwei */ const BEAT = 2.8;
const brain = (id: string, think: (c: Ctx) => void) => Brains.add(id, (w, a, dt) => { const c = begin(w, a, dt); if (c) think(c); });
const close = (c: Ctx, to: number, speed = 1) => { if (c.gap > to) approach(c, speed); else c.a.intent.face = c.dir; };

// Der Schildträger hält die Deckung, bis ein schwerer Hieb sie bricht oder ihm die Kraft ausgeht.
brain('prolog_shield', (c) => {
  const { a } = c, m = a.mem; m.guardOff = c.now; if (a.stamina <= 12) m.broken = c.now + 3; a.intent.guard = c.gap < 8 && !(m.broken > c.now);
  if (c.gap < 2.2 && requestSlot(c, false, 2.6, true) && use(c, 'ck_cleave', [2, 3])) return; close(c, 0.6, 0.85);
});
// Der Große kennt nur seinen Sprung; aus der Nähe eine langsame Rückhand.
brain('prolog_brute', (c) => {
  requestSlot(c, false, 3, true); if (c.gap > 0.8 && c.gap < 6 && use(c, 'pl_throw', [0.9, 1.4])) return; if (c.gap <= 1.6 && use(c, ready(c, 'pl_throw') ? 'pl_throw' : 'pl_swat', [0.8, 1.3])) return; close(c, 1);
});
// Schützen bleiben stehen und schießen abwechselnd im gleichen Takt.
brain('prolog_archer', (c) => {
  const m = c.a.mem, beat = Math.floor((c.now + (m.odd ? BEAT / 2 : 0)) / BEAT); c.a.intent.face = c.dir; m.next = Math.min(m.next ?? 0, c.now);
  if (c.gap < 1.4) { use(c, 'ra_kick', [0, 0]); return; } if (m.beat !== beat && use(c, 'pl_shot', [0, 0])) m.beat = beat;
});
// Der Karrenführer wechselt sichtbar zwischen zwei Angriffen: Peitsche von nah, Sturm von weit.
brain('prolog_chief', (c) => {
  const { a } = c, m = a.mem; requestSlot(c, false, 3, true);
  if (m.lastCast === 'pl_ram') { m.lastCast = ''; m.near = c.now + 7; }
  if (c.gap > 3 && use(c, 'pl_ram', [1, 1.5])) { m.shout = true; return; }
  if (ready(c, 'pl_ram') && c.now > (m.near ?? 0) && c.gap <= 3) { m.back = (m.back ?? 0) + c.dt; if (m.back < 2.2) return orbit(c, 5, 1.3); m.back = 0; m.near = c.now + 3; }
  if (c.gap < 2.6 && use(c, 'pl_sweep', [0.9, 1.5])) return; close(c, 1.1);
});
// Zum Schluss: Das Licht kommt, und alle bleiben stehen.
Brains.add('prolog_still', (_w, a) => { a.intent.face = Math.atan2(-1, -1); });
