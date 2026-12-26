/**
 * Gefangene befreien: drei bewachte Käfige hintereinander. Wer frei ist, bleibt bei den Helden, wirft mit Steinen nach ihren Gegnern und geht mit nach vorn zum Ausgang.
 * Unterwegs wollen Schattlinge die Gefangenen zurück, und im letzten Raum stellen sich ihnen die Kerkerwachen in den Weg.
 */
import { exact } from '../../core/exact';
import type { Interactable } from '../../contracts/sim';
import { angleTo, dist } from '../../core/math';
import { bolt } from '../../sim/combat/kit';
import { lineClear } from '../../sim/movement';
import type { World } from '../../sim/World';
import { fightIn, giveXp, startFight } from '../../sim/world/api';
import { addQuest, endRoom, finishQuest, markDone, markRooms, questOf, seekAim, tell, textOf } from '../../sim/world/quests';
import { laneOf, leadOf, type Lane } from '../../sim/world/quests/lane';
import { beatAt } from '../../sim/world/quests/beats';
import { putMark } from '../../sim/world/quests/mark';
import { breather, crew } from './crew';
import { QUEST_USE } from '../../sim/world/quests/use';
import { inRoom } from '../../sim/world/encounters';
import { GROUND } from '../../sim/world/gen/canvas';
import { everyone, fx, stalk } from '../events/kit';

/** Wer im Gänsemarsch folgt, braucht nur das: Weg der Helden und wer vorangeht */ export interface Walkers { trail: { x: number; z: number }[]; lead: number }
interface Freed extends Walkers { /** Überfall auf dem letzten Stück gewesen */ ambush: number; /** Zeit seit dem letzten Käfig, s */ free: number; /** Kampf am Ausgang läuft */ last: boolean; /** nächster Wurf je Befreitem */ next: Record<number, number> }
const memo = (w: World): Freed => (w.mem.freed ??= { trail: [], lead: 0, ambush: 0, free: 0, last: false, next: {} });
const followers = (w: World): Interactable[] => w.state.interactables.filter((i) => i.kind === 'npc' && i.data.freed);
const SPEED = 7.4, GAP = 3; /** Atempause nach dem letzten Käfig, falls der Ausgang gleich dort liegt, s */ const BREATH = 3; /** Steinwurf: Reichweite in m, Abstand zwischen zwei Würfen in s, Schaden als Anteil der Kraft des Helden */ const THROW = 9, PAUSE = 2.4, HURT = 0.35;

