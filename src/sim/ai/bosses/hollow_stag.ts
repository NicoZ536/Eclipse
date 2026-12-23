/**
 * Der Hohle Hirsch. Leitgedanke: Sein Schwung ist sein Verhängnis. Phase 1 lehrt, ihn gegen den Rand laufen zu lassen,
 * Phase 2 jagt er unsichtbar durch den Nebel, Phase 3 verfängt er sich in den Dornen, die er selbst gesät hat.
 */
import { angleDiff, angleTo, dist } from '../../../core/math';
import { quarry, thornRing, THORNS, wither } from '../../../data/bosses/hollow_stag';
import { bark, blink } from '../kit';
import { navOf, walkTo } from '../nav';
import { aliveHeroes } from '../util';
import { isGroup } from '../../party';
import { arenaPoint, defineBoss, every, expose, force, stalk, type Boss } from './core';

const RUNS = 3, HIDE = 0.75, RING = 0.82, SPEED = [0.8, 0.95, 1.05], KEEP = 1.8;
/** So viele Sekunden vor dem Schlag steht die Richtung fest: Ab da rettet ein Schritt zur Seite. */
const LOCK: Record<string, number> = { hs_gore: 0.35, hs_toss: 0.35, hs_charge: 0.5 };
interface Hunt { left: number; n: number; stage: 'vanish' | 'hidden' | 'run'; at: number; until: number; hits: number }
interface Chain { left: number; n: number; at: number; until: number; /** Ziel des nächsten Laufs */ to: number }

function reveal(b: Boss) { b.w.clearStatus(b.a, 'invisible'); b.w.clearStatus(b.a, 'invulnerable'); }
/** Tritt am Rand aus dem Nebel, möglichst weit vom Opfer, mit freier Bahn und nicht mitten in einem anderen Helden. */
function emerge(b: Boss, t: { x: number; z: number }) {
  const n = navOf(b.w), crowd = aliveHeroes(b.w), base = b.w.rng.range(0, Math.PI * 2), spots = Array.from({ length: 8 }, (_, i) => { const p = arenaPoint(b, base + (i / 8) * Math.PI * 2, b.arena.r - 2.4, b.a.radius), d = dist(p.x, p.z, t.x, t.z); return { ...p, s: Math.min(d, 13) + (n.walkable(p.x, p.z, t.x, t.z, b.a.radius) ? 8 : 0) - (crowd.some((h) => dist(p.x, p.z, h.x, h.z) < 4) ? 12 : 0) + b.w.rng.range(0, 5) }; });
  spots.sort((p, q) => q.s - p.s); if (!spots.some((p) => blink(b.w, b.a, p.x, p.z, b.arena, 'mist_step', 'spirit'))) blink(b.w, b.a, b.arena.x, b.arena.z, b.arena, 'mist_step', 'spirit');
  b.a.facing = b.a.pf = angleTo(b.a.x, b.a.z, t.x, t.z);
}
/** Nebeljagd: unsichtbar zum Rand, angekündigte Bahn, quer durch die Arena. Trifft er niemanden, verliert er die Fährte. */
function hunt(b: Boss, h: Hunt): true {
  const { w, a, m, now } = b; if (a.action) return true;
  if (!aliveHeroes(w).length || now > h.until) { endHunt(b, true); return true; }
  if (h.stage === 'run') { h.hits += m.rush?.hits ?? 0; m.rush = undefined; if (--h.left <= 0) { endHunt(b, h.hits > 0); return true; } }
  if (h.stage !== 'hidden') { h.stage = 'hidden'; h.at = now + HIDE; w.status(a, 'invisible', HIDE + 0.5); w.status(a, 'invulnerable', HIDE + 0.5); return true; }
  if (now < h.at) return true;
  const t = quarry(w, a, h.n)!; reveal(b); emerge(b, t); h.n++; h.stage = 'run'; force(b, 'hs_mistrun', t); return true;
}
function endHunt(b: Boss, scent: boolean) {
  const { w, a, m } = b; m.hunt = undefined; reveal(b); m.next = b.now + 0.9;
  if (scent) { w.status(a, 'empower', 7, { src: a }); bark(w, a, 'Jetzt weiß ich, wo ihr seid. Ich höre eure Angst.'); }
  else expose(w, a, 5, 'Keine Fährte … kein Weg … wo bin ich?');
}
/** Sturmkette: drei Läufe hintereinander, jeder sät Dornen. Reife Dornen halten auch ihn. */
function stampede(b: Boss, c: Chain): true {
  const { w, a, m, now } = b; if (a.action) return true;
  if (!aliveHeroes(w).length || c.left <= 0 || now > c.until) { m.chain = undefined; m.next = now + 1; return true; }
  if (c.at < 0) { c.at = now + 0.3; c.to = quarry(w, a, c.n)!.id ?? 0; } const seen = w.actor(c.to), t = w.isAlive(seen) && !w.has(seen, 'invisible') && !(isGroup(w) && seen.mem.absent) ? seen : null;
  if (t) a.intent.face = angleTo(a.x, a.z, t.x, t.z); if (now < c.at) return true;
  c.at = -1; c.left--; c.n++; force(b, 'hs_stampede', t ?? quarry(w, a, c.n)!); return true;
}
const helpers = (b: Boss) => b.w.state.actors.filter((x) => x.ownerId === b.a.id && !x.dead && x.team === b.a.team).length;

