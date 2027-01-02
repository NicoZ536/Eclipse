/**
 * Der Glocke nach (Unterstadt): Blinde Leute folgen einer Handglocke. Wer sie trägt, läutet beim Laufen; schleicht er oder bleibt stehen, ist sie still, und die Leute warten.
 * Die Gegner hören sie genauso, eine große Glocke an der Wand lenkt sie ab. An drei Orten sitzen weitere Leute, und an jedem ist vorher etwas anderes zu tun (`beats`): Solange dort gekämpft
 * oder geschlichen wird, bleibt die Schlange davor stehen; ist die Luft rein, kommt sie von selbst nach. Danach geht es mit allen nach vorn bis zum letzten Raum.
 * Wer stürzt, lässt sich immer wieder aufrichten: Verloren ist der Auftrag nur, wenn alle Helden fallen.
 */
import { exact } from '../../core/exact';
import type { Actor, Interactable } from '../../contracts/sim';
import { dist, hypot } from '../../core/math';
import { walkTo } from '../../sim/ai/nav';
import { Regions } from '../../sim/registry';
import type { World } from '../../sim/World';
import { aid } from '../../sim/party';
import { fightIn, giveXp, healOrb, startFight } from '../../sim/world/api';
import { inRoom } from '../../sim/world/encounters';
import { isBlind, noiseAt } from '../../sim/world/noise';
import { addQuest, endRoom, finishQuest, markDone, markRooms, markThing, questOf, tell, textOf } from '../../sim/world/quests';
import { beatAt } from '../../sim/world/quests/beats';
import { putMark } from '../../sim/world/quests/mark';
import { QUEST_USE } from '../../sim/world/quests/use';
import { everyone, fx, stalk } from '../events/kit';
import { breather, crew } from './crew';
import { SPARE, helpUp, lure, mend, raiseWard, tendWard, wardOf, type Ward } from './ward';

/** So oft klingt sie beim Laufen, s; so schnell muss man dafür sein, m/s */ const BEAT = 0.75, PACE = 2.4;
/** So weit hören sie die Leute, so weit die Gegner, m */ const EAR = 20, DIN = 12;
/** So dicht schließen sie auf; so nah am Ziel gelten sie als angekommen, m */ const CLOSE = 2.3, DOCK = 7;
/** Abstand in der Schlange; ein wacher Gegner so nah, und sie bleiben stehen, m */ const LINK = 1.25, FEAR = 5.5;
/** So lange muss sie schweigen, bevor sie ein anderer übernehmen kann, s */ const HAND = 1.5;
/** Rudel, die der Klang anlockt: Abstand unterwegs und auf dem letzten Weg, s; wie viele höchstens zugleich */ const PACK = 24, HOME = 13, HUNTERS = 5;
/** Wer an welchem Ort wartet */ const FOLK = [['woodcutter', 'woodcutter'], ['woodcutter', 'kid_cellar'], ['woodcutter', 'woodcutter']] as const;

