/**
 * Jagd auf einen Hauptmann: Am ersten Ziel liegt seine Spur, im Raum dahinter eine zweite, dann kommt sein Lager. Bei halbem Leben flieht er zu Fuß, sichtbar und mit allem,
 * was er hinter sich werfen kann, macht im nächsten Raum bei seinen Leuten Halt und stellt sich erst im Versteck hinter verschlossenen Toren.
 * Wer er ist, steht in data/hunts/captains, was er auf der Flucht tut, in data/hunts/flights, sein Höhepunkt in data/quests/moments/hunts.
 */
import { gathered } from '../../sim/world/together';
import { exact } from '../../core/exact';
import type { CaptainId, SoldierId } from '../../contracts/ids';
import type { Actor, HuntState, MapRoom } from '../../contracts/sim';
import { angleTo, dist } from '../../core/math';
import { walkTo } from '../../sim/ai/nav';
import { attachPassives } from '../../sim/ai/passives';
import { partyOf } from '../../sim/party';
import { Brains, InteractableHandlers, Regions } from '../../sim/registry';
import type { World } from '../../sim/World';
import { dropResource, giveXp, healOrb, offerBoons, startFight, story, storyOf } from '../../sim/world/api';
import { DIFFICULTY, nextRoom } from '../../sim/world/director';
import { fightIn, inRoom, setRoomGates, type Fight } from '../../sim/world/encounters';
import { anyone } from '../../sim/world/hunts/perks';
import { addQuest, endRoom, finishQuest, markDone, markRooms, questOf, textOf } from '../../sim/world/quests';
import { beatAt, endBeat, startBeat } from '../../sim/world/quests/beats';
import { along, laneOf, nearestOn } from '../../sim/world/quests/lane';
import { QUEST_USE } from '../../sim/world/quests/use';
import { spotInside } from '../../sim/world/rescue';
import { CAPTAINS, linkFlag, linksOf, type CaptainDef } from '../hunts/captains';
import { FLIGHTS } from '../hunts/flights';
import { HUNT_PERKS } from '../hunts/perks';
import { GUARD_FLOOR, HUNT } from '../stages';
import { footing } from '../../sim/world/footing';
import { putMark } from '../../sim/world/quests/mark';

/** s nach dem Übergang bei halbem Leben, bis er losrennt */ const LEAVE = 0.6; /** m/s auf der Flucht */ const PACE = 6.3; /** So weit läuft er höchstens voraus, dann wartet er und dreht sich um */ const LEAD = 15;
/** Näher als so viele Meter läuft er immer weiter: Sonst bliebe er stehen, wenn ihn jemand von hinten um die Ecke beschießt */ const NEAR = 11;
/** s, die er im Raum dazwischen höchstens bleibt; so nah lässt er dort niemanden heran, m */ const HALT = 26, SHY = 4; /** So viel Leben kann er auf der Flucht höchstens verlieren */ const CHASED = 0.1;
/** s, bis Jorids Rat kommt: erst die Spur zu Ende lesen lassen; ohne Spuren kurz nach dem Auftritt */ const READ = 4.5, MET = 2.6;

