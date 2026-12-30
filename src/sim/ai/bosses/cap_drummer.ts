/** Tjark: vier Schläge, dann die Welle. Wer dreimal nacheinander genau im Takt trifft, bringt ihn heraus. */
import type { EffectDef } from '../../../contracts/defs';
import type { Actor } from '../../../contracts/sim';
import type { World } from '../../World';
import { BEAT, GAP, drumWave } from '../../../data/bosses/cap_drummer';
import { angleTo, dist } from '../../../core/math';
import { area } from '../kit';
import { navOf } from '../nav';
import { falter, home, passive, zonesOf } from './captain';
import { defineBoss, stalk, type Boss } from './core';

/** So viele Treffer im Takt je Held, Spielraum davor und danach in s */ export const NEED = 3, EARLY = 0.13, LATE = 0.17;
/** So lange ist er aus dem Takt */ export const LOST = 5;
/** Richtung mit Platz für die Lücke: grob zur Mitte, damit niemand in der Wand stehen müsste */
function opening(w: World, a: Actor, arena: Boss['arena']): number {
  const n = navOf(w), base = dist(a.x, a.z, arena.x, arena.z) > 2.5 ? angleTo(a.x, a.z, arena.x, arena.z) + w.rng.range(-0.9, 0.9) : w.rng.range(-Math.PI, Math.PI);
  for (const o of [0, 0.6, -0.6, 1.2, -1.2, 2, -2, Math.PI]) if ([2.4, 4, 5.5].every((r) => n.fits(a.x + Math.sin(base + o) * r, a.z + Math.cos(base + o) * r, 0.5))) return base + o; return base;
}
/** Bringt ihn aus dem Takt: Die angekündigte Welle verstummt. */
export function offBeat(w: World, a: Actor) {
  if (a.dead || w.has(a, 'invulnerable') || a.mem.exposed > w.state.time) return; for (const z of zonesOf(w, a, 'kettle_wave')) { z.mem = {}; z.t = z.arm + z.life; }
  a.mem.streak = {}; a.mem.beat = 0; a.mem.beatAt = w.state.time + LOST + 0.8; a.mem.lastBeat = -9; w.emit({ type: 'fx', fx: 'kettle_broken', x: a.x, z: a.z, r: 2, element: 'physical' }); falter(w, a, LOST, 0.05);
}
/** Direkte Treffer von Spielern, gewertet im nächsten Schritt. Nachbrennen und Folgeschaden haben keine Fähigkeit und zählen nicht. */
export const ear: EffectDef = { id: 'cap_ear', incoming: ({ w, a, source, ability }) => { if (ability && source?.kind === 'player') (a.mem.heard ??= []).push([source.id, w.state.time]); return 1; } };
/** Im Takt zählt ein Treffer je Schlag und Held, daneben kostet er einen. */
function listen(b: Boss) {
  const { w, a, m } = b, s = (m.streak ??= {}) as Record<number, { n: number; beat: number; off: number }>, l = (m.heard ?? []) as [number, number][]; m.heard = []; if (m.exposed > b.now) return;
  for (const [id, at] of l) {
    const early = m.beatAt - at <= EARLY, late = at - (m.lastBeat ?? -9) <= LATE, k = (s[id] ??= { n: 0, beat: -1, off: -1 }), beat = (m.count ?? 0) + (early ? 1 : 0);
    if (!early && !late) { if (k.off !== beat) { k.off = beat; k.n = Math.max(0, k.n - 1); } continue; } if (k.beat === beat) continue; k.beat = beat; k.n++;
    w.emit({ type: 'fx', fx: 'kettle_hit', x: a.x, z: a.z, r: k.n, element: 'physical' }); if (k.n >= NEED) return offBeat(w, a);
  }
}
/** Ein Trommelschlag. Der zweite kündigt die Welle an, die auf dem vierten losläuft; im Versteck folgt jeder zweiten noch eine mit anderer Lücke. */
function strike(b: Boss) {
  const { w, a, m, arena } = b, p = Math.min(2, b.phase) - 1, gap = BEAT[p]!, k = (m.beat = ((m.beat ?? 0) % 4) + 1) as number; m.count = (m.count ?? 0) + 1; m.lastBeat = b.now; m.beatAt = b.now + gap;
  let pip = zonesOf(w, a, 'kettle_count')[0]; pip ??= area(w, a, { x: a.x, z: a.z, shape: { k: 'circle', r: 1.8 }, look: 'kettle_count', element: 'physical', arm: 0, life: 9999, follow: a.id, tags: ['mark'] }); pip.progress = k / 4;
  w.emit({ type: 'fx', fx: 'kettle_beat', x: a.x, z: a.z, r: k, element: 'physical' });
  if (k !== 2) return; const o = opening(w, a, arena); m.stand = b.now + gap * 2 + 0.3; const twice = p > 0 && (m.waves = (m.waves ?? 0) + 1) % 2 === 1; drumWave(w, a, o, gap * 2, GAP[p]!, twice ? o + (w.rng.chance(0.5) ? 1.2 : -1.2) : undefined);
}

defineBoss({
  id: 'cap_drummer',
  keep: 1.6, rest: [[1.5, 2.2], [1.3, 2]], speed: [1, 1.15], arena: [0, 0], eclipse: [0, 0],
  moves: [
    { id: 'tj_mallet', w: 5 }, { id: 'tj_belly', w: 5, min: 1.2, when: (b) => !(b.m.stand > b.now) }, { id: 'tj_roll', w: 4, when: (b) => !(b.m.stand > b.now) }, { id: 'tj_throw', w: 3, min: 3 }, { id: 'tj_march', w: 5, phases: [2], when: (b) => !(b.m.stand > b.now) },
  ],
  tick(b) {
    const { w, a, m, now } = b; passive(a, ear); listen(b); if (m.exposed > now || a.action?.id === 'stagger') { m.beatAt = Math.max(m.beatAt ?? 0, now + 0.8); return; }
    m.beatAt ??= now + 0.6; if (now >= m.beatAt) strike(b); return !(m.stand > now) && home(b);
  },
  // Solange die Welle angesagt ist, bleibt er stehen: Die Lücke gilt von dort, wo er trommelt.
  move(b) { if (b.m.stand > b.now) b.a.intent.face = b.dir; else stalk(b, 1.6, b.phase > 1 ? 1.15 : 1); },
});
