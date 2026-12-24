/**
 * Morgenzug: Jemand aus der Zuflucht trägt eine Laterne voll Tageslicht durch das dunkle Tal. Er geht nur, solange ein Held in ihrem Licht steht und kein
 * Gegner darin ist. An drei Orten sitzt unter einem großen Tuch ein Verlorener, der sich nicht weiter traut: Tuch weg, er nennt seinen Namen und geht mit.
 * Unterwegs werfen Albrechts Diener ein Tuch über die Laterne; dann ist es dunkel, bis es jemand wegreißt. Verloren ist der Auftrag nur, wenn alle fallen.
 */
import type { Actor, Interactable } from '../../contracts/sim';
import { dist } from '../../core/math';
import { navOf, walkTo } from '../../sim/ai/nav';
import { aid } from '../../sim/party';
import type { World } from '../../sim/World';
import { giveXp, healOrb, startFight } from '../../sim/world/api';
import { nextRoom } from '../../sim/world/director';
import { inRoom } from '../../sim/world/encounters';
import { addQuest, finishQuest, markDone, markRooms, markThing, questOf, tell, textOf } from '../../sim/world/quests';
import { putMark } from '../../sim/world/quests/map';
import { QUEST_USE } from '../../sim/world/quests/use';
import { everyone, fx, stalk } from '../events/kit';
import { breather, crew } from './crew';

/** Radius des Lichts */ export const GLOW = 6.5; /** so nah am Tuch hält der Zug */ const HALT = 4.2; /** Abstand der Mitgehenden auf der Spur des Trägers */ const GAP = 4, SPEED = 5;
/** Abstand zwischen zwei Überfällen mit dem Tuch, s; und bis zum ersten */ const PAUSE = [24, 34] as const, FIRST = 14;
interface Dawn {
  /** Träger, sein Licht, das Tuch darüber */ id: number; glow: number; veil: number; /** Zeit bis zum nächsten Tuch */ wait: number; told: boolean;
  /** hält an einem Tuch; der Kampf dort hat schon begonnen; letzter Angriff */ docked: boolean; fought: boolean; last: boolean; started: boolean;
  /** was ihn aufhält */ stop: '' | 'far' | 'foe'; here: number; aim?: { of: number; x: number; z: number }; /** Gehzeit ohne Fortschritt, s */ jam: number; trail: { x: number; z: number }[];
}
const memo = (w: World): Dawn => (w.mem.dawn ??= { id: 0, glow: 0, veil: 0, wait: FIRST, told: false, docked: false, fought: false, last: false, started: false, stop: '', here: w.map.rooms.find((r) => r.type === 'start')!.id, jam: 0, trail: [] });
const NAME: Record<string, string> = { brannoc: 'Brannoc', maera: 'Maera' };
const bearerId = (w: World) => textOf(w)?.mark?.npc ?? 'maera', nameOf = (w: World) => NAME[bearerId(w)] ?? 'Der Träger';
const bearerOf = (w: World) => w.actor(memo(w).id)!;
const thing = (w: World, id: number) => (id ? w.state.interactables.find((i) => i.id === id) : undefined);
/** Wer schon mitgeht */ export const band = (w: World): Interactable[] => w.state.interactables.filter((i) => i.kind === 'npc' && i.data.band && i.data.freed);
const say = (w: World, text: string, tone: 'happy' | 'surprised' | 'hurt') => { const a = bearerOf(w); w.emit({ type: 'bark', actorId: a.id, text, voice: bearerId(w), tone }); };

/** Stellt den Träger auf. Er ist kein Schützling: Niemand kann ihm etwas tun, nur sein Licht lässt sich verhängen. */
function raise(w: World, at: { x: number; z: number }) { const m = memo(w), p = w.freeSpot(at.x, at.z, 0.5), a = w.spawnSummon('ward_guest', w.players[0]!, p.x, p.z); a.ownerId = 0; a.name = nameOf(w); a.npc = bearerId(w); a.stats.power = 0; a.maxPoise = a.poise = 1e6; a.mem.walk = walk; m.id = a.id; }

