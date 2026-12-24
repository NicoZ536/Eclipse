/** Höhepunkte von Schlittenzug und Boss in der Frostkrone. Eine Zeile je Auftrag steht in docs/MISSIONEN.md. */
import { exact as Math } from '../../../core/exact';
import type { Interactable } from '../../../contracts/sim';
import { angleTo, dist } from '../../../core/math';
import type { World } from '../../../sim/World';
import { endRoom, questOf, tell } from '../../../sim/world/quests';
import { along, laneOf, nearestOn } from '../../../sim/world/quests/lane';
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

/** Satte Schaufler kommen mit: Sie treten aus dem Schnee, stehen im letzten Raum bereit und werfen dort um die Wette. */
const THROW = 0.55, BALL = 1.5;
function shoveler(w: World, at: { x: number; z: number }, n: number) {
  const p = w.freeSpot(at.x, at.z, 0.6), i = w.addInteractable({ kind: 'npc', x: p.x, z: p.z, rot: 0, radius: 0.5, state: 0, prompt: '', hold: 0, roomId: -1, data: { npc: 'woodcutter', n } }); w.emit({ type: 'fx', fx: 'snow_burst', x: p.x, z: p.z, r: 1.6, element: 'ice' }); return i.id;
}
addMoment('frost_soup', {
  mark(w, n, m) { const k = questOf(w).marks[n]!; (m.crew ??= []).push(...[0, 1].map((s) => shoveler(w, { x: k.x + (s ? 2.6 : -2.6), z: k.z + 1.4 }, n * 2 + s))); },
  tick(w, dt, m) {
    const end = endRoom(w), crew = (m.crew ?? []) as number[]; if (!crew.length || !w.players.some((p) => w.isAlive(p) && dist(p.x, p.z, end.x, end.z) < end.r + 6) || questOf(w).done < questOf(w).need) return;
    if (!m.up) { m.up = true; m.next = 1; crew.forEach((id, k) => { const i = w.state.interactables.find((o) => o.id === id); if (!i) return; const a = Math.PI + ((k + 0.5) / crew.length) * Math.PI, p = w.freeSpot(end.x + Math.sin(a) * end.r * 0.72, end.z + Math.cos(a) * end.r * 0.72, 0.6); i.x = p.x; i.z = p.z; i.rot = angleTo(p.x, p.z, end.x, end.z); }); tell(w, 'Die Schaufler sind satt und haben Hände voller Schnee!', 'good'); }
    if ((m.next -= dt) > 0) return; const hero = w.players.find((p) => w.isAlive(p)), foes = w.query(end.x, end.z, end.r + 3, (a) => a.team === 'foes' && !a.dead); if (!hero || !foes.length) { m.next = 0.4; return; } m.next = THROW;
    const a = w.rng.pick(foes), i = w.state.interactables.find((o) => o.id === w.rng.pick(crew)); if (i) i.rot = angleTo(i.x, i.z, a.x, a.z);
    w.emit({ type: 'fx', fx: 'snow_burst', x: a.x, z: a.z, r: BALL, element: 'ice' }); w.damage(hero, a, { amount: 0.12, element: 'ice', secondary: true, canCrit: false, x: a.x, z: a.z }); if (!a.dead) w.status(a, w.has(a, 'chill') && !a.boss ? 'freeze' : 'chill', w.has(a, 'chill') ? 1.2 : 3);
  },
});

/** Fußspuren eines Kindes: ein Stück ist zehn Meter lang und erscheint, sobald jemand am Ende des vorigen ankommt. */
const PIECE = 10, SIGHT = 16;
addMoment('frost_edda', {
  tick(w, _dt, m) {
    const l = laneOf(w); if (!l || m.end || !w.players.length) return; const at = Math.max(...w.players.filter((p) => w.isAlive(p)).map((p) => nearestOn(l, p)), 0), from = (m.from ??= Math.max(4, at)) as number; if (from > at + SIGHT) return;
    const stop = l.length - 8, to = Math.min(stop, from + PIECE), pts: number[] = []; for (let s = from; s <= to + 0.01; s += 2) { const p = along(l, s); pts.push(Math.round(p.x * 10) / 10, Math.round(p.z * 10) / 10); }
    if (pts.length >= 4) w.addInteractable({ kind: 'beat', x: pts[0]!, z: pts[1]!, rot: 0, radius: 0.1, state: 0, prompt: '', hold: 0, roomId: -1, data: { beat: -1, role: 'path', k: 0, look: '', trail: 'steps', pts } });
    if (from < 6 && !m.said) { m.said = true; tell(w, 'Kleine Fußspuren, ganz frisch. Hier ist gerade ein Kind entlanggelaufen.', 'info'); } m.from = to; if (to >= stop) { m.end = true; tell(w, 'Die Spuren enden neben dem leeren Schlitten.', 'info'); }
  },
});
