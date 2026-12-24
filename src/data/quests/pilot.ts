/**
 * Lotsenfahrt (nur Nebelmeer): Zwei Mannschaften sitzen auf ihren Inseln fest, ein drittes Boot treibt draußen. Wer frei ist, hängt sein Boot ans Seil, und die
 * Boote fahren genau der eigenen Spur nach. Jeder harte Stoß reißt das letzte Seil. Sind alle im Hafen, kommt dort der letzte Angriff.
 */
import type { Actor, Interactable, MapRoom } from '../../contracts/sim';
import { TAU, dist } from '../../core/math';
import type { World } from '../../sim/World';
import { giveXp, startFight } from '../../sim/world/api';
import { inRoom } from '../../sim/world/encounters';
import { isleOf } from '../../sim/world/gen/sea';
import { siteOf } from '../../sim/world/gen/sites';
import { addQuest, finishQuest, markDone, markRooms, markThing, questOf, tell, textOf } from '../../sim/world/quests';
import type { QuestAim } from '../../sim/world/quests/registry';
import { QUEST_USE } from '../../sim/world/quests/use';
import { boatOf, float } from '../../sim/world/sea/boat';
import { courseLength, courseTo, type Goal } from '../../sim/world/sea/course';
import { everyone, fx } from '../events/kit';
import { breather, crew } from './crew';
import { follow, type Walkers } from './free';

/** So nah am eigenen Boot wird festgemacht */ const PICK = 7.5; /** an der eigenen Insel wartet das Boot mit dem Seil schon bereit */ const BERTH = 13; /** Abstand der Boote am Seil und der Punkte der Spur, m */ const GAP = 5, STEP = 0.4;
/** Losgerissenes treibt so schnell, bis es so weit von jedem Strudel liegt */ const DRIFT = 2.4, CALM = 16;
/** Tempo beim Aufschließen, m/s */ const HAUL = 9.5; /** Ab so vielen verlorenen Planken reißt das Seil, aber nicht so nah an einem Anleger, m */ const HARD = 10, HARBOR = 14; /** Nach dem Reißen lässt sich das Boot so lange nicht festmachen, s */ const FRAY = 2;
interface Pilot { /** Spur des eigenen Boots */ trail: { x: number; z: number }[]; walk: Walkers; /** Planken beim letzten Blick */ hull: number; order: number[]; /** Zeit, ab der ein Boot wieder ans Seil darf */ free: number; torn: boolean; last: boolean; aim: string }
const memo = (w: World): Pilot => (w.mem.pilot ??= { trail: [], walk: { trail: [], lead: 0 }, hull: 100, order: [], free: 0, torn: false, last: false, aim: '' });
const boats = (w: World): Interactable[] => w.state.interactables.filter((i) => i.kind === 'convoy');
const portOf = (w: World) => { const id = siteOf(questOf(w).site)!.port!; return w.map.sea!.landings.findIndex((l) => l.isle === id); };
const roomAt = (w: World, n: number): MapRoom => { const l = w.map.sea!.landings[n]!; return w.map.rooms.reduce((a, r) => (dist(r.x, r.z, l.x, l.z) - r.r < dist(a.x, a.z, l.x, l.z) - a.r ? r : a)); };
/** Ruhiges Wasser neben dem Liegeplatz `n`, wo noch kein Boot liegt */
function mooring(w: World, n: number, taken: { x: number; z: number }[]) {
  const l = w.map.sea!.landings[n]!, out = Math.atan2(l.bx - l.x, l.bz - l.z); let best = { x: l.bx, z: l.bz };
  for (const d of [5.2, 6, 7, 8.5, 10]) for (let k = 0; k < 15; k++) { const a = out + ((k % 2 ? 1 : -1) * Math.ceil(k / 2) * TAU) / 15, p = { x: l.bx + Math.sin(a) * d, z: l.bz + Math.cos(a) * d }; if (!float(w.map, false, p.x, p.z, 1.9).hit && taken.every((t) => dist(t.x, t.z, p.x, p.z) > 4.4)) return p; best = p; }
  return best;
}
/** Offenes Wasser fern von Anlegern, Strudeln und Felsen, das man vom Steg aus erreicht */
function adrift(w: World): { x: number; z: number } {
  const L = w.map.sea!.landings, pools = w.state.zones.filter((z) => z.look === 'whirlpool'), port = portOf(w); let best: { x: number; z: number } | null = null, off = Infinity;
  for (let k = 0; k < 160; k++) {
    const x = w.rng.range(20, w.map.w - 20), z = w.rng.range(20, w.map.h - 20); if (float(w.map, false, x, z, 6).hit || L.some((l) => dist(l.bx, l.bz, x, z) < 24) || pools.some((p) => dist(p.x, p.z, x, z) < 17) || courseLength(w.map, false, { x, z }, port) === Infinity) continue;
    // nicht am Rand der Karte: Der Umweg vom Steg über das Boot zum Hafen soll um die 100 m lang sein
    const way = courseLength(w.map, false, { x, z }, 0) + courseLength(w.map, false, { x, z }, port), d = Math.abs(way - 200); if (d < off) { off = d; best = { x, z }; }
  }
  return best ?? { x: L[0]!.bx, z: L[0]!.bz };
}
/** Ans Seil: hinter das letzte Boot */
function tie(w: World, i: Interactable, m: Pilot) { m.order.push(i.data.n); i.data = { ...i.data, on: true, crew: true }; fx(w, i, 'boat_push', 'physical', 2); }
function tear(w: World, m: Pilot, all: boolean) {
  const lost = m.order.splice(all ? 0 : m.order.length - 1); for (const i of boats(w)) if (lost.includes(i.data.n)) { i.data = { ...i.data, on: false }; fx(w, i, 'boat_hit', 'physical', 1); } m.free = w.state.time + FRAY; m.torn = true;
}
/** Ein losgerissenes Boot bleibt nicht vor einem Strudel oder zwischen Felsen liegen, sonst käme dort das nächste zu Schaden: Es treibt ins ruhige Wasser. */
function settle(w: World, i: Interactable, dt: number) {
  let dx = 0, dz = 0; for (const z of w.state.zones) if (z.look === 'whirlpool') { const d = dist(i.x, i.z, z.x, z.z); if (d < CALM) { dx += (i.x - z.x) / Math.max(1, d); dz += (i.z - z.z) / Math.max(1, d); } }
  const p = float(w.map, false, i.x + dx * DRIFT * dt, i.z + dz * DRIFT * dt, 3.4); if (!dx && !dz && !p.hit) return; const d = dist(p.x, p.z, i.x, i.z); if (d < 1e-3) return; const v = Math.min(d, DRIFT * dt); i.x += ((p.x - i.x) / d) * v; i.z += ((p.z - i.z) / d) * v;
}
const ready = (w: World, i: Interactable) => questOf(w).marks[i.data.n]!.done || i.data.adrift;

