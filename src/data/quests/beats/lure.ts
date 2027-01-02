/**
 * Locken: Zwischen den Gegnern stehen Fallen. Läuft ein Gegner an eine heran, zündet sie nach einer knappen Sekunde und reißt alle im Kreis mit. Zuschlagen geht auch, dauert aber viel länger:
 * Die Gegner hier sind zäh. Jede Falle lädt sich nach einer Weile neu.
 */
import { dist } from '../../../core/math';
import { healOrb } from '../../../sim/world/api';
import { beatThing, spots } from '../../../sim/world/quests/beatmap';
import { addBeat, endBeat, thingsOf } from '../../../sim/world/quests/beats';
import { fx } from '../../events/kit';
import { SPRUNG, battle, running, say, strike, troops } from './kit';

/** Auslöser, Wirkung (m), Zündzeit, Pause (s) */ const NEAR = 2, BLAST = 3.6, FUSE = 0.85, AGAIN = 11;
addBeat('lure', {
  call: 'Lockt die Gegner an die Fallen! Sie treffen viel härter als eure Waffen.',
  place(p) { spots(p, Math.max(3, Math.min(5, p.opts.count ?? 4)), { from: 0.32, to: 0.66, gap: 5, clear: 1.2 }).forEach((at, k) => beatThing(p, 'trap', at, { look: p.opts.look ?? p.looks.trap, k, radius: 1, data: { ring: NEAR } })); },
  start(w, b) { b.mem.hits = 0; battle(w, b, troops(w, b, 0.95, 0.95), { onSpawn: (_w, a) => { a.stats.maxHp = Math.round(a.stats.maxHp * 1.45); a.hp = a.stats.maxHp; } }); },
  update(w, b) {
    for (const i of thingsOf(w, b, 'trap')) {
      const key = `t${i.data.k}`; if (i.state === 1) { if (b.t > b.mem[key]) { i.state = 0; delete i.data.spent; fx(w, i, 'rune_on', 'arcane', 1.2); } continue; }
      if (b.t < 1 || !w.state.actors.some((a) => a.team === 'foes' && w.isAlive(a) && !!a.mem.alert && dist(a.x, a.z, i.x, i.z) < NEAR + a.radius)) continue;
      i.state = 1; i.data.spent = true; b.mem[key] = b.t + AGAIN; const n = w.query(i.x, i.z, BLAST, (a) => a.team === 'foes').length; strike(w, i, { look: SPRUNG[i.data.look as string] ?? 'fire_burst', element: SPRUNG[i.data.look as string] ? 'physical' : b.looks.bang, r: BLAST, arm: FUSE, hurt: 0.1, foes: 0.5 }); fx(w, i, 'rune_off', 'arcane', 1.4); if (n > 2 && b.mem.hits++ < 2) { healOrb(w, i.x, i.z, 0.1); say(w, `${n} Gegner auf einmal in der Falle!`, 'good'); }
    }
    if (!b.quarry && !running(w, b)) endBeat(w, b);
  },
  aim(w, b) { if (b.quarry) return null; const p = w.players.find((o) => w.isAlive(o)) ?? b.room, i = thingsOf(w, b, 'trap').filter((o) => o.state === 0).sort((x, y) => dist(x.x, x.z, p.x, p.z) - dist(y.x, y.z, p.x, p.z))[0]; return { text: b.opts.line ?? 'Lockt die Gegner in die Fallen', at: i ?? b.room }; },
});
