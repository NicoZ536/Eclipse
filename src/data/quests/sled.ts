/**
 * Schlittenzug: Ein Schlitten mit einem kleinen Ofen muss an drei Schneewehen vorbei. Einer nimmt das Seil und geht voran; zuschlagen oder ausweichen lässt es
 * los. Warm ist es nur neben dem Ofen, und regelmäßig kommt eine Sturmbö, in der man abseits schnell auskühlt. Die Glut braucht Holz. Geht sie aus, steht der
 * Schlitten, bis jemand sie wieder anzündet. Nach der dritten Wehe geht es ohne Sturm weiter bis in den letzten Raum, dort wird er verteidigt. Verloren ist der Auftrag nur, wenn alle fallen.
 */
import { exact as Math } from '../../core/exact';
import type { Actor, Interactable, MapRoom } from '../../contracts/sim';
import { clamp, dist } from '../../core/math';
import { Regions } from '../../sim/registry';
import type { World } from '../../sim/World';
import { aid } from '../../sim/party';
import { giveXp, healOrb, startFight } from '../../sim/world/api';
import { WARMTH, addCold, isWarm } from '../../sim/world/cold';
import { addQuest, endRoom, finishQuest, markDone, markRooms, markThing, questOf, tell, textOf } from '../../sim/world/quests';
import { beatAt } from '../../sim/world/quests/beats';
import { isSection, siteOf } from '../../sim/world/gen/sites';
import { QUEST_USE } from '../../sim/world/quests/use';
import { everyone, fx, stalk } from '../events/kit';
import { breather, crew } from './crew';

/** Länge des Seils */ const ROPE = 2.4; /** so weit darf der Ziehende höchstens weg sein */ const SNAP = 7; /** so nah gilt er als angekommen, wer hilft, geht so nah mit */ const DOCK = 4.6, HELP = 4;
/** So lange brennt ein voller Ofen, s; im Sturm um so viel schneller */ const BURN = 100, DRAFT = 1.6; /** Ein Scheit bringt so viel, ab hier kann man nachlegen, höchstens so viele Scheite liegen bereit */ const LOG = 0.5, LOW = 0.45, STOCK = 4;
/** Sturm: Abstand, Ankündigung, Dauer in s, zusätzliche Kälte je s abseits des Ofens */ const LULL = [30, 42] as const, WARN = 3, STORM = 9, BITE = 8; /** wie viele Verfolger höchstens zugleich */ const HUNTERS = 5;
interface Sled {
  id: number; /** Glut 0..1 */ glow: number; /** Scheite */ wood: number; /** wer zieht, 0 = niemand, und seit wann */ by: number; since: number; /** Weg des Ziehenden, dem der Schlitten folgt */ trail: { x: number; z: number }[];
  /** Zeit bis zum Sturm, darunter läuft er */ wait: number; dir: number; puff: number; hunters: number[]; /** steht an der nächsten Wehe; der Kampf dort hat schon begonnen */ docked: boolean; fought: boolean; /** letzter Angriff */ last: boolean; started: boolean; low: boolean; /** Wärmekreis des Ofens */ warm: number;
}
const memo = (w: World): Sled => (w.mem.sled ??= { id: 0, glow: 1, wood: 2, by: 0, since: 0, trail: [], wait: 26, dir: 0, puff: 0, hunters: [], docked: false, fought: false, last: false, started: false, low: false, warm: 0 });
const sledOf = (w: World): Interactable => w.state.interactables.find((i) => i.id === memo(w).id)!;
const stormy = (m: Sled) => m.wait <= 0;
const ready = (w: World, a: Actor | null, m: Sled, s: Interactable) => !!a && w.isAlive(a) && !a.mem.absent && !(a.action && w.state.time > m.since + 0.3) && dist(a.x, a.z, s.x, s.z) < SNAP;
/** Letzter Raum hinter der dritten Wehe; ältere Ausschnitte haben keinen, dort endet der Zug an der Wehe */
const homeOf = (w: World) => { const q = questOf(w), site = siteOf(q.site), r = site && isSection(site) ? endRoom(w) : undefined; return r && r !== markRooms(w)[q.need - 1] ? r : undefined; };
function letGo(w: World, m: Sled) { const a = w.actor(m.by); if (a) w.clearStatus(a, 'slow'); m.by = 0; m.trail = []; }

