import type { PropKind } from '../../../contracts/ids';
import type { Actor, DialogOption, Interactable, SimEvent } from '../../../contracts/sim';
import { exact } from '../../../core/exact';
import { hypot } from '../../../core/math';
import { landFlag } from '../../../data/lands';
import { npcById } from '../../../data/npcs/book';
import { SPARE, helpUp, lure, raiseWard, tendWard, wardOf, type Ward } from '../../../data/quests/ward';
import { DialogHandlers } from '../../../sim/registry';
import type { World } from '../../../sim/World';
import { storyAll } from '../../../sim/world/api';
import { showDialog } from '../../../sim/world/dialogs';
import { addEvent, eventDef } from '../../../sim/world/events/registry';
import { QuestKinds, addQuest, finishQuest, questOf, tell } from '../../../sim/world/quests';
import type { QuestAim } from '../../../sim/world/quests';
import { QUEST_USE } from '../../../sim/world/quests/use';
import { startTalk } from '../../../sim/world/talk';
import { stateOf } from '../../scripting/state';
import { type OwnQuest, type QuestStep, after } from '../../shape/quests';
import { wonFlag } from '../../shape/kit/story';
import { all, bring, desk, run } from './act';
import { ears } from './people';
import type { Carry } from '../../../sim/world/carry';
import { addKnower, arrivalOf, rosterOf } from '../scene/folk';
import { type At, placeAt, wayRooms } from './place';
import { stock } from './stock';

/**
 * Eigene Aufträge: eine Kette von Schritten. Immer ist genau einer dran; er stellt auf, was er braucht, und räumt es am Ende wieder ab.
 * Stand in `w.mem.packQuest`, reine Daten. Anzeige, Wegweiser, Abschluss und Heimkehr übernimmt der gewohnte Rahmen (sim/world/quests).
 */
interface Memory { /** laufender Schritt; '' = noch keiner */ at: string; done: string[]; /** Zeit in diesem Schritt */ t: number; /** aufgestellt? */ set: boolean; goal: At | null; /** Dinge und Gegner dieses Schritts */ things: number[]; foes: number[]; count: number; ward: Ward | null; wave: number; asked: boolean; /** Fortschritt beim Halten */ held: number; /** beim Sammeln schon vor dem Umzug Aufgehobenes */ got?: number[] }
const EVENT = 'x_quest', NEAR = 18, /** So oft greift beim Beschützen ein Trupp an, s */ WAVE = 12;
const fresh = (at = ''): Omit<Memory, 'done'> => ({ at, t: 0, set: false, goal: null, things: [], foes: [], count: 0, ward: null, wave: 0, asked: false, held: 0 });
const memory = (w: World): Memory => (w.mem.packQuest ??= { ...fresh(), done: [] });
const defOf = (w: World): OwnQuest | undefined => stock.quests.own[w.state.spec.quest?.id ?? ''];
const stepOf = (w: World): QuestStep | undefined => defOf(w)?.steps.find((s) => s.id === memory(w).at);
const up = (w: World): Actor[] => w.players.filter((p) => w.isAlive(p) && !p.mem.absent);
const close = (w: World, g: { x: number; z: number }, r: number): Actor | undefined => up(w).find((p) => hypot(p.x - g.x, p.z - g.z) <= r);
const wardLook = (s: QuestStep) => { const n = s.name || npcById(s.npc)?.name || 'Euer Schützling'; return { def: 'ward_guest' as const, name: n, npc: s.npc || 'woodcutter', hp: 3, prompt: 'Aufhelfen', fell: `${n} ist gestürzt. Helft auf!`, lost: `${n} ist zu oft gestürzt.` }; };