/** Lauf · Halt im Raum dazwischen · Rest des Wegs · wartet im Versteck · letzter Kampf */ type Leg = 'run' | 'halt' | 'dash' | 'wait' | 'last';
interface Hunt { captain: number; /** Räume zwischen erster Spur und Lager und zwischen Lager und Versteck */ mid: number; rest: number; /** zweite Spur gelesen */ second: boolean; leg: Leg | null; gone: number; t: number; /** Einlagen auf der Flucht */ act: number; k: number; floor: number; stuck: number; fight: Fight | null; tip: number | null; told: boolean; /** letzter Fleck, an dem er vorankam */ last?: { x: number; z: number }; /** Lebensanteil nach einem Umzug */ share?: number }
const memo = (w: World): Hunt => w.mem.hunt;
const stateOf = (w: World): HuntState => w.state.run.hunt!;
const defOf = (w: World): CaptainDef => CAPTAINS[questOf(w).foe as CaptainId];
const say = (w: World, text: string, tone: 'info' | 'good' | 'epic') => { for (const p of w.players) w.toast(p.id, text, tone); };
const room = (w: World, id: number): MapRoom => w.map.rooms.find((r) => r.id === id)!;
const heroesIn = (w: World, r: MapRoom, pad = 0) => w.players.some((p) => w.isAlive(p) && !p.mem.absent && inRoom(r, p, pad));
/** Steht ein Held so nah bei ihm? Auch wer nur von draußen schießt, hat ihn gestellt */ const heroAt = (w: World, a: Actor, r: number) => w.players.some((p) => w.isAlive(p) && !p.mem.absent && dist(p.x, p.z, a.x, a.z) < r);
/** Erster Raum auf dem Weg von `a` nach `b`, der selbst kein Ziel ist */
const between = (w: World, a: MapRoom, b: MapRoom): number => { const r = nextRoom(w, a.id, [b.id]); return r && r.id !== b.id ? r.id : -1; };
/** Trupp nach Gruppengröße: allein zwei, zu viert alle */ const squad = (w: World, l: SoldierId[], more = 0) => l.slice(0, Math.min(l.length, 1 + more + Math.max(1, w.players.length))).map((id) => ({ id }));

/** Geführt von `lead`: Beide Gehirne tun nur, was das Gerüst ansagt. */
Brains.add('captain_flee', (w, a) => { a.mem.alert = true; const to = a.mem.fleeTo as { x: number; z: number } | null, h = w.nearest(a.x, a.z, 30, (o) => o.kind === 'player'); if (to) walkTo(w, a, to.x, to.z, PACE / Math.max(1, a.stats.moveSpeed)); else { a.intent.mx = a.intent.mz = 0; if (h) a.intent.face = angleTo(a.x, a.z, h.x, h.z); } });