interface Bell extends Ward {
  bell: number; /** wer sie trägt, 0 = niemand */ by: number; /** letzter Klang: Zeit und Ort */ rang: number; at: { x: number; z: number };
  /** Zeit bis zum nächsten Klang, bis zum nächsten Rudel */ beat: number; pack: number; hunters: number[];
  /** an diesem Ort angekommen, -1 = unterwegs */ dock: number; /** Orte ohne eigenen Ablauf, an denen der Kampf schon begonnen hat, als Bits */ fought: number;
  /** Spur, auf der die Schlange geht */ trail: { x: number; z: number }[]; /** Gehzeit ohne Fortschritt, s */ jam: number; said: number; told: boolean; lost: boolean; started: boolean;
}
const memo = (w: World): Bell => (w.mem.bell ??= { id: 0, help: 0, spare: SPARE, share: 1, bell: 0, by: 0, rang: -99, at: { x: 0, z: 0 }, beat: 0, pack: 9, hunters: [], dock: -1, fought: 0, trail: [], jam: 0, said: -99, told: false, lost: false, started: false });
const LOOK = { def: 'ward_guest' as const, name: 'Die Leute', npc: 'woodcutter_cellar', hp: 3, prompt: 'Aufhelfen', fell: 'Einer ist gestürzt, und alle bleiben stehen. Helft ihm auf!', lost: '' };
const bellOf = (w: World): Interactable => w.state.interactables.find((i) => i.id === memo(w).bell)!;
const line = (w: World): Interactable[] => w.state.interactables.filter((i) => i.kind === 'npc' && i.data.freed && i.data.g !== undefined);
const fit = (w: World, a: Actor | null): a is Actor => !!a && w.isAlive(a) && !a.mem.absent;
const say = (w: World, m: Bell, a: Actor, text: string, gap = 10) => { if (w.state.time - m.said < gap) return; m.said = w.state.time; w.emit({ type: 'bark', actorId: a.id, text, voice: 'woodcutter', tone: 'surprised' }); };
/** Ort, an dem noch gekämpft oder geschlichen wird: Davor bleibt die Schlange stehen */
const busyAt = (w: World): number => questOf(w).marks.findIndex((k, n) => !k.done && beatAt(w, n)?.phase === 'run');
/** Ort, an dem die Luft rein ist und jemand auf die Leute wartet */
const clearAt = (w: World): number => { const rooms = markRooms(w); return questOf(w).marks.findIndex((k, n) => !k.done && beatAt(w, n)?.phase === 'done' && w.players.some((p) => fit(w, p) && inRoom(rooms[n]!, p, 1))); };

