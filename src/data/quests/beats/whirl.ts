/**
 * Strudel (Versunkenes Heiligtum): In der Raummitte zieht das Wasser alles an, dann ruht es wieder. Wer in der Mitte landet, nimmt Schaden: Helden wenig, Gegner viel.
 * Es lohnt sich also, am Rand zu stehen und Gegner hineinzustoßen.
 */
import { exact as Math } from '../../../core/exact';
import { angleTo, dist } from '../../../core/math';
import type { World } from '../../../sim/World';
import { startFight } from '../../../sim/world/api';
import { GROUND, sdCircle } from '../../../sim/world/gen/canvas';
import { addBeat, endBeat, type Beat } from '../../../sim/world/quests/beats';
import { fx } from '../../events/kit';
import { breather, crew } from '../crew';

/** Sog und Ruhe, s */ const ON = 5, OFF = 5.5; /** Radius der gefährlichen Mitte */ const EYE = 2; /** Schaden je halber Sekunde als Anteil des höchsten Lebens */ const HERO = 0.025, FOE = 0.09, PREY = 0.012; /** Zug in m je s: Helden kommen gehend dagegen an */ const PULL = 2.3, HAUL = 3.4;
const wide = (b: Beat) => Math.min(9, b.room.r * 0.68);

addBeat('whirl', {
  call: 'Der Strudel zieht alles in die Mitte. Bleibt am Rand und stoßt Gegner hinein!',
  place(p) { const at = p.room; p.s.c.paint(sdCircle(at.x, at.z, 4.6), at, 7, GROUND.shallow, 0.8); },
  start(w, b) {
    b.mem.next = 3; b.mem.tick = 0; if (b.quarry) return; const r = b.room;
    startFight(w, r.id, { kind: 'ambush', waves: [crew(w, r.depth, 0.9), crew(w, r.depth, 0.85, 1)], onWave: () => breather(w, r), onDone: () => endBeat(w, b) });
  },
  update(w, b, dt) {
    const m = b.mem, r = b.room; if ((m.next -= dt) <= 0) { m.next = ON + OFF; m.on = ON; const R = wide(b); w.spawnZone({ look: 'undertow', element: 'ice', team: 'foes', ownerId: 0, x: r.x, z: r.z, shape: { k: 'circle', r: R }, arm: 0, life: ON, tags: ['global', 'whirl'], mem: { whirl: b.n } }); fx(w, r, 'water_burst', 'ice', 4); }
    if (!(m.on > 0)) return; m.on -= dt; const beat = (m.tick -= dt) <= 0; if (beat) m.tick = 0.5; const R = wide(b);
    for (const a of w.query(r.x, r.z, R)) {
      if (a.dead || a.downed || a.stats.moveSpeed <= 0) continue; const foe = a.team === 'foes', d = dist(a.x, a.z, r.x, r.z), prey = a.id === b.quarry || !!a.boss;
      if (d > 0.5) w.push(a, angleTo(a.x, a.z, r.x, r.z), (foe ? (prey ? 0.8 : HAUL) : PULL) * dt * (0.6 + 0.4 * (1 - d / R)));
      if (beat && d < EYE + a.radius) w.damage(null, a, { amount: a.stats.maxHp * (foe ? (prey ? PREY : FOE) : HERO), flat: true, element: 'ice', canCrit: false, secondary: true });
    }
  },
  aim: (_w, b) => (b.quarry ? null : { text: b.opts.line ?? 'Stoßt die Gegner in den Strudel', at: b.room }),
  /** Der Begleiter hält sich am Rand */ help(w, b, a) { if (!(b.mem.on > 0)) return null; const r = b.room, d = dist(a.x, a.z, r.x, r.z); if (d > EYE + 2) return null; const t = angleTo(r.x, r.z, a.x, a.z), q = w.freeSpot(r.x + Math.sin(t) * wide(b), r.z + Math.cos(t) * wide(b), 0.6); return { x: q.x, z: q.z }; },
  end(w, b) { w.state.zones = w.state.zones.filter((z) => z.mem.whirl !== b.n); },
});
