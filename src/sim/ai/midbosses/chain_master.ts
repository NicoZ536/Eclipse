/** Der Kettenmeister: zählt, misst, sperrt ein. Nach der Wendung schwingt er eine Kette der Sonne selbst. */
import { arenaPoint, defineMidboss, every } from './core';
import { CLOCK_STEP, SALVO, clockHand, link, type Clock } from '../../../data/midbosses/chain_master';
import { seen, visibleHeroes } from '../senses';
import { TAU } from '../../../core/math';

/** Solange Käfig, Zeiger oder Regen laufen, kommt keine zweite große Fläche dazu */
const calm = (b: { w: { state: { zones: { look: string }[] } }; m: Record<string, any> }) => !b.m.cage && !b.m.clock && !b.m.rain && !b.w.state.zones.some((z) => z.look === 'chain_hand');
defineMidboss({
  id: 'chain_master', keep: 2.6, rest: [[0.9, 1.5], [0.7, 1.1]], speed: [1, 1.12], dusk: 0.5,
  moves: [
    { id: 'cm_lash', w: 4, then: (b) => (b.w.rng.chance(b.phase > 1 ? 0.6 : 0.3) ? ['cm_lash'] : []) }, { id: 'cm_whirl', w: 4, then: (b) => (b.phase > 1 && b.w.rng.chance(0.4) ? ['cm_lash'] : []) }, { id: 'cm_shackle', w: 4, then: ['cm_lash'] },
    { id: 'cm_cage', w: 5, when: calm }, { id: 'cm_clock', w: 5, when: calm }, { id: 'cm_rain', w: 6, phases: [2], when: calm },
  ],
  reset(_w, a) { a.mem.cage = a.mem.clock = null; a.mem.rain = 0; },
  tick(b) {
    const { w, a, m } = b, c = m.cage as { id: number; x: number; z: number; left: number } | null;
    if (c && every(b, 'cage', 0.85, 0)) { // Glieder fallen auf den Gefangenen; wer hinauskam, zieht sie nicht mit
      const t = w.actor(c.id), d = t ? Math.hypot(t.x - c.x, t.z - c.z) : 99; if (w.isAlive(t) && seen(w, a, t) && d < 4.1) link(w, a, t.x, t.z, 1.6, 0.9); if (--c.left <= 0) m.cage = null;
    }
    const k = m.clock as Clock | null; if (k && every(b, 'clock', CLOCK_STEP, 0)) { clockHand(w, a, k); if (k.i >= k.n) m.clock = null; }
    if (m.rain) {
      if (b.now > m.rain) { m.rain = 0; return; }
      if (every(b, 'rainHero', SALVO(w), 0)) for (const h of visibleHeroes(w, a)) link(w, a, h.x, h.z, 1.7, 1.05);
      if (every(b, 'rainWild', 0.32, 0)) { const p = arenaPoint(b, w.rng.range(0, TAU), Math.sqrt(w.rng.next()) * (b.arena.r - 1)); link(w, a, p.x, p.z, w.rng.range(1.4, 1.9), w.rng.range(1.05, 1.4)); }
    }
  },
});