addQuest('bell', {
  place(s, mark, n) { putMark(s, { look: 'candle_wall', hold: 1.2, lit: true, ...mark, prompt: '' }, n).data.goal = true; },
  setup(w) {
    const m = memo(w), o = w.map.spawn, p = w.freeSpot(o.x + exact.sin(o.facing) * 2.2, o.z + exact.cos(o.facing) * 2.2, 0.5, o); m.at = { x: p.x, z: p.z };
    m.bell = w.addInteractable({ kind: 'quest', x: p.x, z: p.z, rot: o.facing, radius: 1.1, state: 0, prompt: '', hold: 0.3, roomId: -1, data: { n: -1, look: 'handbell', bell: true, holder: 0 } }).id;
    for (let n = 0; n < questOf(w).need; n++) {
      const i = markThing(w, n); if (!i) continue; i.roomId = -1; const sin = exact.sin(i.rot), cos = exact.cos(i.rot);
      FOLK[n % 3]!.forEach((npc, k) => { // vor der Kerzenwand, aber hinter einer Tür, bis sie aufgeht; ohne Ausgangspunkt, denn der läge in ihrem Körper
        const [wide, deep] = i.data.look === 'cellar_door' ? [0.5, -1.3] : [0.95, 1.7], side = k ? wide : -wide, q = w.freeSpot(i.x + cos * side + sin * deep, i.z - sin * side + cos * deep, 0.4);
        w.addInteractable({ kind: 'npc', x: q.x, z: q.z, rot: i.rot, radius: 0.5, state: 0, prompt: '', hold: 0, roomId: -1, data: { npc, n: (n + k + 1) % 3, g: n, caged: true } });
      });
    }
  },
  update(w, dt) {
    const q = questOf(w), m = memo(w), bell = bellOf(w); if (!w.players.length) return;
    for (const i of w.state.interactables) if (i.kind === 'npc' && i.data.caged && i.data.g !== undefined && q.marks[i.data.g]?.done) { delete i.data.caged; i.state = 2; } // beim letzten Versuch schon abgeholt
    if (!m.id && !q.complete) { const o = w.map.spawn, p = w.freeSpot(o.x + exact.sin(o.facing) * 3.6, o.z + exact.cos(o.facing) * 3.6, 0.5, o); raiseWard(w, m, LOOK, p.x, p.z).mem.walk = walk; m.trail = [{ x: p.x, z: p.z }]; }
    m.spare = SPARE; const a = q.complete ? wardOf(w, m) : tendWard(w, m, LOOK); if (a) { a.mem.walk ??= walk; queue(w, m, a, dt); }
    let who = m.by ? w.actor(m.by) ?? null : null;
    if (m.by && (!fit(w, who) || q.complete)) { if (who) { const p = w.freeSpot(who.x, who.z, 0.5, who); bell.x = p.x; bell.z = p.z; } m.by = 0; who = null; }
    if (bell.data.holder !== m.by) bell.data.holder = m.by; if (q.complete) { bell.prompt = ''; return; }
    if (who) ring(w, m, who, dt); if (who && a) { bell.x = a.x; bell.z = a.z; } // übernehmen kann man sie bei den Leuten
    if (a) arrive(w, m, a); if (m.started) hunt(w, m, a, dt);
    // nur, solange der Träger ruhig steht: Sonst drängte sich der Knopf dauernd vor andere
    const ask = m.dock >= 0 || m.help ? '' : !m.by ? 'Handglocke nehmen' : w.state.time - m.rang > HAND && w.players.filter((p) => fit(w, p)).length > 1 ? 'Glocke übernehmen' : ''; if (bell.prompt !== ask) bell.prompt = ask;
    q.marks.forEach((k, n) => {
      const i = markThing(w, n); if (!i || k.done || i.data.touch /* Knopf des Ablaufs */) return; const ready = m.dock === n && !m.help && !fightIn(w, markRooms(w)[n]!.id) && (beatAt(w, n)?.phase ?? 'done') === 'done', text = ready ? textOf(w)?.mark?.prompt || 'An die Hand nehmen' : '';
      if (i.prompt !== text) i.prompt = text; if (!!i.data.call !== (m.dock === n)) i.data.call = m.dock === n;
    });
    const end = endRoom(w); if (!a || q.done < q.need || dist(a.x, a.z, end.x, end.z) > end.r - 2 || !w.players.some((p) => w.isAlive(p) && inRoom(end, p))) return;
    for (const i of line(w)) i.state = 1; everyone(w, (p) => giveXp(w, p.id, 80)); finishQuest(w, end, end.id);
  },
  // Umzug: aufgebrochen · begonnene Kämpfe · Leben in Zehnteln. Die Leute schließen zu dem Helden auf, der die Mission mitbringt, und er hat die Glocke.
  note(w) { const m = memo(w), a = wardOf(w, m); return Number(m.started) + 2 * m.fought + 16 * (a ? Math.max(1, Math.round((a.hp / a.stats.maxHp) * 10)) : 5); },
  resume(w, hero, note) {
    const q = questOf(w), m = memo(w), p = w.freeSpot(hero.x + exact.sin(hero.facing) * 1.6, hero.z + exact.cos(hero.facing) * 1.6, 0.5, hero); m.started = note % 2 === 1; m.fought = Math.floor(note / 2) % 8; m.at = { x: hero.x, z: hero.z }; m.trail = [{ x: p.x, z: p.z }];
    raiseWard(w, m, LOOK, p.x, p.z, Math.min(1, Math.max(1, Math.floor(note / 16)) / 10)).mem.walk = walk; if (m.started) m.by = hero.id;
    for (const i of w.state.interactables) if (i.kind === 'npc' && i.data.caged && i.data.g !== undefined && q.marks[i.data.g]?.done && i.data.g >= (q.have ?? 0)) join(w, i, p);
  },
  aim(w) {
    const q = questOf(w), m = memo(w), a = wardOf(w, m), n = `(${q.done}/${q.need})`, help = m.help && w.state.interactables.find((i) => i.id === m.help); if (help) return { text: 'Einer ist gestürzt. Helft ihm auf', at: help };
    if (!m.by) return { text: m.started ? 'Hebt die Handglocke wieder auf' : `Nehmt die Handglocke ${n}`, at: bellOf(w) };
    if (m.dock >= 0) return fightIn(w, markRooms(w)[m.dock]!.id) ? { text: 'Beschützt die Leute', at: a } : { text: `Holt die Leute ab ${n}`, at: q.marks[m.dock]! };
    if (clearAt(w) >= 0) return { text: 'Wartet kurz, die Leute kommen nach', at: a };
    const who = w.actor(m.by); if (a && who) m.lost = dist(a.x, a.z, who.x, who.z) > (m.lost ? 7 : EAR - 2); if (a && m.lost) return { text: 'Sie hören die Glocke nicht mehr. Geht zu ihnen zurück', at: a };
    if (q.done >= q.need) return { text: textOf(w)?.then ?? 'Führt alle ans Ziel', rooms: [endRoom(w).id] };
    const rooms = markRooms(w), text = `${textOf(w)?.goal ?? 'Führt die Leute mit der Glocke'} ${n}`, here = rooms.findIndex((r, k) => r.id === w.mem.here && !q.marks[k]!.done); return here >= 0 ? { text, at: q.marks[here]! } : { text, rooms: rooms.filter((_, k) => !q.marks[k]!.done).map((r) => r.id) };
  },
});
QUEST_USE.bell = {
  canUse: (w, i, by) => !!i.data.help || (!!i.prompt && !(i.data.bell && memo(w).by === by.id)),
  use(w, i, by) {
    const m = memo(w), q = questOf(w); if (i.data.help) { const a = helpUp(w, m, LOOK, i); a.mem.walk = walk; say(w, m, a, 'Danke. Wo ist die Glocke?', 0); return; }
    if (i.data.bell) { m.by = by.id; m.beat = 0; if (!m.started) { m.started = true; w.toast(by.id, 'Läufst du, dann läutet die Glocke, und die Leute folgen dir. Bleibst du stehen, warten sie.', 'info'); } return; }
    const n = i.data.n as number, last = q.done + 1 >= q.need, a = wardOf(w, m); for (const o of [...w.state.interactables]) if (o.kind === 'npc' && o.data.caged && o.data.g === n) join(w, o, o);
    m.dock = -1; fx(w, i, 'shrine_bless', 'spirit', 3); healOrb(w, i.x, i.z, 0.25); if (a) mend(w, a, 0.5); markDone(w, n, last ? {} : { boon: 'Der Dank der Leute' }); if (last) m.pack = 5;
  },
};
/** Reiht sich hinten ein */
export function join(w: World, i: Interactable, at: { x: number; z: number }) { const place = line(w).length; delete i.data.caged; i.data.freed = true; i.data.place = place; const p = w.freeSpot(at.x, at.z, 0.4); i.x = p.x; i.z = p.z; }
/** Beim Laufen klingt die Glocke. Ruhige Gegner sehen dort nach, wache wissen, wo der Träger ist. */
function ring(w: World, m: Bell, a: Actor, dt: number) {
  m.beat -= dt; if (hypot(a.vx, a.vz) < PACE || a.guarding) return; m.rang = w.state.time; m.at.x = a.x; m.at.z = a.z; if (m.beat > 0) return;
  m.beat = BEAT; fx(w, a, 'hand_bell', 'spirit', 2.2); noiseAt(w, a.x, a.z, DIN); for (const f of w.state.actors) if (!f.dead && f.mem.alert && isBlind(w, f) && dist(f.x, f.z, a.x, a.z) < DIN) (f.mem.ear ??= {})[a.id] = w.state.time;
}
/** Der Erste geht dorthin, wo es zuletzt geklungen hat, oder zu dem Ort, an dem schon jemand wartet. */
export function walk(w: World, a: Actor) {
  const m = memo(w), q = questOf(w); if (q.complete || m.dock >= 0 || !m.by) return;
  const foe = w.nearest(a.x, a.z, FEAR, (e) => e.team === 'foes' && !e.dead && !!e.mem.alert); if (foe) { say(w, m, a, 'Da ist jemand! Ich höre ihn atmen.'); a.intent.face = exact.atan2(foe.x - a.x, foe.z - a.z); return; }
  const busy = busyAt(w), room = busy >= 0 ? markRooms(w)[busy]! : null, ready = room ? -1 : clearAt(w), to = ready >= 0 ? q.marks[ready]! : m.at, d = dist(a.x, a.z, to.x, to.z);
  if (room && dist(a.x, a.z, room.x, room.z) < room.r + 3) return; // hier wird noch gekämpft oder geschlichen
  if (ready < 0 && d > EAR) { if (w.state.time - m.rang < 1) say(w, m, a, 'Ich höre die Glocke nicht mehr!'); return; } if (d < (ready >= 0 ? DOCK - 1 : CLOSE)) { m.jam = 0; return; }
  if (a.mem.wx === undefined || dist(a.x, a.z, a.mem.wx, a.mem.wz) > 1.5) { a.mem.wx = a.x; a.mem.wz = a.z; m.jam = 0; }
  if (m.jam > 3) { const p = w.freeSpot(to.x, to.z, 0.5, ready >= 0 ? undefined : to); a.x = a.px = p.x; a.z = a.pz = p.z; a.mem.navUntil = 0; m.jam = 0; return; } // von Requisiten umstellt
  m.jam += walkTo(w, a, to.x, to.z, 1) ? 1 / 60 : 4 / 60;
}
/** Die Schlange hinter ihm, einer nach dem anderen auf seiner Spur: So bleibt niemand hängen. */
function queue(w: World, m: Bell, a: Actor, dt: number) {
  const list = line(w), t = m.trail, end = t.at(-1); if (!end || dist(end.x, end.z, a.x, a.z) > 0.3) { if (end && dist(end.x, end.z, a.x, a.z) > 6) t.length = 0; t.push({ x: a.x, z: a.z }); if (t.length > 120) t.shift(); }
  for (const i of list) {
    let back = (i.data.place + 1) * LINK, k = t.length - 1, x = a.x, z = a.z; while (k > 0 && back > 0) { const p = t[k]!; back -= dist(x, z, p.x, p.z); x = p.x; z = p.z; if (back > 0) k--; }
    const p = t[Math.max(0, k)]!, d = dist(i.x, i.z, p.x, p.z); if (d < 0.3) { const to = i.data.place ? list.find((o) => o.data.place === i.data.place - 1) ?? a : a; i.rot = exact.atan2(to.x - i.x, to.z - i.z); continue; } if (d > 24) { i.x = p.x; i.z = p.z; continue; }
    const v = Math.min(d, (d > 4 ? 9 : 5.8) * dt); i.rot = exact.atan2(p.x - i.x, p.z - i.z); i.x += exact.sin(i.rot) * v; i.z += exact.cos(i.rot) * v;
  }
}
/** Am nächsten Ort angekommen: Die Schlange wartet. Hat der Ort keinen eigenen Ablauf, greift jetzt an, wer dort gelauscht hat. */
function arrive(w: World, m: Bell, a: Actor) {
  const q = questOf(w); if (m.dock >= 0) return; const n = q.marks.findIndex((k, i) => !k.done && (beatAt(w, i)?.phase ?? 'done') === 'done' && dist(a.x, a.z, k.x, k.z) < DOCK), r = markRooms(w)[n]; if (n < 0 || !r || !w.players.some((p) => w.isAlive(p) && inRoom(r, p, 1))) return;
  m.dock = n; if (beatAt(w, n) || m.fought & (1 << n)) return; m.fought |= 1 << n; say(w, m, a, 'Hier sind sie! Ich höre sie schnarchen.', 4);
  startFight(w, r.id, { kind: 'ambush', waves: [crew(w, r.depth, 0.85), crew(w, r.depth, 0.85, q.done ? 1 : 0)], onSpawn: (_w, e, k) => lure(e, m, k, 3), onWave: () => breather(w, r) });
}
/** Der Klang lockt Rudel an. Eine große Glocke lenkt sie ab, und das sagt das Spiel beim ersten Mal. */
function hunt(w: World, m: Bell, a: Actor | null, dt: number) {
  if (!a || m.dock >= 0 || busyAt(w) >= 0 || w.state.time - m.rang > 1.5 || (m.pack -= dt) > 0) return; const q = questOf(w), home = q.done >= q.need; m.pack = (home ? HOME : PACK) / aid(w); m.hunters = m.hunters.filter((id) => { const e = w.actor(id); return !!e && !e.dead; }); if (m.hunters.length >= HUNTERS + w.players.length) return;
  const pool = Regions.get(w.state.spec.regionId).enemies.slice(0, 2), ids = stalk(w, a, w.rng.weighted(pool.map((e) => ({ w: e.w, v: e.id }))), Math.max(1, Math.round((2 + Math.ceil(w.players.length / 2)) * aid(w))), 11); ids.forEach((id, k) => lure(w.actor(id)!, m, k)); m.hunters.push(...ids);
  if (!m.told) { m.told = true; tell(w, 'Sie haben die Handglocke gehört! Läutet eine große Glocke, dann laufen sie dorthin.', 'bad'); }
}