addQuest('dawn', {
  place(s, _m, n) { s.paint(2.6, 1, 0.6); putMark(s, { look: 'cloth_line', prompt: '', hold: 1.2, open: true }, n).data.dusk = true; },
  setup(w) { // Wer unter dem Tuch sitzt, ist von Anfang an da
    const who = textOf(w)?.band ?? []; for (const i of [...w.state.interactables]) if (i.kind === 'quest') { i.roomId = -1; w.addInteractable({ kind: 'npc', x: i.x + Math.sin(i.rot) * 1.1, z: i.z + Math.cos(i.rot) * 1.1, rot: i.rot, radius: 0.5, state: 0, prompt: '', hold: 0, roomId: -1, data: { npc: who[i.data.n] ?? 'lost_soul', n: i.data.n, caged: true, band: true } }); }
  },
  update(w, dt) {
    const q = questOf(w), m = memo(w), o = w.map.spawn; if (!w.players.length) return;
    if (!m.id) raise(w, { x: o.x + Math.sin(o.facing) * 2.6, z: o.z + Math.cos(o.facing) * 2.6 });
    // Wer schon beim letzten Versuch mitging, ist gleich dabei
    for (const i of w.state.interactables) if (i.kind === 'npc' && i.data.caged && i.data.band && q.marks[i.data.n]?.done) join(w, i, bearerOf(w));
    const a = bearerOf(w); w.status(a, 'invulnerable', 2); shine(w, m, a); follow(w, m, a, dt);
    if (q.complete) { m.stop = ''; for (const i of band(w)) i.state = 1; return; }
    const near = w.players.some((p) => w.isAlive(p) && !p.mem.absent && dist(p.x, p.z, a.x, a.z) < GLOW), foe = w.nearest(a.x, a.z, GLOW - 0.5, (e) => e.team === 'foes' && !e.dead && !!e.mem.alert);
    m.stop = foe ? 'foe' : near ? '' : 'far'; if (near && !m.started) { m.started = true; say(w, 'Ich gehe voran. Bleibt im Licht!', 'happy'); }
    if (moving(w)) smother(w, m, a, dt); arrive(w, m, a);
    for (let n = 0; n < q.need; n++) { const i = markThing(w, n); if (!i || q.marks[n]!.done) continue; const text = n === q.done && m.docked && !m.veil ? 'Tuch herunterreißen' : ''; if (i.prompt !== text) i.prompt = text; }
  },
  finale: (w) => memo(w).last,
  // Umzug: Kampf hier schon geschlagen · schon aufgebrochen · Tuch über der Laterne
  note(w) { const m = memo(w); return Number(m.fought) + 2 * Number(m.started) + 4 * Number(!!m.veil) + 8 * Number(m.told); },
  moved(w) { const q = questOf(w), a = w.actor(memo(w).id); return a && memo(w).started && q.done < q.need ? [{ n: q.done, x: Math.round(a.x * 100) / 100, z: Math.round(a.z * 100) / 100 }] : []; },
  resume(w, hero, note, moved) {
    const m = memo(w), q = questOf(w), at = moved.find((o) => o.n === q.done) ?? w.freeSpot(hero.x, hero.z, 0.5, hero); raise(w, at); const here = w.room(at.x, at.z); if (here >= 0) m.here = here;
    m.fought = note % 2 === 1; m.started = Math.floor(note / 2) % 2 === 1; m.told = Math.floor(note / 8) % 2 === 1; if (Math.floor(note / 4) % 2 === 1) cover(w, m, bearerOf(w));
  },
  aim(w) {
    const q = questOf(w), m = memo(w), a = w.actor(m.id), n = `(${q.done}/${q.need})`, mark = q.marks[q.done]; if (!a) return { text: textOf(w)?.goal ?? 'Bringt die Verlorenen ins Licht', at: w.map.spawn };
    if (m.last) return { text: textOf(w)?.then ?? 'Beschützt den Zug', at: a }; if (m.veil) return { text: 'Reißt das Tuch von der Laterne', at: a };
    if (m.docked) return { text: `Reißt das große Tuch herunter ${n}`, at: mark }; if (m.stop === 'far') return { text: `${nameOf(w)} wartet: Geht zur Laterne ${n}`, at: a }; if (m.stop === 'foe') return { text: `Vertreibt die Gegner aus dem Licht ${n}`, at: a };
    const room = markRooms(w)[q.done], text = `${textOf(w)?.goal ?? 'Bringt die Verlorenen ins Licht'} ${n}`; return room && w.mem.here === room.id ? { text, at: mark } : { text, rooms: room ? [room.id] : [] };
  },
});
QUEST_USE.dawn = {
  canUse: (w, i) => !!i.prompt && (i.data.veil ? !!memo(w).veil : memo(w).docked),
  use(w, i) {
    const m = memo(w), q = questOf(w), a = bearerOf(w); if (i.data.veil) { bare(w, m, a); return; }
    const last = q.done + 1 >= q.need, who = w.state.interactables.find((o) => o.kind === 'npc' && o.data.band && o.data.n === i.data.n); fx(w, i, 'cloth_torn', 'fire', 4); healOrb(w, i.x, i.z, 0.25); m.docked = m.fought = false; m.wait = w.rng.range(...PAUSE); m.aim = undefined;
    markDone(w, i.data.n, last ? {} : { boon: 'Er weiß seinen Namen wieder' }); if (who) join(w, who, i); if (!last) return;
    m.last = true; const r = markRooms(w)[i.data.n]!; w.emit({ type: 'shake', x: i.x, z: i.z, power: 0.5 });
    startFight(w, r.id, { kind: 'ambush', waves: [crew(w, r.depth, 0.85), crew(w, r.depth, 0.95, 1)], onWave: () => breather(w, r), onDone: () => { everyone(w, (p) => giveXp(w, p.id, 80)); finishQuest(w, i, r.id); } });
  },
};