addQuest('free', {
  place(s, m, n) {
    s.paint(2.8, GROUND.dirt, 1); putMark(s, m ?? { look: 'cage', prompt: 'Käfig aufbrechen', hold: 1.6, open: true }, n);
    s.put('torch', 1.9, -0.4); s.put('weapon_rack', -2.4, -1.1, 0.4); s.put('bones', 1.4, 1);
  },
  setup(w) { // Wer im Käfig sitzt, ist von Anfang an zu sehen
    const t = textOf(w), npc = t?.mark?.npc ?? 'woodcutter', end = endRoom(w), rooms = markRooms(w); for (const i of [...w.state.interactables]) if (i.kind === 'quest') w.addInteractable({ kind: 'npc', x: i.x, z: i.z, rot: i.rot, radius: 0.5, state: 0, prompt: '', hold: 0, roomId: i.roomId, data: { npc: t?.band?.[i.data.n as number] ?? npc, n: i.data.n, caged: true } });
    for (const r of rooms) w.mem.spawned[r.id] = false; if (!rooms.includes(end)) w.mem.spawned[end.id] = true; // dort warten die Kerkerwachen
  },
  update(w, dt) {
    const q = questOf(w), m = memo(w), l = laneOf(w), end = endRoom(w);
    // Wer schon beim letzten Versuch frei kam, ist nicht mehr hier.
    for (const i of w.state.interactables) if (i.kind === 'npc' && i.data.caged && q.marks[i.data.n]?.done) { delete i.data.caged; i.state = 2; }
    markRooms(w).forEach((r, n) => { if (!w.mem.spawned[r.id] && !q.marks[n]!.done && !beatAt(w, n) && w.players.some((p) => inRoom(r, p, 14))) startFight(w, r.id, { kind: 'guard', waves: [crew(w, r.depth, 0.9, n ? 1 : 0), crew(w, r.depth, 0.6)], onWave: () => breather(w, r) }); });
    follow(w, m, dt); if (!q.complete) help(w, m); if (q.complete || q.done < q.need || m.last || !l) return;
    raid(w, m, l); if ((m.free += dt) > BREATH && !fightIn(w, end.id) && w.players.some((p) => w.isAlive(p) && inRoom(end, p, -2))) lastStand(w, m);
  },
  /** Der Kampf am Ausgang: bis zum Ende kommt niemand mehr dazu */ finale: (w) => memo(w).last, tail: true,
  note: (w) => memo(w).ambush,
  resume(w, hero, note) { // Wer in diesem Lauf frei kam, läuft weiter mit; wer schon früher frei kam, ist nicht hier.
    const q = questOf(w), m = memo(w); m.ambush = Math.min(1, note);
    for (const i of w.state.interactables) { if (i.kind !== 'npc' || !i.data.caged || !q.marks[i.data.n]?.done || i.data.n < (q.have ?? 0)) continue; delete i.data.caged; i.data.freed = true; i.data.place = followers(w).length - 1; const p = w.freeSpot(hero.x, hero.z, 0.5); i.x = p.x; i.z = p.z; }
  },
  aim(w) { const q = questOf(w), m = memo(w), end = endRoom(w); return q.done < q.need ? seekAim(w, w.mem.here ?? -1) : m.last ? { text: 'Schlagt die Kerkerwachen', at: end } : { text: textOf(w)?.then ?? 'Geht mit ihnen zum Ausgang', rooms: [end.id] }; },
});
QUEST_USE.free = {
  use(w, i) {
    fx(w, i, 'chain_break', 'physical', 3); markDone(w, i.data.n, { boon: 'Dank des Befreiten' });
    const who = w.state.interactables.find((o) => o.kind === 'npc' && o.data.caged && o.data.n === i.data.n); if (who) { delete who.data.caged; who.data.freed = true; who.data.place = followers(w).length; const p = w.freeSpot(i.x + exact.sin(i.rot) * 1.8, i.z + exact.cos(i.rot) * 1.8, 0.5); who.x = p.x; who.z = p.z; }
  },
};
/** Auf halbem Weg zum Ausgang, sofern er weit genug weg ist */
function raid(w: World, m: Freed, l: Lane) {
  if (m.ambush) return; const from = l.stops[markRooms(w).length]!, way = l.length - from; if (way < 24) return; const s = leadOf(w, l, from, 20, way) - from; if (s < way * 0.4 || s > way * 0.8) return;
  const p = w.players.find((o) => w.isAlive(o) && !o.mem.absent); if (!p) return; m.ambush = 1; stalk(w, p, 'shadeling', Math.min(7, 3 + w.players.length * 2), 7); tell(w, 'Schattlinge! Sie wollen die Gefangenen zurück!', 'bad');
}
/** Am Ausgang: zwei Wellen, danach öffnet sich das Portal */
function lastStand(w: World, m: Freed) {
  const end = endRoom(w); m.last = true; tell(w, 'Die Kerkerwachen! Lasst sie nicht an die Gefangenen heran!', 'bad'); w.emit({ type: 'shake', x: end.x, z: end.z, power: 0.5 });
  startFight(w, end.id, { kind: 'ambush', waves: [crew(w, 0.6, 0.75), crew(w, 0.7, 0.8, 1)], onWave: () => breather(w, end), onDone: () => { for (const i of followers(w)) i.state = 1; everyone(w, (a) => giveXp(w, a.id, 60)); finishQuest(w, end, end.id); } });
}
/** Befreite helfen mit Steinwürfen: Jeder wirft reihum auf den nächsten wachen Gegner. */
function help(w: World, m: Freed) {
  const lead = w.actor(m.lead); if (!lead || !w.isAlive(lead)) return; const now = w.state.time;
  followers(w).forEach((i, k) => {
    if (now < (m.next[i.id] ?? 0)) return; m.next[i.id] = now + PAUSE + k * 0.3; const t = w.nearest(i.x, i.z, THROW, (a) => a.team === 'foes' && !a.dead && !!a.mem.alert && lineClear(w, i.x, i.z, a.x, a.z, 0.2)); if (!t) return;
    const dir = angleTo(i.x, i.z, t.x, t.z); i.rot = dir; bolt(w, lead, { look: 'boulder', element: 'physical', amount: HURT, dir, speed: 13, range: THROW + 2, radius: 0.3, x: i.x + exact.sin(dir) * 0.5, z: i.z + exact.cos(dir) * 0.5, secondary: true });
  });
}
/** Im Gänsemarsch auf der Spur der Helden: So laufen sie nie durch Wände. */
export function follow(w: World, m: Walkers, dt: number) {
  const list = followers(w); if (!list.length) return; let lead = w.actor(m.lead); if (!w.isAlive(lead) || lead.mem.absent) { lead = w.players.find((p) => w.isAlive(p) && !p.mem.absent); if (!lead) return; m.lead = lead.id; }
  const last = m.trail[m.trail.length - 1]; if (!last || dist(last.x, last.z, lead.x, lead.z) > 0.5) { m.trail.push({ x: lead.x, z: lead.z }); if (m.trail.length > 60) m.trail.shift(); }
  list.forEach((i, k) => {
    const t = m.trail[Math.max(0, m.trail.length - 1 - (k + 1) * GAP)]!, d = dist(i.x, i.z, t.x, t.z); if (d < 0.35) return;
    if (d > 26) { i.x = t.x; i.z = t.z; return; } // Portalsprung der Helden
    const v = Math.min(d, SPEED * (d > 6 ? 1.6 : 1) * dt); i.rot = exact.atan2(t.x - i.x, t.z - i.z); i.x += exact.sin(i.rot) * v; i.z += exact.cos(i.rot) * v;
  });
}
