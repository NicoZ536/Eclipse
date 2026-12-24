/**
 * Geleit: Jemand aus dem Hof muss drei Orte aufsuchen und danach zum Portal. Er geht mit, solange ein Held in seiner Nähe ist, wartet bei Gefahr und ruft um Hilfe.
 * An jedem Ort hat er etwas zu tun, und genau dann greifen Gegner an. Auf dem letzten Weg lauert noch ein Rudel.
 */
import type { Actor, Tone } from '../../contracts/sim';
import { dist } from '../../core/math';
import { navOf, walkTo } from '../../sim/ai/nav';
import { isFree } from '../../sim/movement';
import type { World } from '../../sim/World';
import { fightIn, giveXp, startFight } from '../../sim/world/api';
import { nextRoom } from '../../sim/world/director';
import { inRoom } from '../../sim/world/encounters';
import { addQuest, endRoom, finishQuest, markDone, markRooms, openExit, questOf, tell, textOf } from '../../sim/world/quests';
import { beatAt, beatOver } from '../../sim/world/quests/beats';
import { putMark } from '../../sim/world/quests/map';
import { QUEST_USE } from '../../sim/world/quests/use';
import { crew } from './crew';
import { everyone, stalk } from '../events/kit';
import { SPARE, helpUp, lure, mend, raiseWard, tendWard, wardOf, type Ward } from './ward';

/** Er geht nur, wenn ein Held so nah ist */ const NEAR = 11; /** Gegner in diesem Umkreis halten ihn auf */ const FEAR = 12; /** Zeit für seine Aufgabe am Ziel in s */ const TASK = 16; /** nach so vielen vergeblichen Stellen am Ziel arbeitet er, wo er steht */ const TRIES = 4;
interface Escort extends Ward { /** Ziel, zu dem er geht */ leg: number; /** laufende Aufgabe am Ziel in s, -1 = unterwegs */ task: number; fought: boolean; alone: number; said: number; /** Der Pfeil zeigt zu ihm, bis wieder jemand bei ihm ist */ lost: boolean; ambush: number; /** zuletzt betretener Raum */ here: number; /** Haltepunkt am nächsten Ziel (`of`) */ stop?: { of: string; x: number; z: number }; /** Gehzeit ohne Fortschritt, s */ jam: number; /** Stellen am Ziel `at`, an die er nicht herankam */ shun: { at: string; list: { x: number; z: number }[] } }
const memo = (w: World): Escort => (w.mem.escort ??= { id: 0, help: 0, spare: SPARE, share: 1, leg: 0, task: -1, fought: false, alone: 0, said: -99, lost: false, ambush: 0, jam: 0, shun: { at: '', list: [] }, here: w.map.rooms.find((r) => r.type === 'start')!.id });
const npcOf = (w: World) => textOf(w)?.mark?.npc ?? 'woodcutter';
const NAME: Record<string, string> = { woodcutter: 'Der Holzfäller', maera: 'Maera', ysolde: 'Ysolde', brannoc: 'Brannoc', corvin: 'Corvin', talla: 'Talla', veyra: 'Reesa', merchant: 'Der Händler', lost_soul: 'Die Seele' };
const look = (w: World) => { const n = NAME[npcOf(w)] ?? 'Euer Schützling'; return { def: 'ward_guest' as const, name: n, npc: npcOf(w), hp: 3, prompt: 'Aufhelfen', fell: `${n} ist gestürzt. Helft auf!`, lost: `${n} ist zu oft gestürzt. Der Auftrag ist gescheitert.` }; };
/** kurzer Ruf, höchstens alle paar Sekunden */
function call(w: World, m: Escort, a: Actor, text: string, gap = 9, tone: Tone = 'hurt') { if (w.state.time - m.said < gap) return; m.said = w.state.time; w.emit({ type: 'bark', actorId: a.id, text, voice: npcOf(w), tone }); }

