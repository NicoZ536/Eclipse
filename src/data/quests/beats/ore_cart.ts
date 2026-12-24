/**
 * Erzlore (Aschelande): Zwei volle Loren stehen auf ihren Gleisen quer durch den Raum. Wer eine anstößt, schickt sie hinüber; sie überrollt jeden Gegner auf dem
 * Gleis und bleibt auf der anderen Seite stehen, von wo man sie zurückschicken kann. Mindestens eine Lore muss rollen: Sie reißt die Sperre auf.
 */
import type { Interactable } from '../../../contracts/sim';
import { TAU, dist, hypot } from '../../../core/math';
import type { World } from '../../../sim/World';
import { fightIn, startFight } from '../../../sim/world/api';
import { addBeat, endBeat, thingsOf, type Beat, type BeatPlan } from '../../../sim/world/quests/beats';
import { beatThing } from '../../../sim/world/quests/beatmap';
import { fx } from '../../events/kit';
import { breather, crew } from '../crew';

/** Tempo in m/s */ const SPEED = 13; /** Pause, bis sie wieder anzustoßen ist, s */ const REST = 5; /** halbe Breite der Lore */ const WIDE = 1.5; const PROMPT = 'Lore anstoßen';
/** Schaden als Anteil am Leben: gewöhnliche Gegner, Elite, benannte Beute */ const HIT = [0.7, 0.35, 0.06] as const;
interface Track { ax: number; az: number; bx: number; bz: number }
interface Roll { id: number; s: number; dir: 1 | -1; hit: number[] }

/** Freie Gerade durch den Raum, weg von Ziel und schon gelegten Gleisen */
function track(p: BeatPlan, used: number[], side: number): Track | null {
  const { c, rng } = p.s, r = p.room, base = rng.range(0, TAU), nx = (a: number) => Math.cos(a) * side, nz = (a: number) => -Math.sin(a) * side;
  for (const far of [0.72, 0.62, 0.52]) for (let i = 0; i < 24; i++) {
    const a = base + (i / 24) * TAU; if (used.some((u) => Math.abs(Math.sin(u - a)) > 0.3)) continue; // die zweite läuft neben der ersten her
    const at = (d: number) => ({ x: r.x + Math.sin(a) * d + nx(a), z: r.z + Math.cos(a) * d + nz(a) }), n = 10; let free = true;
    for (let k = 0; free && k <= n; k++) { const q = at(r.r * far * (1 - (2 * k) / n)); free = c.clear(q.x, q.z, k === 0 || k === n ? 1.3 : 1, { lane: true }) && dist(q.x, q.z, p.s.x, p.s.z) > 2.8; }
    if (!free) continue; used.push(a); const u = at(r.r * far), v = at(-r.r * far); return { ax: u.x, az: u.z, bx: v.x, bz: v.z };
  }
  return null;
}
const memo = (b: Beat): { rolls: Roll[]; rest: Record<number, number>; ran: boolean } => (b.mem.cart ??= { rolls: [], rest: {}, ran: false });
const tracksOf = (i: Interactable): Track => i.data.track as Track;

