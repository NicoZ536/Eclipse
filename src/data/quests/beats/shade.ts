/**
 * Wandernder Schatten (Wüste): Der Strahl bleibt über dem Platz stehen, und kühl ist es nur im Schatten eines alten Segels, das sich im Wind dreht. Man kämpft also dort, wo der Schatten
 * gerade ist, und zieht mit ihm weiter; wer draußen steht, sieht nichts und nimmt mehr Schaden. Dieselbe Regel gilt in Nesrins letzter Kampfphase.
 */
import { exact } from '../../../core/exact';
import type { Actor, Zone } from '../../../contracts/sim';
import { TAU, dist } from '../../../core/math';
import { aimBeam, dazzle, freeBeam } from '../../../sim/world/beam';
import { beatThing } from '../../../sim/world/quests/beatmap';
import { addBeat, endBeat, targetOf, type Beat } from '../../../sim/world/quests/beats';
import type { World } from '../../../sim/World';
import { fx } from '../../events/kit';
import { battle, here, removeZone, running, say, troops } from './kit';

/** Halbmesser eines Schattens, Tempo seiner Runde in rad/s; so viel langsamer als im Strahl steigt die Hitze */ const R = 3.1, TURN = 0.17, MILD = 0.5;
/** Kürzer als so lange steht der Strahl nie, s */ const LEAST = 22;
const veils = (w: World, b: Beat): Zone[] => ((b.mem.veils ?? []) as number[]).flatMap((id) => w.state.zones.find((z) => z.id === id) ?? []);
const covered = (w: World, b: Beat, a: { x: number; z: number }, pad = 0) => veils(w, b).some((z) => dist(z.x, z.z, a.x, a.z) < R - pad);
/** Bahn des Schattens `i`: mal weiter, mal enger um die Raummitte */
const spot = (b: Beat, i: number, n: number) => { const t = b.mem.turn as number, an = t + (i / n) * TAU, k = b.room.r * (0.4 + 0.16 * exact.sin(t * 1.6 + i * 2.1)); return { x: b.room.x + exact.sin(an) * k, z: b.room.z + exact.cos(an) * k }; };
const nearest = (w: World, b: Beat, a: { x: number; z: number }) => veils(w, b).sort((p, q) => dist(p.x, p.z, a.x, a.z) - dist(q.x, q.z, a.x, a.z))[0];
const cool = (w: World) => { for (const h of w.heroes) h.mem.bright = undefined; };

addBeat('shade', {
  near: -2, call: 'Der Strahl bleibt über diesem Platz stehen! Bleibt im Schatten des Segels und geht mit ihm.',
  /** Der Mast steht am Rand: Von ihm kommt der Schatten, in der Mitte wird gekämpft */
  place(p) { const a = exact.atan2(p.s.x - p.room.x, p.s.z - p.room.z); for (const o of [1.5, -1.5, 2.1, -2.1, 2.7, -2.7, 0.9, -0.9, 1.8, -1.8, 2.4, -2.4, 1.2, -1.2, 3.1]) { const x = p.room.x + exact.sin(a + o) * p.room.r * 0.72, z = p.room.z + exact.cos(a + o) * p.room.r * 0.72; if (!p.s.c.clear(x, z, 1.5, { lane: true }) || p.s.c.interactables.some((i) => dist(i.x, i.z, x, z) < 3.4)) continue; beatThing(p, 'sail', { x, z, rot: a + o + Math.PI }, { look: 'sail_tent', body: true }); return; } },
  start(w, b) {
    const { x, z, r } = b.room, lens = (team: 'heroes' | 'foes') => w.spawnZone({ look: 'open_lens', element: 'fire', team, ownerId: 0, x, z, shape: { k: 'circle', r: r + 1.5 }, life: 1e6, progress: 1, tags: ['mark', 'light'] }).id; b.mem.lens = [lens('foes'), lens('heroes')]; // eine Linse heizt den Helden ein, die andere blendet die Gegner
    b.mem.turn = w.rng.range(0, TAU); const n = w.players.length > 2 ? 3 : 2; b.mem.veils = Array.from({ length: n }, (_, i) => w.spawnZone({ look: 'mirror_shade', element: 'arcane', team: 'heroes', ownerId: 0, ...spot(b, i, n), shape: { k: 'circle', r: R }, life: 1e6, tags: ['mark', 'shade'] }).id);
    aimBeam(w, x, z, { hold: 1e5, speed: 1.2 }); fx(w, b.room, 'rune_on', 'fire', 4); battle(w, b, troops(w, b, 0.75, 0.7, 0.65));
  },
  update(w, b, dt) {
    if (b.quarry) return; b.mem.turn += dt * TURN; const l = veils(w, b); if (w.state.tick % 3 === 0) l.forEach((z, i) => Object.assign(z, spot(b, i, l.length)));
    for (const h of w.heroes) h.mem.bright = here(w, b, 3).includes(h) || h.kind !== 'player' ? MILD : undefined;
    if (!b.mem.told && w.players.some((p) => (p.mem.sun ?? 0) > 70)) { b.mem.told = true; say(w, 'Zu heiß! Lauft in den dunklen Kreis. Der Pfeil zeigt hin.', 'bad'); }
    if (b.t > LEAST && !running(w, b)) endBeat(w, b);
  },
  /** Der Begleiter sucht den Schatten wie ein Spieler */
  help: (w, b, a) => { if (covered(w, b, a, 0.8)) return null; const z = nearest(w, b, a); return z ? { x: z.x, z: z.z } : null; },
  aim(w, b) {
    if (b.quarry) return null; const p = w.players.find((o) => w.isAlive(o)), hot = p && !covered(w, b, p) && (p.mem.sun ?? 0) > 30, left = Math.ceil(LEAST - b.t);
    return { text: `${b.opts.line ?? 'Bleibt im wandernden Schatten'}${!running(w, b) && left > 0 ? ` · ${left} s` : ''}`, at: hot ? nearest(w, b, p) ?? b.room : targetOf(w, b) ?? b.room };
  },
  end(w, b, quiet) {
    if (!b.mem.lens) return; for (const id of [...b.mem.lens, ...b.mem.veils]) removeZone(w, id); cool(w); freeBeam(w); if (!quiet) say(w, 'Der Strahl zieht weiter.', 'good');
    for (const a of w.state.actors as Actor[]) if (a.team === 'foes' && w.isAlive(a) && !a.boss && dist(a.x, a.z, b.room.x, b.room.z) < b.room.r) dazzle(w, a);
  },
});
