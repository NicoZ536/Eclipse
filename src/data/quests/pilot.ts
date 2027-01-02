/**
 * Lotsenfahrt (Nebelmeer): von Insel zu Insel, immer weiter nach vorn. Auf jeder wartet eine Mannschaft; wer frei ist, hängt sein Boot ans Seil, und die Boote fahren genau der eigenen
 * Spur nach. Ein harter Stoß reißt das letzte Seil: Dann rudert die Mannschaft selbst hinterher, bis sie aufgeholt hat. Niemand muss umkehren. Sind alle im Hafen, kommt der letzte Angriff.
 */
import { exact } from '../../core/exact';
import type { Interactable } from '../../contracts/sim';
import { TAU, dist } from '../../core/math';
import type { World } from '../../sim/World';
import { giveXp, startFight } from '../../sim/world/api';
import { inRoom } from '../../sim/world/encounters';
import { addQuest, endRoom, finishQuest, markDone, markRooms, markThing, questOf, seekAim, tell, textOf } from '../../sim/world/quests';
import { beatAt } from '../../sim/world/quests/beats';
import { QUEST_USE } from '../../sim/world/quests/use';
import { boatOf, float } from '../../sim/world/sea/boat';
import { everyone, fx } from '../events/kit';
import { breather, crew } from './crew';
import { follow, type Walkers } from './free';

/** Abstand der Boote am Seil und der Punkte der Spur, m */ const GAP = 5, STEP = 0.4; /** Tempo beim Aufschließen und wenn eine Mannschaft allein rudert, m/s */ const HAUL = 9.5, ALONE = 5.2;
/** Ab so vielen verlorenen Planken reißt das Seil, aber nicht so nah an einem Anleger, m */ const HARD = 9, HARBOR = 14; /** So nah am letzten Boot wird wieder festgemacht, m; frühestens nach so vielen Sekunden */ const PICK = 8, FRAY = 3;
/** Hier warten sie an der Laterne: links und rechts davor. Dahinter verdeckte sie der Pfahl, denn die Kamera blickt immer aus +x und +z */ const AROUND = [[-0.55, 1.5], [1.5, -0.35]] as const;
/** Im Hafen wartet der letzte Angriff so lange auf Nachzügler, s */ const WAIT = 14;
interface Pilot { /** Spur des eigenen Boots */ trail: { x: number; z: number }[]; walk: Walkers; /** Planken beim letzten Blick */ hull: number; /** Boote am Seil der Reihe nach */ order: number[]; /** Zeit, ab der ein losgerissenes Boot wieder ans Seil darf */ free: number; /** angelegt im Hafen seit, s */ in: number; last: boolean }
const memo = (w: World): Pilot => (w.mem.pilot ??= { trail: [], walk: { trail: [], lead: 0 }, hull: 100, order: [], free: 0, in: 0, last: false });
export const convoy = (w: World): Interactable[] => w.state.interactables.filter((i) => i.kind === 'convoy');
const boatNo = (w: World, n: number) => convoy(w).find((i) => i.data.n === n);
const homePort = (w: World) => w.map.sea!.landings.length - 1;
/** Ruhiges Wasser neben dem Liegeplatz `n`, wo noch kein Boot liegt */
function mooring(w: World, n: number, taken: { x: number; z: number }[]) {
  const l = w.map.sea!.landings[n]!, out = exact.atan2(l.bx - l.x, l.bz - l.z); let best = { x: l.bx, z: l.bz };
  for (const d of [5.2, 6, 7, 8.5, 10]) for (let k = 0; k < 15; k++) { const a = out + ((k % 2 ? 1 : -1) * Math.ceil(k / 2) * TAU) / 15, p = { x: l.bx + exact.sin(a) * d, z: l.bz + exact.cos(a) * d }; if (!float(w.map, false, p.x, p.z, 1.9).hit && taken.every((t) => dist(t.x, t.z, p.x, p.z) > 4.4)) return p; best = p; }
  return best;
}
/** Hinter das letzte Boot */
function tie(w: World, i: Interactable, m: Pilot) { m.order.push(i.data.n); i.data = { ...i.data, on: true, crew: true }; fx(w, i, 'boat_push', 'physical', 2); }
function tear(w: World, m: Pilot) { const n = m.order.pop(), i = n === undefined ? undefined : boatNo(w, n); m.free = w.state.time + FRAY; if (!i) return; i.data = { ...i.data, on: false, adrift: true }; fx(w, i, 'boat_hit', 'physical', 1); tell(w, 'Der Stoß hat das letzte Seil zerrissen! Die Mannschaft rudert euch hinterher. Wartet kurz auf sie.', 'bad'); }
/** Zieht ein Boot auf den Punkt der Spur, `slack` Punkte hinter dem Ende */
function drag(i: Interactable, t: { x: number; z: number }, v: number) { const d = dist(i.x, i.z, t.x, t.z); if (d < 0.05) return; if (d > 0.3) i.rot = exact.atan2(t.x - i.x, t.z - i.z); const s = Math.min(d, v); i.x += ((t.x - i.x) / d) * s; i.z += ((t.z - i.z) / d) * s; }