/** Er steht auf und reiht sich ein */
function join(w: World, i: Interactable, at: { x: number; z: number }) { const p = w.freeSpot(at.x + 1, at.z + 1, 0.5); delete i.data.caged; i.data.freed = true; i.data.place = band(w).length - 1; i.x = p.x; i.z = p.z; }
/** Der Lichtkreis wandert mit dem Träger; `daylight` macht ihn für die Regel des Gebiets zu Tageslicht. */
function shine(w: World, m: Dawn, a: Actor) {
  const z = w.state.zones.find((o) => o.id === m.glow); if (m.veil) { if (z) w.state.zones = w.state.zones.filter((o) => o !== z); m.glow = 0; const v = thing(w, m.veil); if (v) { v.x = a.x; v.z = a.z; } return; }
  if (z) { z.x = a.x; z.z = a.z; } else m.glow = w.spawnZone({ look: 'dawn_lantern', element: 'fire', team: 'heroes', ownerId: 0, x: a.x, z: a.z, shape: { k: 'circle', r: GLOW }, life: 1e6, tags: ['mark', 'daylight'] }).id;
}
function cover(w: World, m: Dawn, a: Actor) { m.veil = w.addInteractable({ kind: 'quest', x: a.x, z: a.z, rot: a.facing, radius: 1.1, state: 0, prompt: 'Tuch wegreißen', hold: 0.8, roomId: -1, data: { n: -1, veil: true } }).id; }
function bare(w: World, m: Dawn, a: Actor) { w.state.interactables = w.state.interactables.filter((i) => i.id !== m.veil); m.veil = 0; m.wait = w.rng.range(...PAUSE); fx(w, a, 'cloth_torn', 'fire', 4); }
/** Diener werfen im Vorbeigehen ein Tuch über die Laterne und greifen im Dunkeln an. */
function smother(w: World, m: Dawn, a: Actor, dt: number) {
  if ((m.wait -= dt) > 0) return; const busy = w.state.actors.filter((e) => e.team === 'foes' && !e.dead && e.mem.alert && dist(e.x, e.z, a.x, a.z) < 22).length; if (busy > 3) { m.wait = 4; return; }
  cover(w, m, a); fx(w, a, 'cover_closed', 'shadow', 3); say(w, m.told ? 'Das Licht ist weg! Helft mir!' : 'Ein Tuch! Ich sehe nichts mehr, reißt es weg!', 'surprised'); if (!m.told) tell(w, 'Ein Diener hat ein Tuch über die Laterne geworfen. Reißt es weg, im Dunkeln sind die Verlorenen stärker!', 'bad'); m.told = true;
  stalk(w, a, 'veil_walker', Math.max(2, Math.round((2 + Math.ceil(w.players.length / 2)) * aid(w))), 9);
}
/** Am großen Tuch angekommen: Der Zug hält, und wer dort lauert, greift an. */
function arrive(w: World, m: Dawn, a: Actor) {
  const q = questOf(w), k = q.marks[q.done], r = markRooms(w)[q.done]; if (!k || !r || m.last || m.docked || !m.started || dist(a.x, a.z, k.x, k.z) > HALT) return; m.docked = true; if (m.fought) return; m.fought = true;
  startFight(w, r.id, { kind: 'ambush', waves: q.done + 1 >= q.need ? [crew(w, r.depth, 0.9)] : [crew(w, r.depth, 0.85), crew(w, r.depth, 0.8, q.done ? 1 : 0)], onWave: () => breather(w, r) });
}
const moving = (w: World) => { const m = memo(w); return m.started && !m.stop && !m.veil && !m.docked && !m.last && !questOf(w).complete; };
/** Von Raum zu Raum bis kurz vor das nächste Tuch. Steckt er fest, schließt er zu den Helden auf. */
function walk(w: World, a: Actor) {
  const m = memo(w), q = questOf(w), room = markRooms(w)[q.done], mark = q.marks[q.done]; if (!moving(w) || !room || !mark) return; const at = w.room(a.x, a.z); if (at >= 0) m.here = at;
  const hop = inRoom(room, a, 2) ? null : nextRoom(w, m.here, [room.id]), t = hop && hop.id !== room.id ? hop : mark, of = hop && hop.id !== room.id ? hop.id : -1 - q.done;
  if (m.aim?.of !== of) { const n = navOf(w); let p = w.freeSpot(t.x, t.z, 0.5); if (of < 0) for (let i = 0; i < 16; i++) { const c = { x: t.x + Math.sin(i * 0.393) * (HALT - 1.2), z: t.z + Math.cos(i * 0.393) * (HALT - 1.2) }, f = w.freeSpot(c.x, c.z, 0.5); if (dist(f.x, f.z, t.x, t.z) < HALT - 0.4 && n.pathLength(a.x, a.z, f.x, f.z, a.radius) < Infinity) { p = f; break; } } m.aim = { of, x: p.x, z: p.z }; }
  if (dist(a.x, a.z, m.aim.x, m.aim.z) < 1.4) { if (of >= 0) m.here = of; m.aim = undefined; return; }
  if (a.mem.wx === undefined || dist(a.x, a.z, a.mem.wx, a.mem.wz) > 2.5) { a.mem.wx = a.x; a.mem.wz = a.z; m.jam = 0; }
  if (m.jam > 4) { const p = w.players.find((o) => w.isAlive(o) && !o.mem.absent), f = p && w.freeSpot(p.x, p.z, 0.5, p); if (f) { a.x = a.px = f.x; a.z = a.pz = f.z; } m.jam = 0; m.aim = undefined; a.mem.navUntil = 0; return; }
  // Mit mehreren Helden im Licht geht es schneller voran
  const more = w.players.filter((p) => w.isAlive(p) && dist(p.x, p.z, a.x, a.z) < GLOW).length; m.jam += walkTo(w, a, m.aim.x, m.aim.z, Math.min(0.85, 0.55 + 0.1 * more)) ? 1 / 60 : 5 / 60;
}
/** Im Gänsemarsch auf der Spur des Trägers. Ohne Licht bleiben sie stehen. */
function follow(w: World, m: Dawn, a: Actor, dt: number) {
  const last = m.trail.at(-1); if (!last || dist(last.x, last.z, a.x, a.z) > 0.5) { m.trail.push({ x: a.x, z: a.z }); if (m.trail.length > 30) m.trail.shift(); } if (m.veil) return;
  band(w).forEach((i, k) => {
    const t = m.trail[Math.max(0, m.trail.length - 1 - (k + 1) * GAP)]!, d = dist(i.x, i.z, t.x, t.z); if (d < 0.35) return; if (d > 26) { i.x = t.x; i.z = t.z; return; }
    const v = Math.min(d, SPEED * (d > 6 ? 1.6 : 1) * dt); i.rot = Math.atan2(t.x - i.x, t.z - i.z); i.x += Math.sin(i.rot) * v; i.z += Math.cos(i.rot) * v;
  });
}