/** Alles, was auf dem Wasser geschieht */
function sail(w: World, m: Pilot, b: Interactable, dt: number) {
  const q = questOf(w), end = m.trail.at(-1), jump = end ? dist(end.x, end.z, b.x, b.z) : 0, hull = b.data.hull as number;
  if (jump > 6) { m.trail = [{ x: b.x, z: b.z }]; if (m.order.length) tear(w, m, true); } else if (!end || jump > STEP) { m.trail.push({ x: b.x, z: b.z }); if (m.trail.length > 90) m.trail.shift(); }
  /* An den Anlegern ist es eng, und ein leichter Rempler zerreißt nichts */ if (m.hull - hull >= HARD && m.order.length && !w.map.sea!.landings.some((l) => dist(l.bx, l.bz, b.x, b.z) < HARBOR)) { tear(w, m, false); tell(w, 'Der Stoß hat das letzte Seil zerrissen. Rudert zurück und holt das Boot!', 'bad'); } m.hull = hull;
  for (const i of boats(w)) {
    if (i.state === 2 || i.data.on || !ready(w, i) || w.state.time < m.free || dist(i.x, i.z, b.x, b.z) > (i.data.crew ? PICK : BERTH)) continue; tie(w, i, m);
    if (!q.marks[i.data.n]!.done) { markDone(w, i.data.n); everyone(w, (p) => giveXp(w, p.id, 40)); } else if (m.torn) tell(w, 'Das Boot hängt wieder am Seil.', 'good');
  }
  m.order.forEach((n, k) => {
    const i = boats(w).find((o) => o.data.n === n)!, t = m.trail[Math.max(0, m.trail.length - 1 - Math.round(((k + 1) * GAP) / STEP))]!, d = dist(i.x, i.z, t.x, t.z); i.data.next = k ? boats(w).find((o) => o.data.n === m.order[k - 1])!.id : b.id; if (d < 0.05) return;
    const v = Math.min(d, HAUL * dt); if (d > 0.3) i.rot = Math.atan2(t.x - i.x, t.z - i.z); i.x += ((t.x - i.x) / d) * v; i.z += ((t.z - i.z) / d) * v;
  });
}

