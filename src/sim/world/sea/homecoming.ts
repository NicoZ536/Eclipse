/**
 * Schluss des Nebelmeer-Kapitels: Beim ersten Besuch der Zuflucht nach dem Sieg über Runa stehen die Helden am Alten Steg, und die ersten Boote der Inseln
 * legen an. Reesa und Corvin warten mit am Steg, Swantje und Onno steigen aus: Wer im Gespräch vorkommt, steht auch da. Danach erzählt ein kurzes Gespräch, was geschieht (data/story/sea, HOMECOMING). Alles läuft in der Zuflucht selbst, ohne Film und ohne neue Stimme.
 */
import { SEA_READY } from '../../../data/stages';
import { doneFlag } from '../../../data/chapters/flags';
import { BOSS_FLAG } from '../../../data/story/types';
import { HOMECOMING } from '../../../data/story/sea';
import { dist } from '../../../core/math';
import type { World } from '../../World';
import { storyOf } from '../api';
import { SEA_PERK } from './perks';

/** Versatz zur Mitte des Hofs: Standplatz der Helden auf dem Steg, dann je Boot Weg und Liegeplatz */
const STAND = [0, 26.8] as const, COURSE = [[[-31, 40], [-16, 37.5], [-6.2, 32.2]], [[-40, 41.5], [-22, 40], [-1, 37.6], [6.2, 32]]] as const;
/** Tempo in m/s, so weit vor dem Ende laufen sie aus; Pause vor dem ersten Wort, s; länger wartet niemand */ const SPEED = 4.2, GLIDE = 7, HUSH = 2.4, MOST = 27;
/** Wer aus der Zuflucht mit am Steg wartet, Versatz zur Mitte des Hofs; so weit weg müssen die Helden sein, bis beide wieder an ihre Arbeit gehen, m */ const WAITING = { veyra: [-2.6, 25], corvin: [3, 25.6] } as const, AWAY = 12;
interface Home { t: number; /** Zeit seit dem Anlegen */ in: number; ids: number[]; leg: number[]; done: boolean; /** eigentlicher Platz der Wartenden */ back: { id: number; x: number; z: number; rot: number }[] }
/** Hat jemand das Kapitel zu Ende gespielt und die Heimkehr noch nicht gesehen? Wer Runa in einer freien Expedition besiegt hat, kennt ihr Ende schon. */
const due = (w: World, id: number) => { const s = storyOf(w, id); return s.has(BOSS_FLAG.captain) && s.has(doneFlag(SEA_PERK.light)) && !s.has(HOMECOMING.id); };
/** Solange die Boote unterwegs sind, ist der Hafen noch nicht eröffnet. */
export const arriving = (w: World) => { const m = w.mem.homecoming as Home | undefined; return !!m && !m.done && !m.in; };

export function tendHomecoming(w: World, dt: number, tell: (playerId: number) => void) {
  if (!SEA_READY || !w.players.length) return; const c = w.map.rooms[0]!; let m = w.mem.homecoming as Home | undefined;
  if (!m) {
    if (w.state.time > 2 || !w.players.some((p) => due(w, p.id))) return; m = w.mem.homecoming = { t: 0, in: 0, ids: [], leg: COURSE.map(() => 1), done: false, back: [] } satisfies Home;
    for (const [who, [x, z]] of Object.entries(WAITING)) { const i = w.state.interactables.find((o) => o.kind === 'npc' && o.data.npc === who); if (!i) continue; m.back.push({ id: i.id, x: i.x, z: i.z, rot: i.rot }); const q = w.freeSpot(c.x + x, c.z + z, 0.6); i.x = q.x; i.z = q.z; i.rot = 0; }
    for (const p of w.players) if (due(w, p.id)) { const q = w.freeSpot(c.x + STAND[0], c.z + STAND[1], p.radius); p.x = p.px = q.x; p.z = p.pz = q.z; p.facing = p.pf = 0; w.toast(p.id, 'Vom Meer her kommen Laternen näher.', 'epic'); }
    COURSE.forEach((l, n) => { const [a, b] = l; m!.ids.push(w.addInteractable({ kind: 'convoy', x: c.x + a[0], z: c.z + a[1], rot: Math.atan2(b[0] - a[0], b[1] - a[1]), radius: 1.6, state: 0, prompt: '', hold: 0, roomId: -1, data: { n, crew: true } }).id); });
  }
  if (m.done) { if (m.back.length && w.players.every((p) => m!.back.every((b) => { const i = w.state.interactables.find((o) => o.id === b.id); return !i || dist(i.x, i.z, p.x, p.z) > AWAY; }))) { for (const b of m.back) { const i = w.state.interactables.find((o) => o.id === b.id); if (i) Object.assign(i, { x: b.x, z: b.z, rot: b.rot }); } m.back = []; } return; } m.t += dt; let home = 0;
  m.ids.forEach((id, k) => {
    const i = w.state.interactables.find((o) => o.id === id), l = COURSE[k]!; if (!i) { home++; return; } if (i.state === 2) { home++; return; } const last = m!.leg[k]! === l.length - 1, to = l[m!.leg[k]!]!, x = c.x + to[0], z = c.z + to[1], d = dist(i.x, i.z, x, z);
    if (d < (last ? 0.1 : 1.5)) { if (last) { i.state = 2; w.emit({ type: 'fx', fx: 'boat_lands', x: i.x, z: i.z, r: 3, element: 'physical' }); } else m!.leg[k]!++; return; }
    const v = Math.min(d, SPEED * (last ? Math.max(0.22, Math.min(1, d / GLIDE)) : 1) * dt); i.x += ((x - i.x) / d) * v; i.z += ((z - i.z) / d) * v; const want = Math.atan2(x - i.x, z - i.z), off = Math.atan2(Math.sin(want - i.rot), Math.cos(want - i.rot)); if (d > 1.5) i.rot += Math.max(-1.1 * dt, Math.min(1.1 * dt, off));
  });
  if (home === m.ids.length) m.in += dt; if (m.in < HUSH && m.t < MOST) return; m.done = true; for (const p of w.players) if (due(w, p.id)) tell(p.id);
}