addQuest('escort', {
  place(s, mark, n) { putMark(s, { look: 'rune_stone', ...mark, prompt: '' }, n).data.goal = true; s.put('candles', -1.6, 0.6); },
  setup(w) { const m = memo(w); m.leg = 0; },
  update(w, dt) {
    const q = questOf(w), m = memo(w), l = look(w); if (q.complete || !w.players.length) return;
    if (!m.id) { const s = w.map.spawn, p = w.freeSpot(s.x + Math.sin(s.facing) * 2.4, s.z + Math.cos(s.facing) * 2.4, 0.5, s), a = raiseWard(w, m, l, p.x, p.z); a.mem.walk = walk; }
    while (q.marks[m.leg]?.done) m.leg++;
    const a = tendWard(w, m, l); if (!a) return; if (!a.mem.walk) a.mem.walk = walk; if (a.hp < a.stats.maxHp * 0.45) call(w, m, a, 'Helft mir!');
    const rooms = markRooms(w), r = rooms[m.leg], end = endRoom(w);
    if (m.task >= 0) { // an der Arbeit
      m.task += dt; if (m.task < TASK || !r || fightIn(w, r.id) || !beatOver(w, m.leg)) return;
      const last = q.done + 1 >= q.need; m.task = -1; m.fought = false; mend(w, a, 0.6); markDone(w, m.leg, last ? {} : { boon: 'Dank fürs Geleit' }); if (last) openExit(w, end.x, end.z, end.id); return;
    }
    if (r) { const t = q.marks[m.leg]!; if ((dist(a.x, a.z, t.x, t.z) < 3 + (m.shun.at === at(t) ? m.shun.list.length : 0) || (m.stop?.of === at(t) && dist(a.x, a.z, m.stop.x, m.stop.z) < 1.4)) && w.players.some((p) => w.isAlive(p) && inRoom(r, p))) {
      m.task = 0; if (m.fought) return; m.fought = true; call(w, m, a, 'Ich brauche einen Moment. Haltet sie mir vom Leib!', 0, 'surprised'); if (beatAt(w, m.leg)) return;
      startFight(w, r.id, { kind: 'ambush', waves: [0.8, 0.75, 0.7].map((k, i) => crew(w, r.depth, k, m.leg > 1 && i === 2 ? 1 : 0)), onSpawn: (_w, e, k) => lure(e, m, k) });
    } return; }
    // Rückweg: einmal greift noch ein Rudel an
    const home = dist(a.x, a.z, end.x, end.z); if (!m.ambush && home > 16 && home < 60) { m.ambush = 1; for (const [k, id] of stalk(w, a, 'shadeling', 4 + w.players.length * 2, 8).entries()) lure(w.actor(id)!, m, k); tell(w, 'Sie wollen euch nicht gehen lassen!', 'bad'); }
    if (home < end.r - 2 && w.players.some((p) => w.isAlive(p) && inRoom(end, p))) { everyone(w, (p) => giveXp(w, p.id, 70)); finishQuest(w, end, end.id); }
  },
  // Umzug: Er schließt zu dem Helden auf, der die Mission mitbringt. Merker = Reserve · Überfall auf dem Rückweg · Leben in Zehnteln
  note(w) { const m = memo(w), a = wardOf(w, m); return m.spare + 3 * m.ambush + 6 * (a ? Math.max(1, Math.round((a.hp / a.stats.maxHp) * 10)) : 5); },
  resume(w, hero, note) {
    const q = questOf(w), m = memo(w), end = endRoom(w), p = w.freeSpot(hero.x + Math.sin(hero.facing) * 1.6, hero.z + Math.cos(hero.facing) * 1.6, 0.5, hero); m.spare = Math.min(SPARE, note % 3); m.ambush = Math.floor(note / 3) % 2; const here = w.room(hero.x, hero.z); if (here >= 0) m.here = here;
    raiseWard(w, m, look(w), p.x, p.z, Math.min(1, Math.max(1, Math.floor(note / 6)) / 10)).mem.walk = walk; if (q.done >= q.need) openExit(w, end.x, end.z, end.id);
  },
  aim(w) {
    const q = questOf(w), m = memo(w), a = wardOf(w, m), n = look(w).name, state = q.guard ? ` · ${n} ${Math.round(q.guard.share * 100)} %` : '', help = m.help && w.state.interactables.find((i) => i.id === m.help); if (help) return { text: `${n} braucht Hilfe`, at: help };
    if (a && m.task >= 0) return { text: `Beschützt ${n.replace(/^Der /, 'den ').replace(/^Die /, 'die ')}${state}`, at: a };
    if (a) m.lost = !w.players.some((p) => w.isAlive(p) && dist(p.x, p.z, a.x, a.z) <= (m.lost ? 5 : NEAR)); /* dieselbe Grenze wie in `walk`: Wartet er, zeigt der Pfeil auch zu ihm */ if (a && m.lost) return { text: `${n} wartet auf euch${state}`, at: a };
    return q.done < q.need ? { text: `${textOf(w)?.goal ?? 'Bringt euren Schützling ans Ziel'} (${q.done}/${q.need})${state}`, rooms: [markRooms(w)[m.leg]?.id ?? endRoom(w).id] } : { text: `${textOf(w)?.then ?? 'Geht gemeinsam zum Portal'}${state}`, rooms: [endRoom(w).id] };
  },
});
QUEST_USE.escort = { canUse: (_w, i) => !!i.data.help, use(w, i) { const m = memo(w), a = helpUp(w, m, look(w), i); a.mem.walk = walk; call(w, m, a, 'Danke. Weiter!', 0, 'happy'); } };