defineBoss({
  id: 'hollow_stag', intro: 'So viele haben hier den Heimweg gesucht. Hört ihr sie noch rufen?', lines: ['Der Nebel kennt hier jeden Weg. Ihr kennt keinen einzigen.', 'Wachst, Dornen! Hier geht keiner mehr verloren, und keiner geht mehr weg!'], death: 'Dort … zwischen den Bäumen … ein Licht.',
  keep: KEEP, rest: [[1.3, 2.1], [1, 1.7], [0.8, 1.4]], speed: SPEED, arena: [0, 1, 2], eclipse: [0.1, 0.25, 0.45],
  moves: [
    { id: 'hs_gore', w: 4, then: (b) => (b.phase > 1 && b.w.rng.chance(0.55) ? ['hs_toss'] : []) },
    { id: 'hs_hoof', w: 2.5, max: 2.4 },
    { id: 'hs_kick', w: 9, max: 12, when: (b) => aliveHeroes(b.w).some((h) => { const d = dist(h.x, h.z, b.a.x, b.a.z); return !(isGroup(b.w) && h.mem.absent) && d < 4.4 && Math.abs(angleDiff(b.a.facing, angleTo(b.a.x, b.a.z, h.x, h.z))) > 2.1; }) },
    { id: 'hs_charge', w: 4, min: 3.5 },
    { id: 'hs_bound', w: 3, max: 3.4, then: ['hs_charge'] }, { id: 'hs_bound', w: 1.5, max: 3.4, then: ['hs_roots'] },
    { id: 'hs_roots', w: 2.5, min: 1.5 },
    { id: 'hs_call', w: 6, phases: [2, 3], when: (b) => !helpers(b) },
  ],
  // Der Dornenring gilt auch ihm: Wer sich dahinter stellt, lockt ihn nicht hinaus.
  move(b) {
    const r = (b.m.rim as number | undefined) ?? b.arena.r; if (dist(b.a.x, b.a.z, b.arena.x, b.arena.z) > r - b.a.radius + 0.4) walkTo(b.w, b.a, b.arena.x, b.arena.z, 1); else stalk({ ...b, arena: { ...b.arena, r } }, KEEP, SPEED[b.phase - 1]!);
  },
  onPhase(b) { b.m.hunt = b.m.chain = b.m.crash = undefined; },
  onSettle(b) {
    if (b.phase === 2) b.m.ev_hunt = b.now + 1.5;
    if (b.phase === 3) { b.m.rim = b.arena.r * RING; thornRing(b.w, b.a, b.arena.x, b.arena.z, b.m.rim, b.arena.r + 7); b.m.ev_chain = b.now + 3; }
  },
  tick(b) {
    const { w, a, m } = b, act = a.action;
    if (act?.phase === 'windup' && act.targetId && act.windup - act.t < (LOCK[act.id] ?? 0)) { act.targetId = 0; act.aimX = a.x + Math.sin(a.facing) * 9; act.aimZ = a.z + Math.cos(a.facing) * 9; }
    if (m.crash) {
      const snared = m.crash === THORNS; m.crash = m.hunt = m.chain = undefined; reveal(b); expose(w, a, snared ? 6.5 : 3.6);
      if (snared) { for (const z of w.state.zones) if (z.ownerId === a.id && z.tags.includes(THORNS)) wither(z); w.status(a, 'vulnerable', 6.5); bark(w, a, 'Meine eigenen Dornen … sie halten … mich!'); } else bark(w, a, 'Der Wald … lässt mich nicht durch.', 25);
      return true;
    }
    if (m.hunt) return hunt(b, m.hunt as Hunt); if (m.chain) return stampede(b, m.chain as Chain);
    if (a.action || a.intent.cast || m.queue.length || m.exposed > b.now || !aliveHeroes(w).length) return;
    if (b.phase === 2 && every(b, 'hunt', 32)) { m.hunt = { left: RUNS, n: 0, stage: 'vanish', at: 0, until: b.now + 16, hits: 0 } satisfies Hunt; force(b, 'hs_vanish', a); bark(w, a, 'Lauft nur. Das haben vor euch auch alle getan.'); return true; }
    if (b.phase === 3 && every(b, 'chain', 19)) { m.chain = { left: 3, n: 0, at: -1, until: b.now + 12, to: 0 } satisfies Chain; return true; }
    return;
  },
});
