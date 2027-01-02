/**
 * Morgenzug (Land im Morgen): Jemand aus der Zuflucht trägt eine Laterne voll Tageslicht durch das dunkle Tal. Er geht nur, solange ein Held in ihrem Licht steht und kein Gegner darin ist.
 * An drei Orten sitzt unter einem großen Tuch ein Verlorener, der sich nicht weiter traut, und an jedem ist vorher etwas anderes zu tun (`beats`): Solange dort gekämpft oder geschlichen wird, wartet
 * der Zug davor, danach kommt er von selbst nach. Tuch weg, der Verlorene nennt seinen Namen und geht mit, und mit jedem wird das Licht größer. Unterwegs werfen Albrechts Diener ein Tuch über
 * die Laterne; dann ist es dunkel, bis es jemand wegreißt. Zuletzt geht es mit allen in den letzten Raum. Verloren ist der Auftrag nur, wenn alle fallen.
 */
import { exact } from '../../core/exact';
import type { Actor, Interactable } from '../../contracts/sim';
import { dist } from '../../core/math';
import { navOf, walkTo } from '../../sim/ai/nav';
import { aid } from '../../sim/party';
import type { World } from '../../sim/World';
import { fightIn, giveXp, healOrb, startFight } from '../../sim/world/api';
import { nextRoom } from '../../sim/world/director';
import { inRoom } from '../../sim/world/encounters';
import { addQuest, endRoom, finishQuest, markDone, markRooms, markThing, questOf, tell, textOf } from '../../sim/world/quests';
import { beatAt } from '../../sim/world/quests/beats';
import { putMark } from '../../sim/world/quests/mark';
import { QUEST_USE } from '../../sim/world/quests/use';
import { everyone, fx, stalk } from '../events/kit';
import { breather, crew } from './crew';

/** Radius des Lichts, und so viel mehr mit jedem, der mitgeht */ export const GLOW = 6.5, MORE = 0.7; /** so nah am Tuch hält der Zug */ const HALT = 4.2; /** Abstand der Mitgehenden auf der Spur des Trägers */ const GAP = 4, SPEED = 5; /** Erst wenn der Träger so lange wartet, s, ruft der Auftrag die Helden zurück: Sonst flackert die Zeile, wenn jemand am Rand des Lichts läuft */ const LAG = 1.5;
/** Abstand zwischen zwei Überfällen mit dem Tuch, s; bis zum ersten; auf dem letzten Stück */ const PAUSE = [24, 34] as const, FIRST = 14, HOME = [13, 18] as const;
interface Dawn {
  /** Träger, sein Licht, das Tuch darüber */ id: number; glow: number; veil: number; /** Zeit bis zum nächsten Tuch */ wait: number; told: boolean;
  /** hält an einem Tuch; Orte ohne eigenen Ablauf, an denen der Kampf schon begonnen hat, als Bits; der letzte Kampf läuft */ docked: boolean; fought: number; last: boolean; started: boolean;
  /** Der Höhepunkt macht das Licht noch größer, m */ extra: number; /** was ihn aufhält */ stop: '' | 'far' | 'foe'; /** so lange wartet er schon, s */ lag: number; here: number; aim?: { of: number; x: number; z: number }; /** Gehzeit ohne Fortschritt, s */ jam: number; trail: { x: number; z: number }[];
}
const memo = (w: World): Dawn => (w.mem.dawn ??= { id: 0, glow: 0, veil: 0, wait: FIRST, told: false, docked: false, fought: 0, last: false, started: false, extra: 0, stop: '', lag: 0, here: w.map.rooms.find((r) => r.type === 'start')!.id, jam: 0, trail: [] });
const NAME: Record<string, string> = { brannoc: 'Brannoc', maera: 'Maera' };
const bearerId = (w: World) => textOf(w)?.mark?.npc ?? 'maera', nameOf = (w: World) => NAME[bearerId(w)] ?? 'Der Träger';
export const bearerOf = (w: World): Actor | null => w.actor(memo(w).id) ?? null;
const thing = (w: World, id: number) => (id ? w.state.interactables.find((i) => i.id === id) : undefined);
/** Wer schon mitgeht */ export const band = (w: World): Interactable[] => w.state.interactables.filter((i) => i.kind === 'npc' && i.data.band && i.data.freed);
export const glowOf = (w: World): number => GLOW + MORE * band(w).length + memo(w).extra;
/** Letzter Weg oder letzter Kampf? Und so viel größer wird das Licht dabei */ export const lastLeg = (w: World): boolean => home(w) && !questOf(w).complete; export const brighten = (w: World, by: number, most: number) => { const m = memo(w); m.extra = Math.min(most, m.extra + by); };
const say = (w: World, text: string, tone: 'happy' | 'surprised' | 'hurt' | 'neutral') => { const a = bearerOf(w); if (a) w.emit({ type: 'bark', actorId: a.id, text, voice: bearerId(w), tone }); };
const home = (w: World): boolean => { const q = questOf(w); return q.done >= q.need; };
/** Ruhe bis zum nächsten Tuch */ const rest = (w: World, late: boolean) => { const [a, b] = late ? HOME : PAUSE; return w.rng.range(a, b); };
/** Der nächste Ort: ein Halt oder zuletzt der Raum, in dem alles endet */
const goalRoom = (w: World) => (home(w) ? endRoom(w) : markRooms(w)[questOf(w).done]);
/** Hier wird noch gekämpft oder geschlichen: Der Zug wartet am Rand. Wo nur Licht hilft, geht er mit hinein. */
const busy = (w: World): 'out' | 'in' | '' => { const b = home(w) ? null : beatAt(w, questOf(w).done); return b?.phase === 'run' ? (b.id === 'lull' ? 'in' : 'out') : ''; };