addQuest('captain', {
  plan(marks) { marks[1]!.lock = marks[2]!.lock = true; },
  place(s, _mark, n, text) {
    const look = text!.acts?.[n]?.target; // Steht die Spur zwischen falschen, sieht sie aus wie diese
    if (n === 0 && look) Object.assign(putMark(s, { look, prompt: 'Spur lesen', hold: 0.6 }, n).data, { captain: text!.foe, k: 0 }); else if (n === 0) s.thing('quest', 0, 0, { radius: 0.9, prompt: 'Spur lesen', hold: 0.6, data: { n, look: 'bones', captain: text!.foe, k: 0 } });
    if (n === 1) { s.thing('hunt_camp', 0, 0, { radius: 1.6, data: { captain: text!.foe } }); }
  },
  setup(w) {
    const def = defOf(w), [a, c, e] = markRooms(w) as [MapRoom, MapRoom, MapRoom], m: Hunt = (w.mem.hunt = { captain: 0, mid: between(w, a, c), rest: between(w, c, e), second: false, leg: null, gone: 0, t: 0, act: 0, k: 0, floor: 0, stuck: 0, fight: null, tip: null, told: false });
    w.state.run.hunt = { id: def.id, step: 'tracks', read: 0, goal: null }; w.mem.soldiers = 'all'; if (m.rest >= 0) w.mem.spawned[m.rest] = true; // dort hält ihm später sein Trupp den Rücken frei
    // Die zweite Spur zeigt schon in Richtung Lager
    if (m.mid >= 0) { const r = room(w, m.mid), d = angleTo(r.x, r.z, c.x, c.z), p = spotInside(w, r.id, { x: r.x + exact.sin(d) * r.r * 0.55, z: r.z + exact.cos(d) * r.r * 0.55 }, 0.7, 0); w.addInteractable({ kind: 'hunt_track', x: p.x, z: p.z, rot: angleTo(p.x, p.z, c.x, c.z), radius: 0.9, state: 0, prompt: 'Spur lesen', hold: 0.6, roomId: r.id, data: { captain: def.id, k: 1 } }); }
  },
  update(w, dt) {
    const q = questOf(w), m = memo(w), s = stateOf(w), lane = m.leg ? laneOf(w) /* erst jetzt: Vorher sind Tore zu, und die Linie liefe an ihnen vorbei */ : null; if (!w.players.length || q.complete) return; level(w);
    if (m.tip !== null && (m.tip -= dt) <= 0) { m.tip = null; m.told = true; say(w, defOf(w).habit, 'good'); }
    const [, camp, den] = markRooms(w) as [MapRoom, MapRoom, MapRoom], a = w.actor(m.captain);
    if (m.leg === 'wait' && !a) return settle(w, m, den); // nach einem Umzug steht er schon im Versteck
    if (!m.leg) {
      if (!m.fight) { if (heroesIn(w, camp, -2.5) && gathered(w, camp)) { s.step = 'camp'; stage(w, m, camp); } return; }
      if (!a || a.dead) { if (m.fight.done || (a?.dead && !m.gone)) { m.gone = 9; m.leg = 'last'; win(w, camp); } return; }
      if (a.boss!.phase > 1 && !a.mem.transEnd && (m.gone += dt) > LEAVE) flee(w, m, a, camp);
      return;
    }
    if (m.leg === 'last') return; if (!a || a.dead) { m.leg = 'last'; win(w, den); return; }
    if (a.hp < m.floor) { a.hp = m.floor; w.status(a, 'invulnerable', 0.5); }
    if (m.leg === 'wait') { a.mem.fleeTo = null; if ((heroesIn(w, den, 1) || heroAt(w, a, 9)) && !fightIn(w, den.id)) corner(w, m, a, den); return; }
    if (lane) lead(w, m, a, den, lane, dt);
  },
  waves: () => null,
  finale: (w) => memo(w)?.leg === 'last',
  // Umzug: zweite Spur · schon im Versteck · sein Leben in Hundertsteln. Auf der Flucht und in den Kämpfen zieht niemand um (world/quiet).
  note(w) { const m = memo(w), a = w.actor(m.captain); return (m.second ? 1 : 0) + (m.leg === 'wait' ? 2 : 0) + 4 * (a ? Math.round((a.hp / a.stats.maxHp) * 100) : 50); },
  resume(w, _hero, note) {
    const m = memo(w), s = stateOf(w), q = questOf(w); s.read = q.done ? 1 : 0; if (note & 1) { m.second = true; s.read++; const i = w.state.interactables.find((o) => o.kind === 'hunt_track'); if (i) { i.state = 2; i.prompt = ''; } } w.state.run.tracks = s.read || undefined; if (!s.read) delete w.state.run.tracks; if (s.read > 1) m.told = true;
    if (!(note & 2) || q.done < 2) return; m.leg = 'wait'; m.told = true; m.share = Math.min(0.52, Math.max(0.3, Math.floor(note / 4) / 100)); s.step = 'chase'; for (const i of w.state.interactables) if (i.kind === 'hunt_camp') i.state = 2;
  },
  aim(w) {
    const q = questOf(w), m = memo(w), a = w.actor(m.captain), rooms = markRooms(w), name = defOf(w).name.split(',')[0]!, t = textOf(w);
    if (a && !a.dead && (!m.leg || m.leg === 'last')) return { text: `Bezwingt: ${name}`, at: { x: a.x, z: a.z } }; if (m.leg && m.leg !== 'wait') return { text: `Hinterher! ${name} flieht`, ...(a ? { at: { x: a.x, z: a.z } } : { rooms: [rooms[2]!.id] }) };
    if (m.leg) return { text: t?.then ?? `Stellt ${name}`, rooms: [rooms[2]!.id] }; if (!q.marks[0]!.done) return { text: beatAt(w, 0)?.phase === 'done' ? 'Lest die Spur' : t?.goal ?? 'Sucht die Spur', ...(w.mem.here === rooms[0]!.id ? { at: q.marks[0]! } : { rooms: [rooms[0]!.id] }) };
    const second = w.state.interactables.find((i) => i.kind === 'hunt_track' && i.state === 0); if (second && w.mem.here !== rooms[1]!.id) return w.mem.here === second.roomId ? { text: 'Lest die zweite Spur', at: { x: second.x, z: second.z } } : { text: 'Folgt der Spur', rooms: [second.roomId] };
    return { text: 'Stürmt das Lager', rooms: [rooms[1]!.id] };
  },
});
/** Hauptleute und ihre Leute sind so stark wie die Gruppe, nie schwächer als das Gebiet. */
function level(w: World) {
  if (w.mem.huntLevel !== undefined) return; const mean = Math.round(w.players.reduce((n, p) => n + p.level, 0) / w.players.length); w.mem.huntLevel = w.mem.level = Math.max(Regions.get(w.state.spec.regionId).level, mean + HUNT.above) + DIFFICULTY[w.state.spec.difficulty].level;
}