const at = (t: { x: number; z: number }) => `${t.x},${t.z}`;
/** Nächster freier Fleck am Ziel, zu dem auch ein Weg führt: Zwischen Requisiten gibt es freie, aber umstellte Stellen. */
function stopAt(w: World, m: Escort, a: Actor, t: { x: number; z: number }) {
  if (m.stop?.of === at(t)) return m.stop; const n = navOf(w), ok = (x: number, z: number) => isFree(w, x, z, 0.5) && !(m.shun.at === at(t) && m.shun.list.some((o) => dist(o.x, o.z, x, z) < 1.2)) && n.pathLength(x, z, a.x, a.z, a.radius) < Infinity && n.pathLength(a.x, a.z, x, z, a.radius) < Infinity /* erst die billige Probe; sie rückt den Startpunkt aus Nischen heraus, darum zählt die wirkliche Laufrichtung */, p = { x: t.x, z: t.z };
  if (ok(t.x, t.z)) return (m.stop = { of: at(t), ...p });
  for (let d = 0.7; d < 9; d += 0.7) for (let i = 0; i < 12; i++) { const an = (i / 12) * Math.PI * 2 + d, x = t.x + Math.sin(an) * d, z = t.z + Math.cos(an) * d; if (ok(x, z)) return (m.stop = { of: at(t), x, z }); }
  return { of: '', ...p };
}
/** Weg von Raum zu Raum, das letzte Stück bis zum Ziel. Kommt er nicht vom Fleck, schließt er zu den Helden auf. */
function walk(w: World, a: Actor) {
  const m = memo(w), q = questOf(w); if (m.task >= 0 || q.complete) return; const now = w.state.tick / 60, near = w.players.filter((p) => w.isAlive(p) && !p.mem.absent).sort((x, y) => dist(x.x, x.z, a.x, a.z) - dist(y.x, y.z, a.x, a.z))[0];
  const foe = w.nearest(a.x, a.z, FEAR, (e) => e.team === 'foes' && !e.dead && !!e.mem.alert); if (foe) { a.intent.face = Math.atan2(foe.x - a.x, foe.z - a.z); if (near && dist(near.x, near.z, a.x, a.z) > 4 && dist(foe.x, foe.z, a.x, a.z) < 5) walkTo(w, a, near.x, near.z, 1, near.id); return; }
  if (!near || dist(near.x, near.z, a.x, a.z) > NEAR) { if ((m.alone += 1 / 60) > 5) { m.alone = 0; call(w, m, a, 'Wartet auf mich!', 9, 'surprised'); } return; } m.alone = 0;
  const room = markRooms(w)[m.leg] ?? endRoom(w), here = w.room(a.x, a.z); if (here >= 0) m.here = here; const mark = q.marks[m.leg], inside = inRoom(room, a, 2), hop = inside ? null : nextRoom(w, m.here, [room.id]), t = !hop || hop.id === room.id ? (mark && m.leg < q.need ? mark : room) : hop;
  const stop = stopAt(w, m, a, t); if (dist(a.x, a.z, stop.x, stop.z) < 1.4) { if (hop && hop.id !== room.id) m.here = hop.id; else return; }
  // Steckt er fest, schließt er zu den Helden auf. Es zählt nur Gehzeit ohne echten Fortschritt; wer in einer Engstelle zappelt, kommt nicht voran.
  if (a.mem.wx === undefined || dist(a.x, a.z, a.mem.wx, a.mem.wz) > 2.5) { a.mem.wx = a.x; a.mem.wz = a.z; m.jam = 0; }
  if (m.jam > 4) { if (m.shun.at !== at(t)) m.shun = { at: at(t), list: [] }; m.shun.list.push({ x: stop.x, z: stop.z }); m.stop = undefined;
    if (inside && m.shun.list.length >= TRIES) { m.stop = { of: at(t), x: a.x, z: a.z }; m.jam = 0; return; } // von Requisiten umstellt: zur Not arbeitet er, wo er steht
    const p = w.freeSpot(near.x, near.z, 0.5, near); a.x = a.px = p.x; a.z = a.pz = p.z; m.jam = 0; a.mem.navUntil = 0; return; }
  m.jam += walkTo(w, a, stop.x, stop.z, 1) ? 1 / 60 : 5 / 60;
}
