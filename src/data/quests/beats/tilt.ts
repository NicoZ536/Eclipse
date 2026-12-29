/**
 * Schlagseite (Nebelmeer): Man kämpft auf einem halben Schiff, und das Deck kippt immer wieder. Dann rutschen alle zur tiefen Seite, und Fässer rollen in Bahnen darüber: erst drei, dann
 * die beiden dazwischen. Wer dagegen anläuft und die Lücke sucht, bleibt heil; die Ertrunkenen achten nicht darauf. Bei Flut kippt es stärker. So kämpft auch Runa in ihrer zweiten Phase.
 */
import { rolls } from '../../../sim/combat/guard';
import { exact } from '../../../core/exact';
import type { Actor } from '../../../contracts/sim';
import { TAU } from '../../../core/math';
import { addBeat, endBeat, targetOf, type Beat } from '../../../sim/world/quests/beats';
import type { World } from '../../../sim/World';
import { fx } from '../../events/kit';
import { battle, crush, foesHere, here, running, say, troops } from './kit';

/** Takt, so lange liegt es schief, s */ const EVERY = 12.5, LEAN = 5; /** Zug zur tiefen Seite in m/s², bei Ebbe und bei Flut */ const PULL = [2.2, 3.6] as const; /** Bahnen; Vorwarnung der ersten und der zweiten Reihe Fässer, s */ const LANES = 5, ARM = [1.9, 3.7] as const;
/** Schaden der Fässer als Anteil am Leben: Helden, Gegner */ const HURT = 0.12, FOES = 0.34; /** Kürzer als so lange dauert es nie, s */ const LEAST = 26;

addBeat('tilt', {
  call: 'Das Deck kippt! Lauft bergauf dagegen an und weicht den Fässern aus.',
  start(w, b) { b.mem.next = 3; b.mem.n = 0; battle(w, b, troops(w, b, 0.75, 0.7, 0.5)); },
  update(w, b, dt) {
    if (b.quarry) return; const m = b.mem; if (b.t >= m.next && (running(w, b) || b.t < LEAST - LEAN)) { m.next = b.t + EVERY; heel(w, b); }
    if (m.until > b.t) { const pull = PULL[w.state.run.sea?.flood ? 1 : 0] * dt, sn = exact.sin(m.dir) * pull, cs = exact.cos(m.dir) * pull; for (const a of [...here(w, b), ...w.heroes.filter((h) => h.kind === 'companion'), ...foesHere(w, b)]) { if (a.boss || a.midboss) continue; const k = a.team === 'foes' ? 1.6 : 1; a.kx += sn * k; a.kz += cs * k; } }
    if (b.t > LEAST && !running(w, b) && b.t > (m.until ?? 0)) endBeat(w, b);
  },
  open: (w, b) => b.t > 6 && !running(w, b), touch: 'Schnell zugreifen',
  aim: (w, b) => (b.quarry ? null : { text: b.mem.until > b.t ? 'Lauft bergauf und weicht den Fässern aus' : b.opts.line ?? 'Bleibt auf dem kippenden Deck', at: running(w, b) ? b.room : targetOf(w, b) ?? b.room }),
  end(w, b, quiet) { w.state.zones = w.state.zones.filter((z) => z.mem.tilt !== b.n); if (!quiet) say(w, 'Das Deck liegt wieder ruhig.', 'good'); },
});
/** Das Deck neigt sich in eine neue Richtung, nie zweimal hintereinander in dieselbe */
function heel(w: World, b: Beat) {
  const { x, z, r } = b.room, m = b.mem, dir = m.n++ ? m.dir + TAU / 4 + w.rng.range(0, TAU / 2) : w.rng.range(0, TAU), wide = (r * 2) / LANES; m.dir = dir; m.until = b.t + LEAN; fx(w, b.room, 'deck_tilt', 'physical', r); w.emit({ type: 'shake', x, z, power: 0.8 });
  for (let i = 0; i < LANES; i++) {
    const s = (i - (LANES - 1) / 2) * wide, sn = exact.sin(dir), cs = exact.cos(dir), l = r * 2, w2 = wide - 0.6;
    w.spawnZone({ look: 'barrel_run', element: 'physical', team: 'foes', ownerId: 0, x: x + cs * s - sn * r, z: z - sn * s - cs * r, rot: dir, shape: { k: 'rect', l, w: w2 }, arm: ARM[i % 2]!, life: 0.5, tags: ['beat'], mem: { tilt: b.n, onArm: (_w: World, q: { x: number; z: number }) => {
      for (const a of w.query(x, z, r + 2, (v) => w.isAlive(v))) { const dx = a.x - q.x, dz = a.z - q.z, on = dx * sn + dz * cs, off = dx * cs - dz * sn; if (on < 0 || on > l || Math.abs(off) > w2 / 2) continue; hit(w, a, dir); }
    } } });
  }
}
function hit(w: World, a: Actor, dir: number) {
  if (a.team === 'foes') { crush(w, a, FOES, 'physical'); if (!a.dead) w.push(a, dir, 2.4); } else if (a.kind !== 'summon' && !rolls(w, a)) { w.damage(null, a, { amount: a.stats.maxHp * HURT, flat: true, element: 'physical', heavy: true, x: a.x, z: a.z, knockback: 0.4 }); w.push(a, dir, 1.4); }
}
