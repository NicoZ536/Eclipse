/**
 * Mühle: Der Boden dreht sich und trägt alle mit, Helden wie Wärter und alles, was `floor` als Schlagwort trägt (Gunnars Stein).
 * Er wird schneller und wechselt die Richtung mit Ankündigung. Ein Hebel bremst ihn sechs Sekunden lang; der Ruck wirft Gunnar aus dem Tritt.
 */
import { exact as Math } from '../../../core/exact';
import type { Actor, Interactable } from '../../../contracts/sim';
import { clamp, dist } from '../../../core/math';
import { spotsOf } from '../../../data/doors/layout';
import { expose } from '../../ai/bosses/core';
import { resolveCircle } from '../../movement';
import type { World } from '../../World';
import { rule, type Scene } from './rules';

/** Halbmesser der drehenden Scheibe. Der Rand mit den Hebeln steht fest, sonst trüge der Boden jeden vom Hebel weg. */ export const DISC = 10.4;
/** Drehung in rad/s: zu Beginn, nach 40 s, in Phase 2 */ const SLOW = 0.1, FAST = 0.2, WILD = 0.28;
/** Sekunden zwischen zwei Richtungswechseln, Ankündigung */ const TURN = 16, WARN = 2.5;
/** So lange steht der Boden, so lange klemmt der Hebel danach */ export const BRAKE = 6; const JAM = 7;
/** Anfahren und Bremsen in rad/s² */ const GAIN = 0.12, STOP = 0.8;
/** Taumeln Gunnars beim Ruck, Schaden als Anteil am Leben */ const JOLT = 3.8, FALL = 0.09;

const note = (w: World): Record<string, any> | null => (w.mem.door?.id === 'mill' ? w.mem.door.m : null);
/** Drehung des Bodens gerade jetzt in rad/s; ohne Mühle 0 */ export const spinOf = (w: World): number => note(w)?.spin ?? 0;
export const braked = (w: World): boolean => (note(w)?.brake ?? 0) > w.state.time;
const levers = (w: World) => w.state.interactables.filter((i) => i.kind === 'lever' && i.data.door === 'mill');

/** Dreht einen Punkt mit dem Boden um die Mitte. */
function turned(s: Scene, x: number, z: number, by: number) { const dx = x - s.room.x, dz = z - s.room.z, c = Math.cos(by), n = Math.sin(by); return { x: s.room.x + dx * c + dz * n, z: s.room.z + dz * c - dx * n }; }
function carry(s: Scene, by: number) {
  const { w, room } = s;
  for (const a of w.state.actors) { if (a.dead || a.y > 0.4 || dist(a.x, a.z, room.x, room.z) > DISC) continue; const p = turned(s, a.x, a.z, by), q = resolveCircle(w.map, w.state.gates, p.x, p.z, a.radius); a.x = q.x; a.z = q.z; }
  for (const z of w.state.zones) if (z.tags.includes('floor')) { const p = turned(s, z.x, z.z, by); z.x = p.x; z.z = p.z; }
}
/** Der Boden bleibt mit einem Ruck stehen: Helden rutschen ein Stück weiter, Gunnar mit seinem Gewicht taumelt. */
function jolt(w: World) {
  const m = note(w)!, d = w.mem.door, room = w.map.rooms.find((r) => r.id === d.roomId)!, dir = Math.sign(m.spin) || 1, hard = clamp(Math.abs(m.spin) / FAST, 0, 1.4); w.emit({ type: 'fx', fx: 'mill_brake', x: room.x, z: room.z, r: DISC, element: 'physical' }); w.emit({ type: 'shake', x: room.x, z: room.z, power: 0.6 });
  for (const a of w.state.actors) { if (a.dead || a.y > 0.4 || dist(a.x, a.z, room.x, room.z) > DISC + (a.boss ? 1.5 : 0)) continue;
    if (a.boss) { if (hard > 0.4 && !w.has(a, 'invulnerable') && a.action?.id !== 'stagger') { w.damage(null, a, { amount: a.stats.maxHp * FALL, flat: true, element: 'physical', heavy: true, secondary: true }); expose(w, a, JOLT); w.status(a, 'vulnerable', JOLT); } } else w.push(a, Math.atan2(a.x - room.x, a.z - room.z) + (dir * Math.PI) / 2, hard); }
}

rule('mill', {
  enter(s) {
    const { w, room, m } = s; for (const p of spotsOf('mill', 'levers', room)) if (!levers(w).some((i) => dist(i.x, i.z, p.x, p.z) < 2)) w.addInteractable({ kind: 'lever', x: p.x, z: p.z, rot: p.x < room.x ? Math.PI / 2 : -Math.PI / 2, radius: 1, state: 0, prompt: '', hold: 0.8, roomId: room.id, data: { door: 'mill' } });
    for (const i of levers(w)) { i.state = 0; i.prompt = 'Mühle bremsen'; }
    m.spin = 0; m.dir = w.rng.chance(0.5) ? 1 : -1; m.turn = TURN; m.floor = w.spawnZone({ look: 'mill_floor', element: 'physical', team: 'heroes', ownerId: 0, x: room.x, z: room.z, shape: { k: 'circle', r: DISC }, life: 1e5, tags: ['mark'], progress: 0 }).id;
  },
  tick(s) {
    const { w, m, dt, t, room } = s, now = w.state.time, wild = (s.warden?.boss?.phase ?? 1) > 1, still = m.brake > now;
    if (!still) m.turn -= dt; // Solange er steht, wartet auch der Wechsel.
    if (m.turn < WARN && !m.told) { m.told = true; w.spawnZone({ look: 'mill_turn', element: 'physical', team: 'heroes', ownerId: 0, x: room.x, z: room.z, rot: -m.dir, shape: { k: 'ring', r: DISC, inner: DISC - 1.4 }, arm: m.turn, life: 0.4, tags: ['mark'] }); }
    if (m.turn <= 0) { m.dir = -m.dir; m.turn = wild ? TURN * 0.7 : TURN; m.told = false; }
    const top = wild ? WILD : SLOW + (FAST - SLOW) * clamp(t / 40, 0, 1), to = still || m.turn < 0.8 ? 0 : m.dir * top; m.spin += clamp(to - m.spin, -(still ? STOP : GAIN) * dt, (still ? STOP : GAIN) * dt);
    if (m.jam && now > m.jam) { m.jam = 0; for (const i of levers(w)) { i.state = 0; i.prompt = 'Mühle bremsen'; } }
    const z = w.state.zones.find((q) => q.id === m.floor); if (z) { z.rot += m.spin * dt; z.progress = Math.round((Math.abs(m.spin) / WILD) * 50) / 50; } if (m.spin) carry(s, m.spin * dt);
  },
  calm(s) { const { w } = s; s.m.spin = 0; for (const z of w.state.zones) if (z.id === s.m.floor) z.progress = 0; /* die Scheibe bleibt liegen und steht */ w.state.zones = w.state.zones.filter((z) => !/^(mill_turn|millstone)/.test(z.look)); for (const i of levers(w)) { i.state = 1; i.prompt = ''; } },
  ready: (w: World, i: Interactable) => i.state === 0 && !!note(w),
  pull(w: World, _i: Interactable, _by: Actor) {
    const m = note(w); if (!m) return; m.brake = w.state.time + BRAKE; m.jam = m.brake + JAM; for (const i of levers(w)) { i.state = 1; i.prompt = ''; } // Sie hängen am selben Gestänge.
    for (const p of w.players) w.toast(p.id, 'Die Mühle steht für einen Moment still.', 'good'); jolt(w);
  },
});