// ---------------------------------------------------------------- Ablauf
function tidyUp(w: World, m: Memory): void {
  const gone = new Set(m.things); for (const i of w.state.interactables) if (i.data.event === EVENT) delete i.data.event; if (gone.size) w.state.interactables = w.state.interactables.filter((i) => !gone.has(i.id));
  if (m.ward) { const a = wardOf(w, m.ward); w.state.interactables = w.state.interactables.filter((i) => i.id !== m.ward!.help); if (a) { w.addInteractable({ kind: 'npc', x: a.x, z: a.z, rot: a.facing, radius: 0.5, state: 0, prompt: '', hold: 0, roomId: -1, data: { npc: a.npc ?? 'woodcutter', n: 0 } }); w.removeActor(a.id); } delete questOf(w).guard; }
}
/** Beginnt den Schritt; übersprungen wird, was seine Bedingungen nicht erfüllt. null = der Auftrag ist geschafft. */
function enter(w: World, s: QuestStep | null, /** läuft nur weiter: kein zweites Mal ansagen und melden */ silent = false): void {
  const q = defOf(w)!, m = memory(w), lead = w.players[0]; let guard = 0; while (s && lead && !all(w, lead, s.if) && guard++ < q.steps.length) s = after(q, s, '');
  Object.assign(m, fresh(s?.id ?? '')); const run0 = questOf(w); run0.need = Math.max(1, q.steps.length); run0.done = Math.min(run0.need - 1, m.done.length); run0.marks = []; delete m.got; if (!s) return finish(w, q); if (silent) return; if (s.say) tell(w, s.say, 'info'); if (s.signal) stateOf(w).raised.push({ name: s.signal, by: lead ? `a:${lead.id}` : '' });
}
function finish(w: World, q: OwnQuest): void {
  const id = w.state.spec.quest!.id, p = up(w)[0] ?? w.players[0], at = p ? { x: p.x, z: p.z } : w.map.spawn; storyAll(w, wonFlag(id)); const { step, chapter } = w.state.spec.quest!; if (step === 'boss') storyAll(w, landFlag(chapter ?? w.state.spec.regionId));
  finishQuest(w, at, w.room(at.x, at.z), { here: true }); run(w, q.reward, p, { who: w.players });
}
function complete(w: World, by?: Actor, next?: string, more: QuestStep['do'] = []): void {
  const q = defOf(w)!, m = memory(w), s = stepOf(w); if (!s) return; tidyUp(w, m); m.done.push(s.id); m.at = ''; if (s.done) tell(w, s.done, 'good'); const was = m.done.length; run(w, [...s.do, ...more], by, { who: w.players });
  /* Eine Wirkung kann selbst weitergesprungen sein */ if (m.at || m.done.length !== was || questOf(w).complete || w.state.run.phase !== 'active') return; enter(w, after(q, s, next ?? s.next));
}
function fail(w: World, s: QuestStep, why: string): void { const m = memory(w); tidyUp(w, m); tell(w, why, 'bad'); if (!s.fail) { w.endRun(false); return; } enter(w, s.fail === 'again' ? s : after(defOf(w)!, s, s.fail)); }
desk.stepNow = (w) => (w.mem.packQuest as Memory | undefined)?.at ?? '';
desk.stepDone = (w, step) => memory(w).done.includes(step);
desk.skipTo = (w, step) => { const q = defOf(w), s = q && stepOf(w); if (!q || questOf(w).complete) return; if (!step) { if (s) complete(w, up(w)[0]); return; } const m = memory(w); if (s) { tidyUp(w, m); m.done.push(s.id); } enter(w, after(q, s ?? q.steps[0]!, step)); };