addQuest('sled', {
  place(s, _mark, n) {
    s.thing('quest', 0, 0, { radius: 1.3, prompt: '', hold: 5, data: { n, look: 'snow_drift', goal: true, shovel: true, scale: 1.9 } });
    s.put('snow_drift', -2.6, -0.7, 0.5, { scale: 1.3 }); s.put('snow_drift', 2.6, -0.8, -0.4, { scale: 1.2 }); s.put('firewood', 3.4, 0.6, 0.3);
  },
  setup(w) {
    const home = homeOf(w); if (home) w.mem.spawned[home.id] = true; // dort kämpft man um den Schlitten
    const m = memo(w), o = w.map.spawn, p = w.freeSpot(o.x + Math.sin(o.facing) * 3.2, o.z + Math.cos(o.facing) * 3.2, 0.8, o);
    m.id = w.addInteractable({ kind: 'quest', x: p.x, z: p.z, rot: o.facing, radius: 1, state: 0, prompt: '', hold: 0.3, roomId: -1, data: { n: -1, look: textOf(w)?.cart?.look ?? 'sled', sled: true, heat: 10, wood: m.wood } }).id;
    for (let n = 0; n < questOf(w).need; n++) { const i = markThing(w, n); if (i) i.roomId = -1; } // schaufeln darf man auch, während die anderen kämpfen
  },
  update(w, dt) {
    const q = questOf(w), m = memo(w), s = sledOf(w); if (q.complete) { if (m.by) letGo(w, m); s.prompt = ''; hearth(w, m, s); return; }
    const held = beatAt(w, q.done)?.phase === 'run'; // Während eines Ablaufs wartet der Schlitten: Ofen und Sturm halten still
    if (held && stormy(m)) m.wait = LULL[0]; // begänne er mitten im Sturm, hieße es sonst für immer „Bleibt beim Schlitten“
    if (m.started && !held) m.glow = Math.max(0, m.glow - (dt / BURN) * (stormy(m) ? DRAFT : 1));
    if (m.glow < 0.3 && !m.low) { m.low = true; tell(w, m.wood ? 'Der Ofen wird kalt. Legt Holz nach!' : 'Der Ofen wird kalt. An der Schneewehe liegt neues Holz!', 'bad'); } else if (m.glow > LOW) m.low = false;
    if (m.glow <= 0 && s.data.heat) { fx(w, s, 'bowl_out', 'ice', 1.6); tell(w, 'Der Ofen ist aus. Zündet ihn wieder an!', 'bad'); }
    pull(w, m, s, dt); hearth(w, m, s); if (m.started && !m.last && !held && q.done < q.need) storm(w, m, s, dt); arrive(w, m, s);
    const heat = Math.ceil(m.glow * 10 - 1e-6), ask = m.last && m.glow > 0 ? '' : m.glow <= 0 ? 'Ofen anzünden' : m.glow < LOW && m.wood ? `Holz nachlegen (${m.wood})` : m.by || m.docked ? '' : 'Seil nehmen';
    if (s.data.heat !== heat) s.data.heat = heat; if (s.data.wood !== m.wood) s.data.wood = m.wood; if (s.data.pull !== m.by) s.data.pull = m.by; if (s.prompt !== ask) { s.prompt = ask; s.hold = m.glow <= 0 ? 1.6 : m.glow < LOW && m.wood ? 0.8 : 0.3; s.progress = 0; } q.carrier = m.by;
    for (let n = 0; n < q.need; n++) { const i = markThing(w, n); if (!i || q.marks[n]!.done) continue; const next = n === q.done, text = next && m.docked ? 'Schnee wegschaufeln' : ''; if (i.prompt !== text) i.prompt = text; if (!!i.data.call !== (next && !!m.by)) i.data.call = next && !!m.by; }
  },
  /** Der letzte Angriff: bis zum Ende kommt niemand mehr dazu */ finale: (w) => memo(w).last,
  // Umzug: Scheite · Glut in Zehnteln · Kampf an dieser Wehe schon geschlagen · schon aufgebrochen
  note(w) { const m = memo(w); return m.wood + 5 * Math.ceil(m.glow * 10 - 1e-6) + 55 * Number(m.fought) + 110 * Number(m.started); },
  moved(w) { const s = sledOf(w), q = questOf(w); return memo(w).started && q.done < q.need ? [{ n: q.done, x: Math.round(s.x * 100) / 100, z: Math.round(s.z * 100) / 100 }] : []; },
  resume(w, hero, note, moved) {
    const m = memo(w), s = sledOf(w), q = questOf(w), at = moved.find((o) => o.n === q.done) ?? (q.done ? w.freeSpot(hero.x, hero.z, 0.8, hero) : null); if (at) { s.x = at.x; s.z = at.z; }
    m.wood = Math.min(STOCK, note % 5); m.glow = clamp(Math.floor(note / 5) % 11, 0, 10) / 10; m.fought = Math.floor(note / 55) % 2 === 1; m.started = Math.floor(note / 110) % 2 === 1; s.data.heat = Math.round(m.glow * 10);
  },
  aim(w) {
    const q = questOf(w), m = memo(w), s = sledOf(w), n = `(${q.done}/${q.need})`, glow = ` · Glut ${Math.ceil(m.glow * 10 - 1e-6) * 10} %`, mark = q.marks[q.done];
    if (m.last) return { text: textOf(w)?.then ?? 'Beschützt den Schlitten', at: s }; if (m.glow <= 0) return { text: 'Zündet den Ofen wieder an', at: s };
    if (stormy(m)) return { text: `Schneesturm! Bleibt beim Schlitten${glow}`, at: m.docked ? mark : s }; if (m.docked) return { text: `Schaufelt die Schneewehe weg ${n}${glow}`, at: mark };
    if (!m.by) return { text: `${textOf(w)?.goal ?? 'Bringt den Schlitten hinauf'}: Nehmt das Seil ${n}${glow}`, at: s };
    if (q.done >= q.need) { const home = homeOf(w); return { text: `${textOf(w)?.cart?.home ?? 'Zieht den Schlitten ans Ziel'}${glow}`, ...(home && w.mem.here === home.id ? { at: home } : { rooms: home ? [home.id] : [] }) }; }
    const room = markRooms(w)[q.done], text = `${textOf(w)?.cart?.to ?? 'Zieht den Schlitten zur Schneewehe'} ${n}${glow}`; return room && w.mem.here === room.id ? { text, at: mark } : { text, rooms: room ? [room.id] : [] };
  },
});
QUEST_USE.sled = {
  canUse: (w, i) => !!i.prompt && (i.data.shovel ? memo(w).docked : !!i.data.sled),
  use(w, i, by) {
    const m = memo(w), q = questOf(w);
    if (i.data.sled) {
      if (m.glow <= 0) { m.glow = 0.55; if (m.wood) m.wood--; fx(w, i, 'bowl_lit', 'fire', WARMTH); return; } if (m.glow < LOW && m.wood) { m.wood--; m.glow = Math.min(1, m.glow + LOG); fx(w, i, 'bowl_lit', 'fire', 2.5); return; }
      if (!m.by) { m.by = by.id; m.since = w.state.time; m.started = true; m.trail = [{ x: by.x, z: by.z }]; } return;
    }
    const last = q.done + 1 >= q.need; fx(w, i, 'snow_burst', 'ice', 2.6); healOrb(w, i.x, i.z, 0.25); m.wood = Math.min(STOCK, m.wood + 2); m.docked = m.fought = false; markDone(w, i.data.n, last ? {} : { boon: 'Der Weg ist frei' }); if (!last) return;
    if (homeOf(w)) m.wait = LULL[0]; else stand(w, m, i, markRooms(w)[i.data.n]!);
  },
};
/** Der Wärmekreis wandert mit, solange der Ofen brennt; `warmth` macht ihn für die Regel der Kälte zum Feuer. */
function hearth(w: World, m: Sled, s: Interactable) {
  const z = w.state.zones.find((o) => o.id === m.warm); if (m.glow <= 0) { if (z) w.state.zones = w.state.zones.filter((o) => o !== z); m.warm = 0; return; }
  if (z) { z.x = s.x; z.z = s.z; } else m.warm = w.spawnZone({ look: 'sled_stove', element: 'fire', team: 'heroes', ownerId: 0, x: s.x, z: s.z, shape: { k: 'circle', r: WARMTH }, life: 1e6, tags: ['warmth'] }).id;
}
/** Der Schlitten folgt am Seil genau dem Weg des Ziehenden: So bleibt er nirgends hängen. */
function pull(w: World, m: Sled, s: Interactable, dt: number) {
  if (!m.by) return; const a = w.actor(m.by); if (!a || !ready(w, a, m, s) || m.glow <= 0) { letGo(w, m); return; }
  // Allein ist er schwer. Geht jemand nebenher und schiebt, kommt man so schnell voran wie ohne ihn
  if (w.players.some((p) => p !== a && w.isAlive(p) && !p.mem.absent && dist(p.x, p.z, s.x, s.z) < HELP)) w.clearStatus(a, 'slow'); else w.status(a, 'slow', 0.3);
  const t = m.trail, end = t.at(-1); if (!end || dist(end.x, end.z, a.x, a.z) > 0.25) t.push({ x: a.x, z: a.z });
  let slack = -ROPE, x = s.x, z = s.z; for (const p of t) { slack += dist(x, z, p.x, p.z); x = p.x; z = p.z; } if (slack <= 0) return;
  while (slack > 0 && t.length) { const p = t[0]!, d = dist(s.x, s.z, p.x, p.z); if (d <= slack) { s.x = p.x; s.z = p.z; slack -= d; t.shift(); continue; } s.x += ((p.x - s.x) / d) * slack; s.z += ((p.z - s.z) / d) * slack; slack = 0; }
  const want = Math.atan2(a.x - s.x, a.z - s.z), off = Math.atan2(Math.sin(want - s.rot), Math.cos(want - s.rot)); s.rot += off * Math.min(1, dt * 7);
}
/** An der nächsten Wehe angekommen: Der Schlitten steht, und wer dort lauert, greift an. */
function arrive(w: World, m: Sled, s: Interactable) {
  const q = questOf(w); if (q.done >= q.need) { const home = homeOf(w); if (home && !m.last && dist(s.x, s.z, home.x, home.z) < DOCK) { if (m.by) letGo(w, m); stand(w, m, s, home); } return; }
  const k = q.marks[q.done], r = markRooms(w)[q.done]; if (!k || !r || m.last || m.docked || dist(s.x, s.z, k.x, k.z) > DOCK) return;
  if (m.by) letGo(w, m); m.docked = true; if (m.fought || beatAt(w, q.done)) return; m.fought = true;
  startFight(w, r.id, { kind: 'ambush', waves: q.done + 1 >= q.need ? [crew(w, r.depth, 0.9)] : [crew(w, r.depth, 0.85), crew(w, r.depth, 0.8, q.done ? 1 : 0)], onWave: () => breather(w, r) });
}
/** Der letzte Angriff: zwei Wellen, dann ist der Auftrag geschafft. */
function stand(w: World, m: Sled, at: Interactable, r: MapRoom) {
  m.last = true; w.emit({ type: 'shake', x: at.x, z: at.z, power: 0.5 });
  startFight(w, r.id, { kind: 'ambush', waves: [crew(w, r.depth, 0.85), crew(w, r.depth, 0.95, 1)], onWave: () => breather(w, r), onDone: () => { everyone(w, (p) => giveXp(w, p.id, 80)); finishQuest(w, at, r.id); } });
}
/** Sturmböen: erst die Warnung, dann neun Sekunden, in denen nur der Ofen hilft. Unterwegs kommen Verfolger mit dem Schnee. */
function storm(w: World, m: Sled, s: Interactable, dt: number) {
  const before = m.wait; m.wait -= dt; if (before > WARN && m.wait <= WARN) { tell(w, 'Gleich kommt ein Schneesturm! Bleibt beim Schlitten.', 'bad'); m.dir = w.rng.range(0, Math.PI * 2); }
  if (!stormy(m)) return;
  if (before > 0) {
    m.puff = 1.2; w.emit({ type: 'fx', fx: 'blizzard', x: s.x, z: s.z, r: 8, element: 'ice', dir: m.dir }); m.hunters = m.hunters.filter((id) => { const a = w.actor(id); return !!a && !a.dead; }); const pool = Regions.get(w.state.spec.regionId).enemies.slice(0, 2);
    /* wer schon kämpft, bekommt nicht noch mehr */ const busy = w.state.actors.filter((a) => a.team === 'foes' && !a.dead && a.mem.alert && dist(a.x, a.z, s.x, s.z) < 22).length; if (!m.docked && busy < 4 && m.hunters.length < HUNTERS) m.hunters.push(...stalk(w, s, w.rng.weighted(pool.map((e) => ({ w: e.w, v: e.id }))), Math.max(1, Math.round((2 + Math.ceil(w.players.length / 2)) * aid(w))), 10));
  }
  if ((m.puff -= dt) <= 0) { m.puff = 0.9; w.emit({ type: 'fx', fx: 'snow_gust', x: s.x, z: s.z, r: 8, element: 'ice', dir: m.dir }); }
  for (const p of w.players) if (w.isAlive(p) && !p.away && !isWarm(w, p.x, p.z)) addCold(w, p, BITE * dt);
  if (m.wait <= -STORM) m.wait = w.rng.range(...LULL);
}
