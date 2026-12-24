/**
 * Gefangene befreien: drei bewachte Käfige, danach der Rückweg. Wer frei ist, läuft den Helden nach und wartet am Portal auf den Abschied.
 * Unterwegs greifen zweimal Schattlinge an. Der Auftrag endet dort, wo er begann.
 */
import type { Interactable } from '../../contracts/sim';
import { dist } from '../../core/math';
import type { World } from '../../sim/World';
import { giveXp, startFight } from '../../sim/world/api';
import { addQuest, endRoom, finishQuest, markDone, markRooms, openExit, questOf, seekAim, tell, textOf } from '../../sim/world/quests';
import { putMark } from '../../sim/world/quests/map';
import { breather, crew } from './crew';
import { QUEST_USE } from '../../sim/world/quests/use';
import { inRoom } from '../../sim/world/encounters';
import { GROUND } from '../../sim/world/gen/canvas';
import { everyone, fx, stalk } from '../events/kit';

/** Wer im Gänsemarsch folgt, braucht nur das */ export interface Walkers { trail: { x: number; z: number }[]; lead: number }
interface Freed extends Walkers { /** Weg der Helden, dem die Befreiten folgen */ trail: { x: number; z: number }[]; lead: number; ambush: number; /** Strecke zum Portal beim Aufbruch */ far: number }
const memo = (w: World): Freed => (w.mem.freed ??= { trail: [], lead: 0, ambush: 0, far: 0 });
const followers = (w: World): Interactable[] => w.state.interactables.filter((i) => i.kind === 'npc' && i.data.freed);
const SPEED = 7.4, GAP = 3;

addQuest('free', {
  place(s, m, n) {
    s.paint(2.8, GROUND.dirt, 1); if (m) putMark(s, m, n);
    s.put('torch', 1.9, -0.4); s.put('weapon_rack', -2.4, -1.1, 0.4); s.put('bones', 1.4, 1);
  },
  setup(w) { // Wer im Käfig sitzt, ist von Anfang an zu sehen
    const npc = textOf(w)?.mark?.npc ?? 'woodcutter'; for (const i of [...w.state.interactables]) if (i.kind === 'quest') w.addInteractable({ kind: 'npc', x: i.x, z: i.z, rot: i.rot, radius: 0.5, state: 0, prompt: '', hold: 0, roomId: i.roomId, data: { npc, n: i.data.n, caged: true } });
    const rooms = markRooms(w); for (const r of rooms) w.mem.spawned[r.id] = false;
  },
  update(w, dt) {
    const q = questOf(w), m = memo(w), end = endRoom(w);
    // Wer schon beim letzten Versuch frei kam, ist nicht mehr hier.
    for (const i of w.state.interactables) if (i.kind === 'npc' && i.data.caged && q.marks[i.data.n]?.done) { delete i.data.caged; i.state = 2; }
    markRooms(w).forEach((r, n) => { if (!w.mem.spawned[r.id] && !q.marks[n]!.done && w.players.some((p) => inRoom(r, p, 14))) startFight(w, r.id, { kind: 'guard', waves: [crew(w, r.depth, 0.9, n ? 1 : 0), crew(w, r.depth, 0.6)], onWave: () => breather(w, r) }); });
    follow(w, m, dt); if (q.complete || q.done < q.need) return;
    const p = w.players.find((o) => w.isAlive(o)); if (!p) return; const home = dist(p.x, p.z, end.x, end.z); if (!m.far) m.far = home;
    if (m.ambush < 2 && home < m.far * (m.ambush ? 0.4 : 0.75) && home > 14) { m.ambush++; stalk(w, p, 'shadeling', Math.min(7, 3 + w.players.length * 2), 7); tell(w, 'Schattlinge! Sie wollen die Gefangenen zurück!', 'bad'); }
    if (home < end.r - 2) { for (const i of followers(w)) i.state = 1; everyone(w, (a) => giveXp(w, a.id, 60)); finishQuest(w, end, end.id); }
  },
  note: (w) => memo(w).ambush,
  resume(w, hero, note) { // Wer in diesem Lauf frei kam, läuft weiter mit; wer schon früher frei kam, ist nicht hier.
    const q = questOf(w), m = memo(w), end = endRoom(w); m.ambush = Math.min(2, note);
    for (const i of w.state.interactables) { if (i.kind !== 'npc' || !i.data.caged || !q.marks[i.data.n]?.done || i.data.n < (q.have ?? 0)) continue; delete i.data.caged; i.data.freed = true; i.data.place = followers(w).length - 1; const p = w.freeSpot(hero.x, hero.z, 0.5); i.x = p.x; i.z = p.z; }
    if (q.done >= q.need) openExit(w, end.x, end.z, end.id);
  },
  aim(w) { const q = questOf(w); return q.done < q.need ? seekAim(w, w.mem.here ?? -1) : { text: textOf(w)?.then ?? 'Bringt alle zurück', rooms: [endRoom(w).id] }; },
});
QUEST_USE.free = {
  use(w, i) {
    fx(w, i, 'chain_break', 'physical', 3); markDone(w, i.data.n, { boon: 'Dank des Befreiten' });
    const who = w.state.interactables.find((o) => o.kind === 'npc' && o.data.caged && o.data.n === i.data.n); if (who) { delete who.data.caged; who.data.freed = true; who.data.place = followers(w).length; const p = w.freeSpot(i.x + Math.sin(i.rot) * 1.8, i.z + Math.cos(i.rot) * 1.8, 0.5); who.x = p.x; who.z = p.z; }
    const q = questOf(w), end = endRoom(w); if (q.done >= q.need) openExit(w, end.x, end.z, end.id);
  },
};
/** Im Gänsemarsch auf der Spur der Helden: So laufen sie nie durch Wände. */
export function follow(w: World, m: Walkers, dt: number) {
  const list = followers(w); if (!list.length) return; let lead = w.actor(m.lead); if (!w.isAlive(lead) || lead.mem.absent) { lead = w.players.find((p) => w.isAlive(p) && !p.mem.absent); if (!lead) return; m.lead = lead.id; }
  const last = m.trail[m.trail.length - 1]; if (!last || dist(last.x, last.z, lead.x, lead.z) > 0.5) { m.trail.push({ x: lead.x, z: lead.z }); if (m.trail.length > 60) m.trail.shift(); }
  list.forEach((i, k) => {
    const t = m.trail[Math.max(0, m.trail.length - 1 - (k + 1) * GAP)]!, d = dist(i.x, i.z, t.x, t.z); if (d < 0.35) return;
    if (d > 26) { i.x = t.x; i.z = t.z; return; } // Portalsprung der Helden
    const v = Math.min(d, SPEED * (d > 6 ? 1.6 : 1) * dt); i.rot = Math.atan2(t.x - i.x, t.z - i.z); i.x += Math.sin(i.rot) * v; i.z += Math.cos(i.rot) * v;
  });
}