// ---------------------------------------------------------------- Aufstellen
const ring = (n: number, k: number, r: number, turn = 0.6) => ({ dx: exact.sin((k / n) * Math.PI * 2 + turn) * r, dz: exact.cos((k / n) * Math.PI * 2 + turn) * r });
/** Stellen für `n` Dinge: eng beieinander um den Ort oder, bei großem Umkreis, über die Räume dahinter verteilt */
function spread(w: World, g: At, s: QuestStep): { x: number; z: number; room: number }[] {
  if (s.n === 1) { const p = w.freeSpot(g.x, g.z, 0.9); return [{ ...p, room: g.room }]; } const rooms = wayRooms(w), from = Math.max(0, rooms.findIndex((r) => r.id === g.room));
  return Array.from({ length: s.n }, (_, k) => { const far = s.r > 12 && rooms.length > 1, r = far ? rooms[(from + k) % rooms.length]! : null, c = r ?? g, o = ring(s.n, k, Math.min(r ? r.r * 0.5 : s.r, 9)); return { ...w.freeSpot(c.x + o.dx, c.z + o.dz, 0.9, { x: c.x, z: c.z }), room: r ? r.id : g.room }; });
}
function setUp(w: World, m: Memory, s: QuestStep): void {
  m.set = true; m.goal = s.place === 'hero' ? null : placeAt(w, s.place) ?? placeAt(w, 'mid'); const g = m.goal ?? placeAt(w, 'hero'); if (!g) return;
  if (s.kind === 'collect' || s.kind === 'use') for (const [k, p] of spread(w, g, s.kind === 'use' ? { ...s, n: 1 } : s).entries()) if (!m.got?.includes(k)) m.things.push(w.addInteractable({ kind: 'quest', x: p.x, z: p.z, rot: k * 1.3 + Math.PI / 4, radius: 1, state: 0, prompt: s.prompt || (s.kind === 'use' ? 'Benutzen' : 'Aufheben'), hold: s.hold, roomId: p.room, data: { n: k, look: s.look as PropKind, step: s.id } }).id);
  if (s.kind === 'talk') { let i = w.state.interactables.find((q) => q.kind === 'npc' && q.data.npc === s.npc && !q.data.caged); if (!i) { const p = w.freeSpot(g.x, g.z, 0.7); i = w.addInteractable({ kind: 'npc', x: p.x, z: p.z, rot: Math.PI / 4, radius: 0.7, state: 0, prompt: `Mit ${npcById(s.npc)?.name ?? 'ihm'} sprechen`, hold: 0, roomId: g.room, data: { npc: s.npc } }); } i.data.event = EVENT; m.goal = { x: i.x, z: i.z, room: i.roomId }; }
  questOf(w).marks = s.mark ? (m.things.length ? m.things.map((id) => w.state.interactables.find((i) => i.id === id)!) : m.goal ? [m.goal] : []).map((p) => ({ x: p.x, z: p.z, done: false })) : [];
}
function troop(w: World, m: Memory, s: QuestStep, g: { x: number; z: number; room?: number }, n: number, r: number): void {
  for (let k = 0; k < n; k++) { const o = ring(n, k, n > 1 ? r : 0, m.wave * 0.9), p = w.freeSpot(g.x + o.dx, g.z + o.dz, 0.7, g), lead = !!s.name && s.kind === 'defeat', a = bring(w, s.foe, p.x, p.z, { room: g.room ?? -1, ...(s.elite && (!lead || k === 0) ? { elite: s.elite } : {}), ...(lead && k === 0 ? { name: s.name } : {}), alert: s.kind === 'protect' }); if (a) { m.foes.push(a.id); if (m.ward) lure(a, m.ward, k); } }
}

