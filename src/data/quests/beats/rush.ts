/**
 * Ansturm (Unterstadt): Hinter einer Tür drängeln sich eingesperrte Leute. Läutet eine Glocke, rennen sie geradewegs dorthin und alles um, was dazwischensteht. Man stellt sich also so,
 * dass die Verlorenen zwischen Tür und Glocke geraten. Dieselbe Regel gilt in Osrics zweiter Phase (sim/ai/bosses/councilman).
 */
import { rolls } from '../../../sim/combat/guard';
import { exact } from '../../../core/exact';
import type { Interactable } from '../../../contracts/sim';
import { angleTo, dist, wrapAngle } from '../../../core/math';
import { healOrb } from '../../../sim/world/api';
import { chimes } from '../../../sim/world/noise';
import { beatThing } from '../../../sim/world/quests/beatmap';
import { addBeat, endBeat, thingsOf, type Beat } from '../../../sim/world/quests/beats';
import type { World } from '../../../sim/World';
import { fx } from '../../events/kit';
import { battle, crush, removeZone, running, say, troops } from './kit';

/** Breite der Bahn, Lauf bis zum Aufprall, so weit hinter die Glocke */ const LANE = 3.6, ARM = 1.4, PAST = 3; /** Schaden als Anteil am Leben: Gegner, Helden */ const TRAMPLE = 0.55, BUMP = 0.07; /** Im Raum mit der Tür klingt eine Glocke schneller wieder, s */ const REST = 5;
/** Ohne Glocke im Raum (Karte ohne Platz dafür) hängt der Ablauf selbst eine auf */ const bellsIn = (w: World, b: Beat): Interactable[] => chimes(w).filter((i) => dist(i.x, i.z, b.room.x, b.room.z) < b.room.r + 1);
const doorOf = (w: World, b: Beat) => thingsOf(w, b, 'door')[0];

addBeat('rush', {
  call: 'Hinter der Tür drängeln sich Leute. Läutet eine Glocke, dann rennen sie dorthin und alle um, die im Weg stehen!',
  place(p) { // an der Wand, weg vom Eingang und vom Ziel, mit freiem Blick auf den Raum
    const c = p.s.c, away = angleTo(p.room.x, p.room.z, p.entry.x, p.entry.z), goal = angleTo(p.room.x, p.room.z, p.s.x, p.s.z); let best: { x: number; z: number; rot: number } | null = null, top = -Infinity;
    for (let k = 0; k < 32; k++) { const a = (k / 32) * Math.PI * 2; for (const f of [0.84, 0.76]) { const x = p.room.x + exact.sin(a) * p.room.r * f, z = p.room.z + exact.cos(a) * p.room.r * f; if (!c.clear(x, z, 1.5) || c.interactables.some((i) => dist(i.x, i.z, x, z) < 3.6)) continue; const s = Math.min(1.6, Math.abs(wrapAngle(a - away))) + Math.min(1.2, Math.abs(wrapAngle(a - goal))) + exact.cos(a + Math.PI * 0.75) * 0.8 + f; if (s > top) { top = s; best = { x, z, rot: a + Math.PI }; } } }
    const at = best ?? { x: p.room.x + exact.sin(away + 2) * p.room.r * 0.7, z: p.room.z + exact.cos(away + 2) * p.room.r * 0.7, rot: away + 2 + Math.PI }; beatThing(p, 'door', at, { look: p.opts.look ?? 'cellar_door', body: true, radius: 1.4 });
    if (!c.interactables.some((i) => i.kind === 'chime' && i.roomId === p.room.id)) { const far = at.rot, x = p.room.x + exact.sin(far) * p.room.r * 0.6, z = p.room.z + exact.cos(far) * p.room.r * 0.6; c.thing('chime', x, z, { prompt: 'Glocke läuten', hold: 0.3, radius: 0.9, state: 0, roomId: p.room.id, data: {} }); }
  },
  start(w, b) { b.mem.runs = []; b.mem.hits = 0; battle(w, b, troops(w, b, 0.95, 0.95), { onSpawn: (_w, a) => { a.stats.maxHp = Math.round(a.stats.maxHp * 1.4); a.hp = a.stats.maxHp; } }); },
  update(w, b) {
    const d = doorOf(w, b); if (!d) { endBeat(w, b); return; } const m = b.mem, rung = (m.rung ??= {}) as Record<number, boolean>;
    for (const i of bellsIn(w, b)) {
      if (i.state !== 1) { rung[i.id] = false; if (i.state === 2 && (i.data.t as number) > REST) i.data.t = REST; continue; } if (rung[i.id] || m.runs.length) continue; rung[i.id] = true;
      const rot = angleTo(d.x, d.z, i.x, i.z), l = dist(d.x, d.z, i.x, i.z) + PAST; fx(w, d, 'crank_turn', 'physical', 1.6); if (!m.told) { m.told = true; say(w, 'Sie haben die Glocke gehört. Geht aus der hellen Bahn!', 'info'); }
      m.runs.push({ at: b.t + ARM, rot, l, x: d.x, z: d.z, zone: w.spawnZone({ look: 'crowd_run', element: 'spirit', team: 'heroes', ownerId: 0, x: d.x, z: d.z, rot, shape: { k: 'rect', l, w: LANE }, arm: ARM, life: 0.5, tags: ['beat'] }).id });
    }
    for (const r of [...m.runs]) { if (b.t < r.at) continue; m.runs = m.runs.filter((o: unknown) => o !== r); trample(w, b, r); }
    if (!b.quarry && !running(w, b) && !m.runs.length) endBeat(w, b);
  },
  aim(w, b) {
    if (b.quarry) return null; const p = w.players.find((o) => w.isAlive(o)) ?? b.room, d = doorOf(w, b), free = bellsIn(w, b).filter((i) => i.state === 0).sort((x, y) => dist(x.x, x.z, p.x, p.z) - dist(y.x, y.z, p.x, p.z))[0];
    return { text: b.opts.line ?? 'Läutet eine Glocke, wenn Verlorene vor der Tür stehen', at: free ?? d ?? b.room };
  },
  end(w, b) { for (const r of b.mem.runs ?? []) removeZone(w, r.zone); },
});
function trample(w: World, b: Beat, r: { x: number; z: number; rot: number; l: number }) {
  const sx = exact.sin(r.rot), sz = exact.cos(r.rot); let n = 0; w.emit({ type: 'shake', x: b.room.x, z: b.room.z, power: 0.5 });
  for (const a of w.query(r.x + (sx * r.l) / 2, r.z + (sz * r.l) / 2, r.l / 2 + LANE, (o) => w.isAlive(o) && o.kind !== 'summon')) {
    const dx = a.x - r.x, dz = a.z - r.z, along = dx * sx + dz * sz, side = dx * sz - dz * sx; if (along < 0 || along > r.l || Math.abs(side) > LANE / 2 + a.radius) continue;
    if (a.team === 'foes') { n++; crush(w, a, TRAMPLE, 'spirit'); w.push(a, r.rot + (side > 0 ? 0.9 : -0.9), 5); w.status(a, 'stun', a.elite.length ? 1 : 2.2); a.mem.lure = undefined; }
    else if (!rolls(w, a)) { w.damage(null, a, { amount: a.stats.maxHp * BUMP, flat: true, element: 'physical', x: r.x, z: r.z, knockback: 1.6 }); }
  }
  if (n > 1 && b.mem.hits++ < 2) { healOrb(w, b.room.x, b.room.z, 0.1); say(w, `Sie haben ${n} Verlorene umgerannt!`, 'good'); }
}