addBeat('ore_cart', {
  way: 'portcullis',
  place(p) {
    const used: number[] = []; for (let k = 0; k < (p.opts.count ?? 2); k++) {
      const t = track(p, used, k ? -2.6 : 2.6) ?? track(p, [], 0); if (!t) continue; const len = hypot(t.bx - t.ax, t.bz - t.az), rot = Math.atan2(t.bx - t.ax, t.bz - t.az), n = Math.max(1, Math.round(len / 4));
      for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; p.s.c.prop('rail_track', t.ax + (t.bx - t.ax) * u, t.az + (t.bz - t.az) * u, { rot, scale: len / n / 4, variant: 0, collide: 0 }); }
      beatThing(p, 'cart', { x: t.ax, z: t.az, rot }, { look: p.opts.look ?? 'ore_cart', k, prompt: p.opts.prompt ?? PROMPT, hold: 0.7, radius: 1.5, data: { track: t, goal: true } }); if (used.length <= k) break;
    }
  },
  call: 'Volle Loren! Stoßt sie an, wenn Gegner auf dem Gleis stehen.',
  start(w, b) { if (!b.quarry) startFight(w, b.room.id, { kind: 'ambush', waves: [crew(w, b.room.depth, 0.9), crew(w, b.room.depth, 0.85), crew(w, b.room.depth, 0.8, 1)], onWave: () => breather(w, b.room) }); },
  can: (_w, _b, i) => i.state === 0 && i.data.role === 'cart',
  use(w, b, i, by) {
    const t = tracksOf(i), dir = dist(i.x, i.z, t.ax, t.az) < dist(i.x, i.z, t.bx, t.bz) ? 1 : -1, m = memo(b); i.state = 1; i.prompt = ''; m.ran = true; m.rolls.push({ id: i.id, s: 0, dir, hit: [] });
    w.emit({ type: 'fx', fx: 'hv_push', x: by.x, z: by.z, r: 1.6, element: 'physical' });
  },
  update(w, b, dt) {
    const m = memo(b); for (const roll of [...m.rolls]) step(w, b, roll, dt);
    for (const i of thingsOf(w, b, 'cart')) if (m.rest[i.id] !== undefined && (m.rest[i.id]! -= dt) <= 0) { delete m.rest[i.id]; i.state = 0; i.prompt = b.opts.prompt ?? PROMPT; }
    if (b.quarry || m.rolls.length || !(m.ran || !thingsOf(w, b, 'cart').length) || fightIn(w, b.room.id)) return; endBeat(w, b);
  },
  aim(w, b) { if (b.quarry) return null; const m = memo(b), cart = thingsOf(w, b, 'cart').find((i) => i.state === 0); if (!m.ran && cart) return { text: b.opts.line ?? 'Stoßt eine Lore an', at: cart }; return fightIn(w, b.room.id) ? { text: b.opts.line ?? 'Schickt die Loren in die Gegner', at: cart ?? null } : null; },
  help(w, b) { const cart = memo(b).ran ? undefined : thingsOf(w, b, 'cart').find((i) => i.state === 0); return cart && !fightIn(w, b.room.id) ? { x: cart.x, z: cart.z } : null; },
  end(w, b, quiet) { if (quiet) return; const t = thingsOf(w, b, 'way')[0]; if (t) { fx(w, t, 'wall_crash', 'physical', 4); w.emit({ type: 'shake', x: t.x, z: t.z, power: 0.6 }); } },
});
function step(w: World, b: Beat, roll: Roll, dt: number) {
  const m = memo(b), i = w.state.interactables.find((o) => o.id === roll.id); if (!i) { m.rolls.splice(m.rolls.indexOf(roll), 1); return; }
  const t = tracksOf(i), len = hypot(t.bx - t.ax, t.bz - t.az); roll.s = Math.min(len, roll.s + SPEED * Math.min(1, 0.35 + roll.s / 5) * dt); const u = (roll.dir > 0 ? roll.s : len - roll.s) / len;
  i.x = Math.round((t.ax + (t.bx - t.ax) * u) * 100) / 100; i.z = Math.round((t.az + (t.bz - t.az) * u) * 100) / 100;
  for (const e of w.state.actors) {
    if (e.team !== 'foes' || e.dead || roll.hit.includes(e.id) || dist(e.x, e.z, i.x, i.z) > WIDE + e.radius) continue; roll.hit.push(e.id);
    const share = e.id === b.quarry || e.mem.named ? HIT[2] : e.elite?.length ? HIT[1] : HIT[0]; w.damage(null, e, { amount: e.stats.maxHp * share, flat: true, element: 'physical', heavy: true, knockback: 3 });
    if (!e.dead) w.status(e, 'vulnerable', 4); fx(w, e, 'gate_slam', 'physical', 1.8);
  }
  if (roll.s < len) return; m.rolls.splice(m.rolls.indexOf(roll), 1); m.rest[i.id] = REST; fx(w, i, 'gate_slam', 'physical', 2.2); w.emit({ type: 'shake', x: i.x, z: i.z, power: 0.35 });
}