// ---------------------------------------------------------------- Takt
const seen = new WeakMap<World, { list: SimEvent[]; n: number }>();
/** Ereignisse seit dem letzten Blick; die Ausgabe tauscht das Feld nach jedem Schritt aus */
function news(w: World): SimEvent[] { const r = seen.get(w), out = r?.list === w.events ? w.events.slice(r.n) : [...(r?.list.slice(r.n) ?? []), ...w.events]; seen.set(w, { list: w.events, n: w.events.length }); return out; }
function update(w: World, dt: number): void {
  const q = defOf(w), m = memory(w), events = news(w); if (!q || questOf(w).complete || !w.players.length || w.state.run.phase !== 'active') return; if (!m.at) { if (!m.done.length || !stepOf(w)) enter(w, m.done.length ? after(q, q.steps.find((s) => s.id === m.done.at(-1)) ?? q.steps[0]!) : q.steps[0] ?? null); if (!m.at) return; }
  const s = stepOf(w); if (!s) return; if (!m.set) setUp(w, m, s); m.t += dt; const hero = up(w)[0]; if (!hero) return; const g = m.goal ?? { x: hero.x, z: hero.z, room: -1 }, by = close(w, g, s.r);
  if (s.limit && m.t > s.limit) return fail(w, s, 'Die Zeit ist um.');
  switch (s.kind) {
    case 'goto': if (by) complete(w, by); break;
    case 'defeat': {
      if (!s.bring) { for (const e of events) if (e.type === 'death' && e.kind === 'enemy' && (!s.foe || e.defId === s.foe)) m.count++; if (m.count >= s.n) complete(w, hero); break; }
      if (!m.wave) { if (close(w, g, Math.max(NEAR, s.r))) { troop(w, m, s, g, s.n, Math.min(4.5, s.r)); m.wave = 1; if (!m.foes.length) complete(w, hero); } break; }
      m.count = m.foes.filter((id) => { const a = w.actor(id); return !a || a.dead; }).length; if (m.count >= m.foes.length) complete(w, hero); break;
    }
    case 'talk': if (!s.talk) for (const e of events) if (e.type === 'interact' && w.state.interactables.find((i) => i.id === e.interactableId)?.data.npc === s.npc) { complete(w, w.actor(e.actorId)); break; } break;
    case 'protect': {
      if (!m.ward) { if (!close(w, g, NEAR)) break; const p = w.freeSpot(g.x, g.z, 0.6); m.ward = { id: 0, help: 0, spare: SPARE, share: 1 }; raiseWard(w, m.ward, wardLook(s), p.x, p.z); }
      if (s.fail && !wardOf(w, m.ward)) return fail(w, s, wardLook(s).lost); const a = tendWard(w, m.ward, wardLook(s)); if (w.state.run.phase !== 'active') return; if (a) m.held += dt;
      if (s.foe && m.held >= m.wave * WAVE && m.held < s.seconds - 4) { const at = a ?? g; troop(w, m, s, { x: at.x, z: at.z }, s.n, 9); m.wave++; } if (m.held >= s.seconds) { for (const id of m.foes) { const f = w.actor(id); if (f && !f.dead) f.mem.threat = {}; } complete(w, hero); } break;
    }
    case 'wait': if (!m.goal || by) m.held += dt; if (m.held >= s.seconds) complete(w, by ?? hero); break;
    case 'decide': if (!m.asked && (!m.goal || by)) { m.asked = true; ask(w, s); } break;
    default: break; // Sammeln und Benutzen meldet das Ding, Blaupausen melden sich mit ihrem Baustein
  }
}
addQuest('own', {
  setup(w) { const q = defOf(w); questOf(w).need = Math.max(1, q?.steps.length ?? 1); memory(w); }, update,
  aim(w): QuestAim {
    const m = memory(w), s = stepOf(w); if (!s) return { text: 'Haltet euch bereit' }; const n = s.kind === 'defeat' && s.bring ? m.foes.length || s.n : s.n, left = Math.ceil(s.seconds - m.held), clock = s.limit ? ` · noch ${Math.max(0, Math.ceil(s.limit - m.t))} s` : '';
    const text = `${s.text || 'Weiter'}${(s.kind === 'collect' || s.kind === 'defeat') && n > 1 ? ` (${Math.min(n, m.count)}/${n})` : ''}${(s.kind === 'wait' && m.held > 0) || (s.kind === 'protect' && m.ward) ? ` · ${left} s` : ''}${clock}`; if (!s.mark) return { text, at: null };
    /* Aufgestelltes: das nächste noch offene; Gegner: der nächste lebende */ const p = up(w)[0], pick = <T extends { x: number; z: number }>(l: T[]) => (p ? l.sort((a, b) => hypot(a.x - p.x, a.z - p.z) - hypot(b.x - p.x, b.z - p.z))[0] : l[0]), thing = pick(m.things.flatMap((id) => w.state.interactables.find((i) => i.id === id && i.state === 0) ?? [])), foe = pick(m.foes.flatMap((id) => { const a = w.actor(id); return a && !a.dead ? [a] : []; }));
    const to = thing ? { x: thing.x, z: thing.z, room: thing.roomId } : foe && s.kind === 'defeat' ? { x: foe.x, z: foe.z, room: -1 } : m.goal; if (!to) return { text, at: null }; return to.room < 0 || w.mem.here === to.room ? { text, at: { x: to.x, z: to.z } } : { text, rooms: [to.room] };
  },
  // Umzug auf den Spielserver: Nummer des laufenden Schritts; wie weit er ist, bringt `storyCarry` mit. Wer beschützt wird, beginnt dort von vorn.
  note: (w) => Math.max(0, defOf(w)?.steps.findIndex((s) => s.id === memory(w).at) ?? 0),
  resume(w, _hero, note) {
    const q = defOf(w), n = Math.max(0, Math.min((q?.steps.length ?? 1) - 1, Math.floor(note))), kept = w.mem.packKept as Kept | undefined, s = q?.steps[n], same = !!kept && kept.at === s?.id; delete w.mem.packKept; if (!q || !s || (!n && !same)) return;
    const m = memory(w); m.done = q.steps.slice(0, n).map((x) => x.id); enter(w, s, same); if (!same || m.at !== s.id) return; m.t = kept.t;
    if (s.kind === 'collect') { m.got = kept.got.filter((k) => k < s.n).slice(0, s.n - 1); m.count = m.got.length; } else if (s.kind === 'defeat' && !s.bring) m.count = Math.min(kept.count, s.n - 1); else if (s.kind === 'defeat' && kept.foes.length) { m.foes = kept.foes; m.wave = 1; } else if (s.kind === 'wait') m.held = Math.min(kept.held, s.seconds);
  },
});
if (!QuestKinds.find('own')) throw new Error('Auftragsart „eigen“ fehlt.');
QUEST_USE.own = {
  canUse: (w, i) => !!i.data.help || memory(w).things.includes(i.id),
  use(w, i, by) {
    const m = memory(w), s = stepOf(w); if (!s) return; if (i.data.help) { if (m.ward) helpUp(w, m.ward, wardLook(s), i); return; } if (i.state) return; i.state = 2; i.prompt = ''; m.count++; const k = m.things.indexOf(i.id), mark = questOf(w).marks[k]; if (mark) mark.done = true;
    w.emit({ type: 'fx', fx: 'shrine_bless', x: i.x, z: i.z, r: 1.2, element: 'spirit' }); if (s.kind === 'collect') { w.state.interactables = w.state.interactables.filter((q) => q !== i); if (m.count < s.n) return; } else m.things.splice(k, 1); /* Benutztes bleibt stehen */ complete(w, by);
  },
};

