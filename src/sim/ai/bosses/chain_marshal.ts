/**
 * Kasimir. Phase 1: Er kämpft mit Kette und Lichtgefäß. Hält man ihn mit der Kurbel im Turmlicht, läuft das Gefäß über und platzt.
 * Phase 2: Es ist zersprungen, die Scherben stecken im Sand, und Kasimir spannt Licht zwischen ihnen auf.
 */
import type { Actor } from '../../../contracts/sim';
import type { World } from '../../World';
import { turnTowards } from '../../../core/math';
import { JAR } from '../../../data/bosses/chain_marshal';
import { onLit } from '../../world/beam';
import { area } from '../kit';
import { rayLen } from '../light/kit';
import { counsel, endZone, falter, home, zonesOf } from './captain';
import { arenaPoint, defineBoss, type Boss } from './core';

/** So viele Sekunden Turmlicht füllen das Gefäß, so lange dauert das Leeren von selbst, so lange ist es nach dem Platzen leer */
export const FILL = 2.6, DRAIN = 8, DRY = 16; /** Fenster nach dem Platzen, Anteil am Leben */ export const POPPED = 5, POP_LOSS = 0.06;
/** s nach seinem Auftritt, bis der Rat zur Kurbel kommt */ const TIP = 6;
const full = (a: Actor) => (a.boss?.phase ?? 1) === 1;

onLit('chain_marshal', (w, a, s) => {
  if (!full(a)) return false; /* ohne Gefäß blendet ihn das Licht wie jeden */ const m = a.mem, now = w.state.time; if (!s.lit || !m.introAt || m.exposed > now || m.dry > now || w.has(a, 'invulnerable')) return true;
  m.fill = (m.fill ?? 0) + s.dt / FILL; if (now > (m.fillFx ?? 0)) { m.fillFx = now + 0.5; w.emit({ type: 'fx', fx: 'jar_fill', x: a.x, z: a.z, r: 1.6, element: 'fire' }); }
  if (m.fill >= 1) { m.fill = 0; m.dry = now + DRY; for (const z of zonesOf(w, a, 'jar_beam')) endZone(w, z.id); w.emit({ type: 'fx', fx: 'jar_burst', x: a.x, z: a.z, r: 4, element: 'fire' }); w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.9 }); falter(w, a, POPPED, POP_LOSS); } return true;
});
/** Anzeige des Gefäßes */
function gauge(b: Boss) {
  const { w, a, m } = b; let z = zonesOf(w, a, 'jar_glow')[0]; if (!full(a)) { if (z) endZone(w, z.id); return; } if (!a.mem.lit) m.fill = Math.max(0, (m.fill ?? 0) - b.dt / DRAIN);
  z ??= area(w, a, { x: a.x, z: a.z, shape: { k: 'circle', r: 1.6 }, look: 'jar_glow', element: 'fire', arm: 0, life: 9999, follow: a.id, tags: ['mark'] }); const p = Math.round((m.fill ?? 0) * 20) / 20; if (z.progress !== p) z.progress = p;
}
/** Der kleine Strahl hängt an seinem Arm: Beim Zielen folgt er dem Blick, danach schwenkt er nur noch langsam nach. */
function steer(b: Boss) {
  const { w, a } = b, act = a.action, z = zonesOf(w, a, 'jar_beam')[0]; if (!z) return; if (act?.id !== 'ka_jar' || act.phase === 'recover') { endZone(w, z.id); return; }
  const t = w.actor(act.targetId); if (act.phase === 'active' && t && w.isAlive(t)) a.facing = act.aim = turnTowards(a.facing, Math.atan2(t.x - a.x, t.z - a.z), JAR.turn * b.dt);
  z.x = a.x; z.z = a.z; z.rot = a.facing; const l = rayLen(w, a.x, a.z, a.facing, JAR.l); if ((z.shape as { l: number }).l !== l) z.shape = { k: 'rect', l, w: JAR.w };
}
/** Fünf Scherben im Kreis um die Mitte, aber nie an der Wand */
function shatter(w: World, a: Actor, b: Boss) {
  w.emit({ type: 'fx', fx: 'jar_shatter', x: a.x, z: a.z, r: 6, element: 'fire' }); const off = w.rng.range(0, 6.28);
  for (let i = 0; i < 5; i++) { const p = arenaPoint(b, off + (i * Math.PI * 2) / 5, b.arena.r * 0.68, 0.8); area(w, a, { x: p.x, z: p.z, rot: off + i, shape: { k: 'circle', r: 0.7 }, look: 'jar_shard', element: 'fire', arm: 0, life: 9999, tags: ['mark'] }).progress = 0; }
}
const jar = (b: Boss) => !(b.m.dry > b.now), alone = (b: Boss) => !b.w.state.actors.some((x) => x.ownerId === b.a.id && !x.dead && x.team === b.a.team);

defineBoss({
  id: 'chain_marshal',
  keep: 1.6, rest: [[1.1, 1.8], [0.8, 1.4]], speed: [1, 1.15], arena: [0, 0], eclipse: [0, 0],
  moves: [
    { id: 'ka_chain', w: 4, then: (b) => (b.phase > 1 && b.w.rng.chance(0.35) ? ['ka_thrust'] : []) }, { id: 'ka_thrust', w: 3 }, { id: 'ka_stomp', w: 3, max: 2.4 }, { id: 'ka_grab', w: 5, min: 3 },
    { id: 'ka_jar', w: 6, min: 1, phases: [1], when: jar }, { id: 'ka_drops', w: 3.5, phases: [1], when: jar }, { id: 'ka_links', w: 6, phases: [2], max: 99 },
    { id: 'ka_call', w: 5, max: 99, when: (b) => alone(b) && b.now - b.m.introAt > 14 },
  ],
  onPhase(b) { shatter(b.w, b.a, b); },
  tick(b) {
    const { w, a, m, now } = b; if (!m.tipped && m.introAt && now > m.introAt + TIP) { m.tipped = true; if (full(a) && !m.dry) counsel(w, 'links_12', 'Dreht mit der Kurbel das Turmlicht auf Kasimir! Zu viel Licht hält sein Glas nicht aus.'); } gauge(b); steer(b); if (m.gotHim) { if (!a.action && !m.queue.length && now - m.gotHim < 1.5) m.queue = ['ka_chain']; if (now - m.gotHim > 1.5 || m.queue.length) m.gotHim = 0; } return home(b);
  },
});