function sail(w: World, m: Pilot, b: Interactable, dt: number) {
  const end = m.trail.at(-1), jump = end ? dist(end.x, end.z, b.x, b.z) : 0, hull = b.data.hull as number;
  if (!end || jump > 6) m.trail = [{ x: b.x, z: b.z }]; else if (jump > STEP) { m.trail.push({ x: b.x, z: b.z }); if (m.trail.length > 120) m.trail.shift(); }
  if (m.hull - hull >= HARD && m.order.length && !w.map.sea!.landings.some((l) => dist(l.bx, l.bz, b.x, b.z) < HARBOR)) tear(w, m); m.hull = hull;
  tow(w, m, b, dt);
}
/** Die Boote am Seil und dahinter die Nachzügler */
function tow(w: World, m: Pilot, b: Interactable, dt: number) {
  const at = (k: number) => m.trail[Math.max(0, m.trail.length - 1 - Math.round((k * GAP) / STEP))] ?? b;
  m.order.forEach((n, k) => { const i = boatNo(w, n); if (!i) return; i.data.next = k ? boatNo(w, m.order[k - 1]!)!.id : b.id; drag(i, at(k + 1), HAUL * dt); });
  for (const i of convoy(w)) { if (!i.data.adrift || i.state === 2) continue; const t = at(m.order.length + 1); drag(i, t, ALONE * dt); if (w.state.time > m.free && dist(i.x, i.z, t.x, t.z) < PICK) { i.data = { ...i.data, adrift: false }; tie(w, i, m); tell(w, 'Das Boot hat aufgeholt und hängt wieder am Seil.', 'good'); } }
}