// ---------------------------------------------------------------- Gespräch und Entscheidung
if (!eventDef(EVENT)) addEvent({ id: EVENT, name: 'Auftrag', room: 'event', weight: 0, regions: [], place() {}, canUse: () => true, use(w: World, i: Interactable, by: Actor) { const s = stepOf(w); if (s?.kind === 'talk' && s.npc === i.data.npc && s.talk) startTalk(w, by.id, s.talk, s.npc); } });
ears.push((w, playerId, talk) => { const s = w.state.spec.quest?.kind === 'own' ? stepOf(w) : undefined; if (s?.kind === 'talk' && s.talk === talk) complete(w, w.actor(playerId)); });
/** Alle sehen die Frage, die erste Antwort gilt für die ganze Gruppe */
function ask(w: World, s: QuestStep): void {
  const n = npcById(s.npc), options: DialogOption[] = s.options.map((o, k) => ({ id: `o${k}`, label: o.label, ...(o.desc ? { desc: o.desc } : {}) })); if (!options.length) { complete(w); return; }
  for (const p of w.players) showDialog(w, p.id, { id: `wahl_${s.id}_${(w.mem.packDialog = (w.mem.packDialog ?? 0) + 1)}`, kind: 'choice', title: defOf(w)?.name ?? '', ...(n ? { speaker: n.name, who: n.id, tone: 'think' as const } : {}), text: s.text || 'Was wollt ihr tun?', options }, EVENT, { step: s.id }, true);
}
if (!DialogHandlers.find(EVENT)) DialogHandlers.add(EVENT, (w, playerId, option, d: { step: string }) => {
  const s = stepOf(w), k = option === 'close' ? 0 : Number(option.slice(1)); if (!s || s.id !== d.step || !s.options[k]) return;
  for (const [key, o] of Object.entries((w.mem.dialogs ?? {}) as Record<string, { playerId: number; handler: string; dialog: { id: string } }>)) if (o.handler === EVENT) { delete w.mem.dialogs[key]; w.emit({ type: 'dialogClose', playerId: o.playerId, id: o.dialog.id }); }
  const o = s.options[k]!, who = w.actor(playerId); if (w.players.length > 1) tell(w, `${who?.name ?? 'Jemand'} hat entschieden: ${o.label}`, 'info'); complete(w, who, o.next, o.do);
});
/** Stand für den Editor */ export const questNow = (w: World): { step: string; done: string[]; t: number } | null => (w.state.spec.quest?.kind === 'own' ? { step: memory(w).at, done: [...memory(w).done], t: memory(w).t } : null);
/** Springt zu einem Schritt (Editor) */ export const jumpTo = (w: World, step: string): void => { const q = defOf(w), m = memory(w), s = q?.steps.find((x) => x.id === step); if (!q || !s) throw new Error('Dieser Schritt läuft hier nicht.'); tidyUp(w, m); questOf(w).complete = false; m.done = q.steps.slice(0, q.steps.indexOf(s)).map((x) => x.id); enter(w, s); };