// ------------------------------------------------------------ Spuren
QUEST_USE.captain = { use(w, i) { read(w, 0, i); markDone(w, 0, { boon: 'Ihr habt die Spur' }); } };
InteractableHandlers.add('hunt_track', {
  canUse: (w, i) => i.state === 0 && w.state.spec.quest?.kind === 'captain' && !fightIn(w, i.roomId),
  use(w, i) { if (i.state) return; i.state = 2; i.prompt = ''; memo(w).second = true; read(w, 1, i); },
});
InteractableHandlers.add('hunt_camp', { canUse: () => false, use() {} });
function read(w: World, k: 0 | 1, i: { x: number; z: number }) {
  const m = memo(w), s = stateOf(w); s.read++; w.state.run.tracks = (w.state.run.tracks ?? 0) + 1; say(w, defOf(w).tracks[k], 'info'); w.emit({ type: 'fx', fx: 'track_read', x: i.x, z: i.z, r: 1.4, element: 'physical' });
  if (s.read >= 2 && !m.told) m.tip = READ;
}

// ------------------------------------------------------------ Kämpfe
/** Ohne Zuschlag des Gebiets: Hauptleute haben ihre eigene Härte (`HUNT.grit`, sim/world/director) */
function tough(w: World, a: Actor, readTracks: number) {
  const hp = DIFFICULTY[w.state.spec.difficulty].hp, nose = anyone(w, 'cap_houndmaster') ? 2 : 1, more = Math.max(1, (HUNT.tough * (HUNT.each[a.defId as CaptainId] ?? 1) * hp) / Math.max(hp, GUARD_FLOOR.hp)); a.stats.maxHp = Math.round(a.stats.maxHp * more); a.mem.stout = more; a.hp = Math.round(a.stats.maxHp * (1 - HUNT.insight * nose * readTracks)); a.mem.insight = readTracks;
}
/** Erster Kampf im Lager. Fällt er schon hier auf einen Schlag, ist die Jagd ebenso gewonnen. */
function stage(w: World, m: Hunt, r: MapRoom) {
  const def = defOf(w); if (!m.told && m.tip === null) m.tip = MET; w.mem.huntSpawn = true;
  m.fight = startFight(w, r.id, { kind: 'arena', lock: true, waves: [[{ id: def.id }, ...squad(w, def.camp)]], onSpawn: (w2, a) => {
    if (a.defId !== def.id) return; m.captain = a.id; const p = footing(w2, r.x, r.z, a.radius, { from: r, roomId: r.id }); a.x = a.px = p.x; a.z = a.pz = p.z; tough(w2, a, stateOf(w2).read); const b = beatAt(w2, 1); if (b && b.id !== 'bridge') startBeat(w2, b, a.id); // die Sperre bricht erst mit der Flucht
  } }); w.mem.huntSpawn = false;
}
/** Nach dem Übergang bei halbem Leben rennt er los. Seine Leute im Lager kämpfen weiter, die Tore gehen auf. */
function flee(w: World, m: Hunt, a: Actor, r: MapRoom) {
  const f = m.fight!; f.ids = f.ids.filter((id) => id !== a.id); f.lock = f.locked = false; setRoomGates(w, r.id, false); drop(w, a); const b = beatAt(w, 1); if (b) { startBeat(w, b, a.id); endBeat(w, b); }
  w.emit({ type: 'fx', fx: 'captain_flee', x: a.x, z: a.z, r: 2.4, element: 'shadow' }); m.leg = 'run'; m.t = m.k = 0; m.act = 0.8; m.floor = Math.max(1, a.hp - a.stats.maxHp * CHASED); a.action = null; a.mem.brain = 'captain_flee'; a.mem.queue = []; a.mem.den = undefined; a.mem.roomId = -1; w.status(a, 'invulnerable', 1.2);
  for (const i of w.state.interactables) if (i.kind === 'hunt_camp') i.state = 2; else if (i.kind === 'hunt_track' && i.state === 0) { i.state = 2; i.prompt = ''; }
  stateOf(w).step = 'chase'; healOrb(w, a.x, a.z, 0.25); markDone(w, 1);
}
/** Alles, was er aufgestellt hat, verschwindet mit ihm. */
function drop(w: World, a: Actor) { w.state.zones = w.state.zones.filter((z) => z.ownerId !== a.id); w.state.projectiles = w.state.projectiles.filter((p) => p.ownerId !== a.id); for (const o of w.state.actors.filter((b) => b.ownerId === a.id && b.team === 'foes')) w.removeActor(o.id); }