/** Stellt den Träger auf. Er ist kein Schützling: Niemand kann ihm etwas tun, nur sein Licht lässt sich verhängen. */
function raise(w: World, at: { x: number; z: number }) { const m = memo(w), p = w.freeSpot(at.x, at.z, 0.5), a = w.spawnSummon('ward_guest', w.players[0]!, p.x, p.z); a.ownerId = 0; a.name = nameOf(w); a.npc = bearerId(w); a.stats.power = 0; a.maxPoise = a.poise = 1e6; a.mem.walk = walk; m.id = a.id; }

addQuest('dawn', {
  place(s, _m, n) { s.paint(2.6, 1, 0.6); putMark(s, { look: 'cloth_line', prompt: '', hold: 1.2, open: true }, n).data.dusk = true; },
  setup(w) { // Wer hinter dem Tuch sitzt, ist von Anfang an da; man sieht ihn erst, wenn es fällt
    const who = textOf(w)?.band ?? []; for (const i of [...w.state.interactables]) if (i.kind === 'quest') { i.roomId = -1; w.addInteractable({ kind: 'npc', x: i.x - exact.sin(i.rot) * 0.55, z: i.z - exact.cos(i.rot) * 0.55, rot: i.rot, radius: 0.5, state: 0, prompt: '', hold: 0, roomId: -1, data: { npc: who[i.data.n] ?? 'lost_soul', n: i.data.n, caged: true, band: true } }); }
  },
  update(w, dt) {
    const q = questOf(w), m = memo(w), o = w.map.spawn; if (!w.players.length) return;
    if (!m.id) raise(w, { x: o.x + exact.sin(o.facing) * 2.6, z: o.z + exact.cos(o.facing) * 2.6 }); const a = bearerOf(w); if (!a) return;
    // Wer schon beim letzten Versuch mitging, ist gleich dabei
    for (const i of w.state.interactables) if (i.kind === 'npc' && i.data.caged && i.data.band && q.marks[i.data.n]?.done) join(w, i, a);
    w.status(a, 'invulnerable', 2); shine(w, m, a); follow(w, m, a, dt);
    if (q.complete) { m.stop = ''; for (const i of band(w)) i.state = 1; return; }
    const r = glowOf(w), near = w.players.some((p) => w.isAlive(p) && !p.mem.absent && dist(p.x, p.z, a.x, a.z) < r - (m.stop === 'far' ? 1.2 : 0) /* am Rand soll er nicht bei jedem Schritt neu anhalten */), foe = w.nearest(a.x, a.z, r - 0.5, (e) => e.team === 'foes' && !e.dead && !!e.mem.alert);
    m.stop = foe ? 'foe' : near ? '' : 'far'; m.lag = m.stop === 'far' ? m.lag + dt : 0; if (near && !m.started) { m.started = true; say(w, 'Ich gehe voran. Bleibt im Licht!', 'happy'); }
    if (moving(w) && !busy(w)) smother(w, m, a, dt); arrive(w, m, a);
    for (let n = 0; n < q.need; n++) { const i = markThing(w, n); if (!i || q.marks[n]!.done || i.data.touch /* Knopf des Ablaufs */) continue; const text = n === q.done && m.docked && !m.veil && !fightIn(w, markRooms(w)[n]!.id) ? 'Tuch herunterreißen' : ''; if (i.prompt !== text) i.prompt = text; }
  },
  finale: (w) => memo(w).last, tail: true,
  // Umzug: schon aufgebrochen · Tuch über der Laterne · Hinweis gegeben · begonnene Kämpfe an Orten ohne Ablauf
  note(w) { const m = memo(w); return Number(m.started) + 2 * Number(!!m.veil) + 4 * Number(m.told) + 8 * m.fought; },
  moved(w) { const q = questOf(w), a = bearerOf(w); return a && memo(w).started && q.done < q.need ? [{ n: q.done, x: Math.round(a.x * 100) / 100, z: Math.round(a.z * 100) / 100 }] : []; },
  resume(w, hero, note, moved) {
    const m = memo(w), q = questOf(w), at = moved.find((o) => o.n === q.done) ?? w.freeSpot(hero.x, hero.z, 0.5, hero); raise(w, at); const here = w.room(at.x, at.z); if (here >= 0) m.here = here; else m.here = markRooms(w)[Math.min(q.done, q.need) - 1]?.id ?? m.here;
    m.started = note % 2 === 1; m.told = Math.floor(note / 4) % 2 === 1; m.fought = Math.floor(note / 8) % 8; if (Math.floor(note / 2) % 2 === 1) cover(w, m, bearerOf(w)!);
  },
  aim(w) {
    const q = questOf(w), m = memo(w), a = bearerOf(w), n = `(${q.done}/${q.need})`, goal = textOf(w)?.goal ?? 'Bringt die Verlorenen ins Licht'; if (!a) return { text: goal, at: w.map.spawn };
    if (m.last) return { text: textOf(w)?.then ?? 'Beschützt den Zug', at: a }; if (m.veil) return { text: 'Reißt das Tuch von der Laterne', at: a };
    if (m.docked) return fightIn(w, markRooms(w)[q.done]!.id) ? { text: 'Beschützt den Zug', at: a } : { text: `Reißt das große Tuch herunter ${n}`, at: q.marks[q.done] };
    if (!home(w) && beatAt(w, q.done)?.phase === 'done') return { text: `${nameOf(w)} kommt nach. Bleibt im Licht ${n}`, at: a };
    if (m.stop === 'far' && m.lag > LAG) return { text: home(w) ? `${nameOf(w)} wartet: Geht zur Laterne` : `${nameOf(w)} wartet: Geht zur Laterne ${n}`, at: a }; if (m.stop === 'foe') return { text: 'Vertreibt die Gegner aus dem Licht', at: a };
    if (home(w)) return { text: textOf(w)?.then ?? 'Bringt alle ans Ziel', rooms: [endRoom(w).id] };
    const room = goalRoom(w), text = `${goal} ${n}`; return room && w.mem.here === room.id ? { text, at: q.marks[q.done] } : { text, rooms: room ? [room.id] : [] };
  },
});
QUEST_USE.dawn = {
  canUse: (w, i) => !!i.prompt && (i.data.veil ? !!memo(w).veil : memo(w).docked),
  use(w, i) {
    const m = memo(w), q = questOf(w), a = bearerOf(w); if (!a) return; if (i.data.veil) { bare(w, m, a); return; }
    const last = q.done + 1 >= q.need, who = w.state.interactables.find((o) => o.kind === 'npc' && o.data.band && o.data.n === i.data.n); fx(w, i, 'cloth_torn', 'fire', 4); healOrb(w, i.x, i.z, 0.25); m.docked = false; m.wait = rest(w, last); m.aim = undefined;
    markDone(w, i.data.n, last ? {} : { boon: 'Ein Name ist wieder da' }); if (who) join(w, who, i);
  },
};

