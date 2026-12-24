/** Höhepunkte von Schlittenzug und Boss in der Frostkrone. Eine Zeile je Auftrag steht in docs/MISSIONEN.md. */
import type { Interactable } from '../../../contracts/sim';
import { dist } from '../../../core/math';
import type { World } from '../../../sim/World';
import { laneOf } from '../../../sim/world/quests/lane';
import { addMoment } from '../../../sim/world/quests/moments';

const sledOf = (w: World): Interactable | undefined => w.state.interactables.find((i) => i.data.sled);

/** Nach der dritten Wehe schweigt der Sturm. Alle sieben Meter geht vor dem Schlitten links und rechts ein Licht an, als hätte jemand hundert Jahre auf ihn gewartet. */
addMoment('frost_sled', {
  mark(_w, n, m) { if (n === 2) m.lit = 0; },
  tick(w, _dt, m) {
    const s = sledOf(w), l = laneOf(w); if (m.lit === undefined || !s || !l) return; let at = 0, bd = Infinity; l.pts.forEach((p, k) => { const d = dist(p.x, p.z, s.x, s.z); if (d < bd) { bd = d; at = l.far[k]!; } });
    const next = Math.max(m.lit as number, at) + (m.lit ? 7 : 4); if (next > at + 12 || next > l.length - 2) return; const k = l.far.findIndex((f) => f >= next), p = l.pts[k]!, q = l.pts[Math.min(k + 1, l.pts.length - 1)]!, a = Math.atan2(q.x - p.x, q.z - p.z); m.lit = next;
    for (const side of [-1, 1]) { const x = p.x + Math.cos(a) * side * 2.1, z = p.z - Math.sin(a) * side * 2.1; w.emit({ type: 'fx', fx: 'bowl_lit', x, z, r: 1.6, element: 'fire' }); w.spawnZone({ look: 'sun_patch', element: 'fire', team: 'heroes', ownerId: 0, x, z, shape: { k: 'circle', r: 1.5 }, life: 60, tags: ['warmth'] }); }
  },
});