/** Führt ihn den Hauptweg entlang: nie außer Sicht, im Raum dazwischen macht er bei seinen Leuten Halt. */
function lead(w: World, m: Hunt, a: Actor, den: MapRoom, l: NonNullable<ReturnType<typeof laneOf>>, dt: number) {
  const from = l.stops[2]! - 4, end = l.stops[3]!, s = nearestOn(l, a, from, end), up = w.players.filter((p) => w.isAlive(p) && !p.mem.absent), near = up.reduce<Actor | null>((b, p) => (!b || dist(p.x, p.z, a.x, a.z) < dist(b.x, b.z, a.x, a.z) ? p : b), null), gap = near ? dist(near.x, near.z, a.x, a.z) : 99, ahead = s - Math.max(from, ...up.map((p) => nearestOn(l, p, from, end)));
  const go = (to: number) => { const p = along(l, Math.min(to, s + 3.5)); a.mem.fleeTo = { x: p.x, z: p.z }; m.stuck = dist(a.x, a.z, m.last?.x ?? 1e9, m.last?.z ?? 0) > 1.2 ? ((m.last = { x: a.x, z: a.z }), 0) : m.stuck + dt; if (m.stuck > 2.5) { m.stuck = 0; const q = w.freeSpot(p.x, p.z, a.radius); a.x = a.px = q.x; a.z = a.pz = q.z; a.mem.navUntil = 0; } };
  const rest = m.rest >= 0 ? room(w, m.rest) : null, flight = FLIGHTS[defOf(w).id];
  if (near && gap < 24 && (m.act -= dt) <= 0) { m.act = flight.gap; flight.act(w, a, m.k++, near); }
  if (m.leg === 'halt') {
    a.mem.fleeTo = null; if (!heroesIn(w, rest!, 2) && gap > 12) return; m.t += dt; if (m.t < HALT && gap > SHY && fightIn(w, rest!.id)) return;
    m.leg = 'dash'; m.stuck = 0; m.floor = Math.max(1, Math.min(m.floor, a.hp)); w.status(a, 'invulnerable', 1); return;
  }
  if (m.leg === 'run' && rest) { const mid = nearestOn(l, rest, from, end), halt = Math.min(end - den.r - 4, mid + rest.r * 0.55); if (s >= halt - 1.5) { m.leg = 'halt'; m.t = 0; startFight(w, rest.id, { kind: 'guard', waves: [squad(w, flight.rest, 1), squad(w, [...flight.rest].reverse())], onDone: (w2) => { for (const p of w2.players) offerBoons(w2, p.id, { title: 'Ihr bleibt ihm auf den Fersen' }); healOrb(w2, rest.x, rest.z, 0.2); } }); say(w, flight.halt, 'info'); return; } if (ahead > LEAD && gap > NEAR) { a.mem.fleeTo = null; return; } go(halt); return; }
  if (s >= end - 1.5 || inRoom(den, a, 3 - den.r)) { m.leg = 'wait'; a.mem.fleeTo = null; drop(w, a); return; } if (ahead > LEAD && gap > NEAR) { a.mem.fleeTo = null; return; } go(end);
}
/** Er wartet im Versteck: Nur nach einem Umzug wird er dort neu aufgestellt, mit den Wunden von vorher und in der zweiten Kampfphase. */
function settle(w: World, m: Hunt, r: MapRoom) {
  w.mem.huntSpawn = true; const def = defOf(w), p = w.freeSpot(r.x, r.z, 1, r), a = w.spawnEnemy(def.id, p.x, p.z, { level: w.mem.level, look: 'none', roomId: r.id }); w.mem.huntSpawn = false; tough(w, a, 0); a.hp = Math.round(a.stats.maxHp * (m.share ?? 0.5)); a.boss!.phase = 2; a.mem.brain = 'captain_flee'; m.captain = a.id; m.floor = a.hp;
  attachPassives(w, a); const party = partyOf(w); Object.assign(a.mem, { awakened: true, introAt: Math.max(0.01, w.state.time - 9), introLine: true, alert: true, alarmed: true, queue: [], mood0: { ...w.state.mood }, steady: party.bossPoise, partyHp: party.foeHp * party.bossHp });
}
/** Letzter Kampf: derselbe Hauptmann mit denselben Wunden, die Tore gehen zu. */
function corner(w: World, m: Hunt, a: Actor, r: MapRoom) {
  const def = defOf(w); a.stats.maxHp = Math.round(a.stats.maxHp * HUNT.last); a.hp = Math.round(a.hp * HUNT.last); m.leg = 'last'; m.fight = startFight(w, r.id, { kind: 'arena', lock: true, waves: [squad(w, def.hide)], onDone: (w2) => win(w2, r) }); m.fight.ids.push(a.id);
  Object.assign(a.mem, { brain: undefined, fleeTo: undefined, den: { x: r.x, z: r.z, r: r.r }, roomId: r.id, queue: [], next: w.state.time + 1.4, away: 0 }); w.status(a, 'invulnerable', 1); w.emit({ type: 'fx', fx: 'howl', x: a.x, z: a.z, r: 4, element: 'physical' }); w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.5 });
  const b = beatAt(w, 2); if (b) startBeat(w, b, a.id);
}
/** Glied, Lohn und das Stück, das Brannoc daraus macht. Danach ist der Auftrag erfüllt, und im Versteck öffnet sich der Heimweg. */
function win(w: World, r: MapRoom) {
  const def = defOf(w), s = stateOf(w), flag = linkFlag(def.id); if (s.step === 'done') return; s.step = 'done'; w.state.run.hunted = true; w.emit({ type: 'fx', fx: 'chain_link', x: r.x, z: r.z, r: 2, element: 'fire' });
  for (const p of w.players) {
    const has = storyOf(w, p.id), first = !has.has(flag), k = first ? 1 : HUNT.again; for (const [res, n] of Object.entries(HUNT.link)) dropResource(w, p.id, res as 'gold', n * k, r.x, r.z); giveXp(w, p.id, HUNT.xp);
    if (!first) { w.toast(p.id, 'Das Glied war über Nacht wieder weg. Jetzt habt ihr es zurück.', 'epic'); continue; } story(w, p.id, flag); const n = linksOf((f) => has.has(f)); story(w, p.id, `links_${n}`); w.toast(p.id, `Das ${n}. Kettenglied! Brannoc macht dir daraus: ${HUNT_PERKS[def.id].name}.`, 'epic');
  }
  finishQuest(w, endRoom(w) === r ? r : endRoom(w), endRoom(w).id);
}