addQuest('pilot', {
  setup(w) {
    const q = questOf(w), L = w.map.sea!.landings, isles = siteOf(q.site)!.marks, home = Math.min(q.have ?? 0, isles.length - 1), out = adrift(w), npc = textOf(w)?.mark?.npc ?? 'woodcutter';
    q.need = isles.length + 1; q.marks.push({ ...out, done: false });
    const put = (n: number, p: { x: number; z: number }, rot: number, o = {}) => w.addInteractable({ kind: 'convoy', x: p.x, z: p.z, rot, radius: 1.6, state: 0, prompt: '', hold: 0, roomId: -1, data: { n, on: false, ...o } });
    isles.forEach((id, n) => { const k = L.findIndex((l) => l.isle === id); if (n >= home) put(n, mooring(w, k, [L[k]!].map((l) => ({ x: l.bx, z: l.bz }))), L[k]!.rot); const i = markThing(w, n); if (i && n >= home) w.addInteractable({ kind: 'npc', x: i.x, z: i.z, rot: i.rot, radius: 0.5, state: 0, prompt: '', hold: 0, roomId: i.roomId, data: { npc, n, caged: true } }); });
    put(isles.length, out, w.rng.range(0, TAU), { adrift: true, crew: true });
  },
  update(w, dt) {
    const q = questOf(w), m = memo(w), b = boatOf(w); if (!b || q.complete || m.last) return;
    markRooms(w).forEach((r, n) => { if (!w.mem.spawned[r.id] && !q.marks[n]!.done && b.state !== 1 && w.players.some((p) => inRoom(r, p, 14))) startFight(w, r.id, { kind: 'guard', waves: [crew(w, r.depth, 0.9, n ? 1 : 0), crew(w, r.depth, 0.7)], onWave: () => breather(w, r) }); });
    follow(w, m.walk, dt); if (m.torn) for (const i of boats(w)) if (i.state !== 2 && !i.data.on && i.data.crew && q.marks[i.data.n]!.done) settle(w, i, dt);
    if (b.state === 1) { const walkers = w.state.interactables.filter((i) => i.kind === 'npc' && i.data.freed); if (walkers.length) { w.state.interactables = w.state.interactables.filter((i) => !walkers.includes(i)); m.walk.trail = []; } sail(w, m, b, dt); return; }
    m.hull = b.data.hull; const port = portOf(w); if (b.data.at !== port || m.order.length < boats(w).length || q.done < q.need) return;
    // Alle sind da: festmachen, und dann wollen die Ertrunkenen sie zurück
    m.last = true; b.prompt = ''; b.data = { ...b.data, tied: true }; const spots: { x: number; z: number }[] = [{ x: b.x, z: b.z }]; for (const i of boats(w)) { const p = mooring(w, port, spots); spots.push(p); i.x = p.x; i.z = p.z; i.rot = b.rot; i.state = 2; i.data = { ...i.data, on: false }; }
    const r = roomAt(w, port); w.emit({ type: 'shake', x: r.x, z: r.z, power: 0.5 }); tell(w, textOf(w)?.found.at(-1), 'bad');
    startFight(w, r.id, { kind: 'ambush', waves: [crew(w, 0.6, 0.75), crew(w, 0.7, 0.8, 1)], /* Der Raum ist größer als der Steg: Sie kommen zu den Helden */ onSpawn: (_w, e) => { e.mem.alert = true; }, onWave: () => breather(w, r), onDone: () => { everyone(w, (p) => giveXp(w, p.id, 90)); finishQuest(w, r, r.id); } });
  },
  /** Der Kampf im Hafen */ finale: (w) => memo(w).last,
  // Umzug: Bit je Boot, das schon einmal am Seil hing. Wer frei ist, dessen Boot liegt sonst wieder an seiner Insel.
  note: (w) => boats(w).reduce((v, i) => v | (i.data.on || (i.data.crew && questOf(w).marks[i.data.n]!.done) ? 1 << (i.data.n as number) : 0), 0),
  resume(w, _hero: Actor, note) {
    const q = questOf(w), m = memo(w), b = boatOf(w); if (!b) return; m.trail = [];
    for (const i of boats(w)) {
      const n = i.data.n as number, k = q.marks[n]!; if (!(note & (1 << n))) continue; if (i.data.adrift && !k.done) { k.done = true; q.done++; } if (!k.done) continue;
      tie(w, i, m); const p = b.state === 0 && (b.data.at as number) >= 0 ? mooring(w, b.data.at as number, [{ x: b.x, z: b.z }, ...boats(w).filter((o) => o !== i && o.data.on)]) : { x: b.x, z: b.z }; i.x = p.x; i.z = p.z; i.rot = b.rot;
    }
    for (const i of [...w.state.interactables]) if (i.kind === 'npc' && i.data.caged && q.marks[i.data.n]?.done) w.state.interactables = w.state.interactables.filter((o) => o !== i);
  },
  aim(w): QuestAim {
    const q = questOf(w), m = memo(w), t = textOf(w), b = boatOf(w)!, L = w.map.sea!.landings, isles = siteOf(q.site)!.marks, sailing = b.state === 1, port = portOf(w), count = `(${q.done}/${q.need})`;
    if (m.last) return { text: 'Verteidigt den Hafen', at: roomAt(w, port) };
    const loose = boats(w).filter((i) => i.state !== 2 && !i.data.on && ready(w, i)), torn = loose.find((i) => i.data.crew && q.marks[i.data.n]!.done), open = isles.map((id, n) => ({ n, k: L.findIndex((l) => l.isle === id) })).filter((o) => !q.marks[o.n]!.done);
    const p = w.players.find((o) => w.isAlive(o) && !o.mem.absent) ?? w.players[0];
    if (!sailing) {
      const here = p && isleOf(w.map.rooms.reduce((a, r) => (dist(r.x, r.z, p.x, p.z) - r.r < dist(a.x, a.z, p.x, p.z) - a.r ? r : a))), job = open.find((o) => isles[o.n] === here), room = job && markRooms(w)[job.n];
      if (room) { const thing = markThing(w, job.n); return p && inRoom(room, p, 2) && thing ? { text: `${t?.goal ?? 'Holt die Boote'} ${count}`, at: thing } : { text: `${t?.goal ?? 'Holt die Boote'} ${count}`, rooms: [room.id] }; }
      return { text: `Zurück zum Boot · ${q.done < q.need ? `${t?.goal ?? 'Holt die Boote'} ${count}` : t?.then ?? 'Bringt alle in den Hafen'}`, at: b };
    }
    if (torn && m.torn) return { text: 'Holt das losgerissene Boot', at: courseTo(w.map, w.state.run.sea!.flood, b, { x: torn.x, z: torn.z }) };
    if (q.done >= q.need) return { text: t?.then ?? 'Bringt alle in den Hafen', at: courseTo(w.map, w.state.run.sea!.flood, b, port) };
    // Der kürzeste Kurs zuerst; das einmal gewählte Ziel bleibt, solange kein anderes viel näher liegt
    const flood = w.state.run.sea!.flood, goals: { key: string; to: Goal }[] = [...open.map((o) => ({ key: `i${o.n}`, to: o.k as Goal })), ...loose.map((i) => ({ key: `b${i.data.n}`, to: { x: i.x, z: i.z } }))], way = goals.map((g) => ({ ...g, d: courseLength(w.map, flood, b, g.to) })).sort((a, c) => a.d - c.d), keep = way.find((g) => g.key === m.aim), to = keep && keep.d < (way[0]?.d ?? 0) + 25 ? keep : way[0]; if (!to) return { text: t?.goal ?? '', at: null }; m.aim = to.key;
    return { text: `${t?.goal ?? 'Holt die Boote'} ${count}`, at: courseTo(w.map, flood, b, to.to) };
  },
});
QUEST_USE.pilot = {
  use(w, i) {
    const n = i.data.n as number; fx(w, i, 'cleanse', 'spirit', 3); i.prompt = ''; markDone(w, n, { boon: 'Dank der Mannschaft' });
    const who = w.state.interactables.find((o) => o.kind === 'npc' && o.data.caged && o.data.n === n); if (who) { delete who.data.caged; who.data.freed = true; who.data.place = 0; const p = w.freeSpot(i.x + Math.sin(i.rot) * 1.8, i.z + Math.cos(i.rot) * 1.8, 0.5); who.x = p.x; who.z = p.z; }
  },
};
