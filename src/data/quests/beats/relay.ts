/**
 * Licht umlenken (Wüste): Das Ziel steht im Schatten. Zwei Standspiegel tragen das Turmlicht dorthin: Den ersten dreht man zum zweiten, den zweiten zum Ziel, dann holt man mit der
 * Kurbel den Strahl auf den ersten. Nach jedem Dreh zeigt ein Spiegel kurz, wohin er wirft; steht er richtig, leuchtet das nächste Ding auf. Rechnung wie in der Spiegelreihe (events/mirrors).
 */
import { exact } from '../../../core/exact';
import type { Interactable } from '../../../contracts/sim';
import { TAU, dist, wrapAngle } from '../../../core/math';
import { MIRROR_STEP, SHADE_LEN, SHADES, WALL_SHADE, cranksShut, inBeam, strikes } from '../../../sim/world/beam';
import type { BeatPlan, Beat } from '../../../sim/world/quests/beats';
import { addBeat, endBeat, targetOf } from '../../../sim/world/quests/beats';
import type { World } from '../../../sim/World';
import { preview, relay, type Chain } from '../../events/mirrors';
import { fx } from '../../events/kit';
import { battle, running, say, troops } from './kit';

/** So lange muss das Licht ankommen, s */ const SHINE = 1.2;
const NTH = ['Ersten', 'Zweiten'];
type Pt = { x: number; z: number };
const mirrorsOf = (w: World, b: Beat): Interactable[] => w.state.interactables.filter((i) => i.kind === 'stand_mirror' && i.data.relay === b.n).sort((a, c) => a.data.k - c.data.k);
const crankOf = (w: World, b: Beat) => w.state.interactables.find((i) => i.kind === 'crank' && i.roomId === b.room.id);
/** Fällt das Turmlicht frei auf diese Stelle? Weder Wand noch Stein davor */
function sunlit(p: BeatPlan, t: Pt, q: Pt): boolean {
  const { c } = p.s, a = exact.atan2(t.x - q.x, t.z - q.z); for (let k = 0; k <= WALL_SHADE + 1; k += 0.5) if (!c.open(q.x + exact.sin(a) * k, q.z + exact.cos(a) * k)) return false;
  return !c.props.some((o) => { if (!SHADES.has(o.kind) || o.hidden) return false; const l = dist(o.x, o.z, t.x, t.z) || 1, dx = q.x - o.x, dz = q.z - o.z, ux = (o.x - t.x) / l, uz = (o.z - t.z) / l, along = dx * ux + dz * uz; return along > -0.5 && along < SHADE_LEN + 0.5 && Math.abs(dx * uz - dz * ux) < o.collide + 0.9; });
}
/** Kommt der geworfene Strahl von `a` nach `b`, ohne an einer Wand oder einem Stein hängen zu bleiben? */
const free = (p: BeatPlan, a: Pt, b: Pt) => { const n = Math.ceil(dist(a.x, a.z, b.x, b.z) / 0.5); for (let i = 1; i < n; i++) if (!p.s.c.open(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)) return false; return !p.s.c.props.some((o) => SHADES.has(o.kind) && dist(o.x, o.z, (a.x + b.x) / 2, (a.z + b.z) / 2) < o.collide + 0.6); };