/** Er steht auf und reiht sich ein */
function join(w: World, i: Interactable, at: { x: number; z: number }) { const p = w.freeSpot(at.x + 1, at.z + 1, 0.5), place = band(w).length; delete i.data.caged; i.data.freed = true; i.data.place = place; i.x = p.x; i.z = p.z; }
/** Der Lichtkreis wandert mit dem Träger; `daylight` macht ihn für die Regel des Gebiets zu Tageslicht. */
function shine(w: World, m: Dawn, a: Actor) {
  const z = w.state.zones.find((o) => o.id === m.glow), r = glowOf(w); if (m.veil) { if (z) w.state.zones = w.state.zones.filter((o) => o !== z); m.glow = 0; const v = thing(w, m.veil); if (v) { v.x = a.x; v.z = a.z; } return; }
  if (z) { z.x = a.x; z.z = a.z; if (z.shape.k === 'circle' && z.shape.r !== r) z.shape = { k: 'circle', r }; } else m.glow = w.spawnZone({ look: 'dawn_lantern', element: 'fire', team: 'heroes', ownerId: 0, x: a.x, z: a.z, shape: { k: 'circle', r }, life: 1e6, tags: ['mark', 'daylight'] }).id;
}
function cover(w: World, m: Dawn, a: Actor) { m.veil = w.addInteractable({ kind: 'quest', x: a.x, z: a.z, rot: a.facing, radius: 1.1, state: 0, prompt: 'Tuch wegreißen', hold: 0.8, roomId: -1, data: { n: -1, veil: true } }).id; }
function bare(w: World, m: Dawn, a: Actor) { w.state.interactables = w.state.interactables.filter((i) => i.id !== m.veil); m.veil = 0; m.wait = rest(w, home(w)); fx(w, a, 'cloth_torn', 'fire', 4); }
/** Diener werfen im Vorbeigehen ein Tuch über die Laterne und greifen im Dunkeln an. */
function smother(w: World, m: Dawn, a: Actor, dt: number) {
  if ((m.wait -= dt) > 0) return; const near = w.state.actors.filter((e) => e.team === 'foes' && !e.dead && e.mem.alert && dist(e.x, e.z, a.x, a.z) < 22).length; if (near > 3) { m.wait = 4; return; }
  cover(w, m, a); fx(w, a, 'cover_closed', 'shadow', 3); say(w, m.told ? 'Das Licht ist weg! Helft mir!' : 'Ein Tuch! Ich sehe nichts mehr, reißt es weg!', 'surprised'); if (!m.told) tell(w, 'Ein Diener hat ein Tuch über die Laterne geworfen. Reißt es weg, im Dunkeln sind die Verlorenen stärker!', 'bad'); m.told = true;
  stalk(w, a, 'veil_walker', Math.max(2, Math.round((2 + Math.ceil(w.players.length / 2)) * aid(w))), 9);
}
/** Am großen Tuch angekommen, hält der Zug. Hat der Ort keinen eigenen Ablauf, greift jetzt an, wer dort lauert. Im letzten Raum kommt der letzte Angriff. */
function arrive(w: World, m: Dawn, a: Actor) {
  const q = questOf(w), r = goalRoom(w); if (!r || m.last || m.docked || !m.started) return;
  if (home(w)) {
    if (dist(a.x, a.z, r.x, r.z) > 3.4 || !w.players.some((p) => w.isAlive(p) && inRoom(r, p))) return; m.last = true; w.emit({ type: 'shake', x: r.x, z: r.z, power: 0.5 });
    startFight(w, r.id, { kind: 'ambush', waves: [crew(w, r.depth, 0.85), crew(w, r.depth, 0.95, 1)], onWave: () => breather(w, r), onDone: () => { everyone(w, (p) => giveXp(w, p.id, 80)); finishQuest(w, r, r.id); } }); return;
  }
  const k = q.marks[q.done]!; if (busy(w) || dist(a.x, a.z, k.x, k.z) > HALT) return; m.docked = true; const bit = 1 << q.done; if (beatAt(w, q.done) || m.fought & bit) return; m.fought |= bit;
  startFight(w, r.id, { kind: 'ambush', waves: [crew(w, r.depth, 0.85), crew(w, r.depth, 0.8, q.done ? 1 : 0)], onWave: () => breather(w, r) });
}
const moving = (w: World) => { const m = memo(w); return m.started && !m.stop && !m.veil && !m.docked && !m.last && !questOf(w).complete; };
/** Von Raum zu Raum bis kurz vor das nächste Tuch. Steckt er fest, schließt er zu den Helden auf. */
function walk(w: World, a: Actor) {
  const m = memo(w), q = questOf(w), room = goalRoom(w); if (!moving(w) || !room) return; const at = w.room(a.x, a.z), wait = busy(w); if (at >= 0) m.here = at; if (wait === 'out' && dist(a.x, a.z, room.x, room.z) < room.r + 2.5) return;
  const mark = home(w) || wait === 'in' ? room : q.marks[q.done]!, near = home(w) || wait === 'in' ? 2.4 : HALT - 1.2, hop = inRoom(room, a, 2) ? null : nextRoom(w, m.here, [room.id]), via = hop && hop.id !== room.id ? hop : null, t = via ?? mark, of = via ? via.id : -1 - q.done - (wait === 'in' ? 10 : 0);
  if (m.aim?.of !== of) {
    const n = navOf(w); let p = w.freeSpot(t.x, t.z, 0.5);
    if (!via && t !== room) for (let i = 0; i < 16; i++) { const f = w.freeSpot(t.x + exact.sin(i * 0.393) * near, t.z + exact.cos(i * 0.393) * near, 0.5); if (dist(f.x, f.z, t.x, t.z) < HALT - 0.4 && n.pathLength(a.x, a.z, f.x, f.z, a.radius) < Infinity) { p = f; break; } }
    m.aim = { of, x: p.x, z: p.z };
  }
  if (dist(a.x, a.z, m.aim.x, m.aim.z) < 1.4) { if (via) m.here = of; if (wait !== 'in') m.aim = undefined; return; }
  if (a.mem.wx === undefined || dist(a.x, a.z, a.mem.wx, a.mem.wz) > 2.5) { a.mem.wx = a.x; a.mem.wz = a.z; m.jam = 0; }
  if (m.jam > 4) { const p = w.players.find((o) => w.isAlive(o) && !o.mem.absent), f = p && w.freeSpot(p.x, p.z, 0.5, p); if (f) { a.x = a.px = f.x; a.z = a.pz = f.z; } m.jam = 0; m.aim = undefined; a.mem.navUntil = 0; return; }
  // Mit mehreren Helden im Licht geht es schneller voran
  const more = w.players.filter((p) => w.isAlive(p) && dist(p.x, p.z, a.x, a.z) < glowOf(w)).length; m.jam += walkTo(w, a, m.aim.x, m.aim.z, Math.min(0.9, 0.6 + 0.1 * more)) ? 1 / 60 : 5 / 60;
}
/** Im Gänsemarsch auf der Spur des Trägers. Ohne Licht bleiben sie stehen. */
function follow(w: World, m: Dawn, a: Actor, dt: number) {
  const last = m.trail.at(-1); if (!last || dist(last.x, last.z, a.x, a.z) > 0.5) { m.trail.push({ x: a.x, z: a.z }); if (m.trail.length > 30) m.trail.shift(); } if (m.veil) return;
  band(w).forEach((i, k) => {
    const t = m.trail[Math.max(0, m.trail.length - 1 - (k + 1) * GAP)]!, d = dist(i.x, i.z, t.x, t.z); if (d < 0.35) return; if (d > 26) { i.x = t.x; i.z = t.z; return; }
    const v = Math.min(d, SPEED * (d > 6 ? 1.6 : 1) * dt); i.rot = exact.atan2(t.x - i.x, t.z - i.z); i.x += exact.sin(i.rot) * v; i.z += exact.cos(i.rot) * v;
  });
}