// ---------------------------------------------------------------- Umzug
/** Stand des laufenden Schritts auf dem Weg hinüber */ interface Kept { at: string; t: number; count: number; held: number; got: number[]; foes: number[] }
addKnower('auftrag', { ids: (w) => (w.mem.packQuest as Memory | undefined)?.foes ?? [], top: (w) => (w.state.spec.quest?.kind === 'own' && defOf(w)?.steps.some((s) => s.foe) ? (w.mem.level as number) || 1 : 0) });
const whole = (v: unknown, max: number): number => (typeof v === 'number' && v >= 0 && v <= max ? v : 0), nums = (v: unknown, max: number): number[] => (Array.isArray(v) ? v.slice(0, max).filter((n): n is number => Number.isInteger(n)) : []);
/** Eigener Auftrag: wie weit der laufende Schritt ist. Läden: was schon verkauft ist. */
export const storyCarry: Carry = {
  id: 'geschichte', mem: ['packQuest', 'packKept', 'packSold'],
  give(w, hero) {
    const m = w.mem.packQuest as Memory | undefined, s = m && w.state.spec.quest?.kind === 'own' ? stepOf(w) : undefined, out: Record<string, unknown> = {}, sold = Object.entries((w.mem.packSold ?? {}) as Record<string, number>).flatMap(([k, n]) => (k.startsWith(`${hero.id}:`) ? [[k.slice(k.indexOf(':') + 1), n]] : [])); if (sold.length) out.sold = Object.fromEntries(sold);
    if (m && s) { const at = new Map(rosterOf(w).map((a, n) => [a.id, n])), left = new Set(m.things.map((id) => w.state.interactables.find((i) => i.id === id)?.data.n)); out.step = { at: m.at, t: m.t, count: m.count, held: m.held, got: s.kind === 'collect' && m.set ? Array.from({ length: s.n }, (_, k) => k).filter((k) => !left.has(k)) : m.got ?? [], foes: m.foes.map((id) => at.get(id) ?? -1) }; }
    return Object.keys(out).length ? out : null;
  },
  take(w, hero, raw, time) {
    for (const [k, n] of Object.entries((raw.sold ?? {}) as Record<string, unknown>).slice(0, 400)) if (/^[\w.-]{1,60}:\d{1,3}$/.test(k) && whole(n, 1e4)) (w.mem.packSold ??= {})[`${hero.id}:${k}`] = Math.floor(whole(n, 1e4));
    const s = (raw.step && typeof raw.step === 'object' ? raw.step : {}) as Record<string, unknown>; if (w.state.spec.quest?.kind !== 'own' || typeof s.at !== 'string') return;
    w.mem.packKept = { at: s.at, t: whole(s.t, time), count: Math.floor(whole(s.count, 1e4)), held: whole(s.held, 1e5), got: nums(s.got, 100), foes: nums(s.foes, 60).map((n) => arrivalOf(w, n) ?? w.id()) } satisfies Kept;
  },
};