addBeat('relay', {
  near: -1, call: 'Das Ziel steht im Schatten. Lenkt das Turmlicht über zwei Spiegel dorthin!',
  place(p) {
    if (p.hunt || !p.tower) return; const { c, rng } = p.s, t = p.tower, goal = { x: p.s.x, z: p.s.z }; let best: { a: Pt; b: Pt } | null = null, top = -Infinity;
    // Der erste im Licht, der zweite an einer anderen Seite; beide gut erreichbar, keiner auf dem Laufweg
    const cand: Pt[] = []; for (const f of [0.3, 0.5, 0.68]) for (let i = 0; i < 20; i++) { const an = (i / 20) * TAU, q = { x: p.room.x + exact.sin(an) * p.room.r * f, z: p.room.z + exact.cos(an) * p.room.r * f }; if (c.clear(q.x, q.z, 1.3, { lane: true }) && dist(q.x, q.z, goal.x, goal.z) > 4.5) cand.push(q); }
    for (const a of cand) { if (!sunlit(p, t, a)) continue; for (const b of cand) { const d = dist(a.x, a.z, b.x, b.z); if (d < 6 || !free(p, a, b) || !free(p, b, goal)) continue; const s = Math.min(d, 11) + Math.min(dist(b.x, b.z, goal.x, goal.z), 11) * 0.6 + rng.range(0, 1.5); if (s > top) { top = s; best = { a, b }; } } }
    if (!best) return; [best.a, best.b].forEach((q, k) => { const to = k ? goal : best!.b, right = exact.atan2(to.x - q.x, to.z - q.z); c.thing('stand_mirror', q.x, q.z, { rot: wrapAngle(right - rng.int(2, 5) * MIRROR_STEP), prompt: `${NTH[k]} Spiegel drehen`, hold: 0.3, radius: 0.8, roomId: p.room.id, data: { relay: p.n, k } }); });
    c.keepPath([best.a, best.b, goal], 0.7); for (const i of c.interactables) if (i.kind === 'crank' && i.roomId === p.room.id) { i.data.x = best.a.x; i.data.z = best.a.z; }
  },
  start(w, b) { battle(w, b, troops(w, b, 0.75, 0.7)); w.mem.crankPause = Math.min((w.mem.crankPause as number | undefined) ?? Infinity, 10); },
  update(w, b, dt) {
    const l = mirrorsOf(w, b), t = targetOf(w, b) ?? (b.room as unknown as Interactable), m = b.mem as Chain & Beat['mem']; if (l.length < 2) { if (!running(w, b)) endBeat(w, b); return; }
    if (m.lit) { if (!running(w, b)) endBeat(w, b); return; }
    m.ray = (m.ray ?? 0) - dt; const show = m.ray <= 0; if (show) m.ray = 0.4; preview(w, t, l, m, dt, show); const n = relay(w, t, l, show);
    if (n > (m.far ?? 0)) say(w, n > 1 ? 'Das Licht kommt an!' : 'Der erste Spiegel wirft das Licht weiter.', 'good'); m.far = n; m.ok = n === l.length ? (m.ok ?? 0) + dt : 0; if (m.ok! < SHINE) return;
    m.lit = true; for (const q of l) { q.state = 2; q.prompt = ''; } fx(w, t, 'mirror_catch', 'fire', 2.4); fx(w, t, 'light_burn', 'fire', 3); w.emit({ type: 'shake', x: t.x, z: t.z, power: 0.4 });
  },
  aim(w, b) {
    const l = mirrorsOf(w, b), t = targetOf(w, b) ?? b.room; if (b.mem.lit || l.length < 2) return { text: 'Besiegt die Übrigen', at: b.room }; const right = (k: number) => { const q = l[k]!, to = l[k + 1] ?? t; return strikes({ x: q.x, z: q.z, dir: q.rot }, to.x, to.z, 0.6, 0.5); }, open = [0, 1].find((k) => !right(k));
    const beam = w.state.run.beam, crank = crankOf(w, b), text = b.opts.line ?? 'Lenkt das Licht zum Ziel'; if (open !== undefined) return { text: `${text}: ${open ? 'zweiter' : 'erster'} Spiegel`, at: l[open] };
    if (b.mem.far === 2) return { text: 'Haltet durch, das Licht kommt an', at: t };
    return beam && !inBeam(beam, l[0]!.x, l[0]!.z) && crank && !cranksShut(w) ? { text: 'Dreht jetzt mit der Kurbel das Turmlicht her', at: crank } : { text: 'Gleich kommt der Strahl. Haltet durch', at: l[0] };
  },
  end(w, b) { for (const q of mirrorsOf(w, b)) { q.state = 2; q.prompt = ''; } },
});