addQuest('pilot', {
  setup(w) {
    const q = questOf(w), L = w.map.sea!.landings, Q = w.map.sea!.quest!, npc = textOf(w)?.mark?.npc ?? 'woodcutter', home = q.have ?? 0;
    markRooms(w).forEach((r, n) => {
      const k = Q.rooms.indexOf(r.id), p = mooring(w, k, [{ x: L[k]!.bx, z: L[k]!.bz }]), i = markThing(w, n); w.mem.spawned[r.id] = false;
      w.addInteractable({ kind: 'convoy', x: p.x, z: p.z, rot: L[k]!.rot, radius: 1.6, state: 0, prompt: '', hold: 0, roomId: -1, data: { n, on: false } }); if (i && n >= home) AROUND.forEach(([dx, dz], k) => { const at = w.freeSpot(i.x + dx, i.z + dz, 0.45); w.addInteractable({ kind: 'npc', x: at.x, z: at.z, rot: i.rot, radius: 0.5, state: 0, prompt: '', hold: 0, roomId: i.roomId, data: { npc, n, who: n + k, caged: true } }); });
    });
    w.mem.spawned[endRoom(w).id] = true; // im Hafen wartet erst der letzte Angriff
  },
  update(w, dt) {
    const q = questOf(w), m = memo(w), b = boatOf(w); if (!b || q.complete) return;
    markRooms(w).forEach((r, n) => { if (!w.mem.spawned[r.id] && !q.marks[n]!.done && !beatAt(w, n) && b.state !== 1 && w.players.some((p) => inRoom(r, p, 10))) startFight(w, r.id, { kind: 'guard', waves: [crew(w, r.depth, 0.9, n ? 1 : 0), crew(w, r.depth, 0.7)], onWave: () => breather(w, r) }); });
    follow(w, m.walk, dt); if (m.last) return;
    // Wer frei ist, sitzt schon im eigenen Boot, sobald ihr ablegt
    if (b.state === 1) {
      const walkers = w.state.interactables.filter((i) => i.kind === 'npc' && i.data.freed); if (walkers.length) { w.state.interactables = w.state.interactables.filter((i) => !walkers.includes(i)); m.walk.trail = []; }
      for (const i of convoy(w)) if (q.marks[i.data.n]?.done && !i.data.on && !i.data.adrift && i.state !== 2) { tie(w, i, m); everyone(w, (p) => giveXp(w, p.id, 30)); } sail(w, m, b, dt); m.in = 0; return;
    }
    m.hull = b.data.hull; if (m.order.length || convoy(w).some((i) => i.data.adrift)) tow(w, m, b, dt); if (b.data.at !== homePort(w) || q.done < q.need) return;
    if ((m.in += dt) < WAIT && convoy(w).some((i) => i.data.adrift)) return;
    // Alle sind da: festmachen, und dann wollen die Ertrunkenen sie zurück
    m.last = true; b.prompt = ''; const spots: { x: number; z: number }[] = [{ x: b.x, z: b.z }]; for (const i of convoy(w)) { const p = mooring(w, homePort(w), spots); spots.push(p); i.x = p.x; i.z = p.z; i.rot = b.rot; i.state = 2; i.data = { ...i.data, on: false, adrift: false }; }
    const r = endRoom(w); w.emit({ type: 'shake', x: r.x, z: r.z, power: 0.5 }); tell(w, textOf(w)?.found.at(-1), 'bad');
    startFight(w, r.id, { kind: 'ambush', waves: [crew(w, 0.6, 0.85), crew(w, 0.65, 0.85), crew(w, 0.75, 0.9, 1)], onSpawn: (_w, e) => { e.mem.alert = true; }, onWave: () => breather(w, r), onDone: () => { everyone(w, (p) => giveXp(w, p.id, 90)); finishQuest(w, r, r.id); } });
  },
  /** Der Kampf im Hafen */ finale: (w) => memo(w).last,
  // Umzug: Wer schon frei war, dessen Boot hängt drüben wieder am Seil
  resume(w) {
    const q = questOf(w), m = memo(w), b = boatOf(w); if (!b) return; m.trail = []; const near = [{ x: b.x, z: b.z }];
    for (const i of convoy(w)) { if (!q.marks[i.data.n]?.done || i.data.on) continue; tie(w, i, m); const p = b.state === 0 && (b.data.at as number) >= 0 ? mooring(w, b.data.at as number, near) : { x: b.x, z: b.z }; near.push(p); i.x = p.x; i.z = p.z; i.rot = b.rot; }
    for (const i of [...w.state.interactables]) if (i.kind === 'npc' && i.data.caged && q.marks[i.data.n]?.done) w.state.interactables = w.state.interactables.filter((o) => o !== i);
  },
  aim(w) {
    const q = questOf(w), m = memo(w), t = textOf(w), end = endRoom(w); if (m.last) return { text: 'Verteidigt den Hafen', at: end }; if (convoy(w).some((i) => i.data.adrift) && boatOf(w)?.state === 1) return { text: 'Wartet, bis das losgerissene Boot aufholt', rooms: [end.id] };
    if (q.done >= q.need) return { text: t?.then ?? 'Bringt alle in den Hafen', rooms: [end.id] }; const a = seekAim(w, w.mem.here ?? -1); return a.rooms ? { ...a, rooms: [markRooms(w)[q.marks.findIndex((k) => !k.done)]!.id] } : a;
  },
});
QUEST_USE.pilot = {
  use(w, i) {
    const n = i.data.n as number; fx(w, i, 'cleanse', 'spirit', 3); i.prompt = ''; markDone(w, n, { boon: 'Dank der Mannschaft' });
    w.state.interactables.filter((o) => o.kind === 'npc' && o.data.caged && o.data.n === n).forEach((who, k) => { delete who.data.caged; who.data.freed = true; who.data.place = k; });
  },
};
