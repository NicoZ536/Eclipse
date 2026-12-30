import type { Interactable } from '../../../contracts/sim';
import type { NpcDef, TalkDef, TalkStep } from '../../../data/story/types';
import { angleTo, hypot } from '../../../core/math';
import { npcById } from '../../../data/npcs/book';
import { navOf } from '../../../sim/ai/nav';
import type { World } from '../../../sim/World';
import type { TalkMods } from '../../../sim/world/talkMods';
import type { DayStop, SayStep, Spot, Talk } from '../../shape/dialogue';
import { all, desk, run } from './act';
import { placeAt } from './place';
import { stock } from './stock';

// ---------------------------------------------------------------- Gespräche
/** Angaben eines Satzes, die das Spiel selbst nicht kennt: Bedingungen, Wirkungen, Kamera */ const extra = new WeakMap<TalkStep, SayStep>(), whole = new WeakMap<TalkDef, Talk>();
/** Übersetzt ein eigenes Gespräch in die Form des Spiels. Alles darüber hinaus hängt an `extra`. */
export function compile(id: string, t: Talk): TalkDef {
  const steps: Record<string, TalkStep> = {}; for (const [k, s] of Object.entries(t.steps)) {
    const step: TalkStep = { text: s.text, options: s.options.map((o) => (o.mark ? [o.label, o.to || undefined, o.mark] : o.to ? [o.label, o.to] : [o.label])), ...(s.who === undefined ? {} : { who: s.who === '-' ? '' : s.who }), ...(s.sound ? { sound: s.sound } : {}), ...(s.tone ? { tone: s.tone } : {}), ...(s.alt?.length ? { alt: s.alt.map((a) => (a.tone ? [a.flag, a.text, a.tone] : [a.flag, a.text])) } : {}), ...(s.group ? { group: { ...s.group } } : {}) } as TalkStep;
    if (s.do?.length || s.look || s.options.some((o) => o.if?.length || o.do?.length)) extra.set(step, s); steps[k] = step;
  }
  const def: TalkDef = { id, ...(t.title ? { title: t.title } : {}), ...(t.needs?.length ? { needs: t.needs } : {}), ...(t.until?.length ? { until: t.until } : {}), ...(t.later ? { later: t.later } : {}), start: t.start, steps }; whole.set(def, t); return def;
}
/** Umgekehrt: ein Gespräch des Spiels als eigene Daten, zum Ansehen, Anpassen und Kopieren */
export function opened(t: TalkDef): Talk {
  const steps: Record<string, SayStep> = {}; for (const [k, s] of Object.entries(t.steps)) steps[k] = { ...(s.who === undefined ? {} : { who: s.who === '' ? '-' : s.who }), ...(s.sound ? { sound: s.sound } : {}), text: s.text, ...(s.tone ? { tone: s.tone } : {}), ...(s.alt ? { alt: s.alt.map(([flag, text, tone]) => ({ flag, text, ...(tone ? { tone } : {}) })) } : {}), ...(s.group ? { group: structuredClone(s.group) } : {}), options: s.options.map(([label, to, mark]) => ({ label, to: to ?? '', ...(mark ? { mark } : {}) })) };
  const until = t.until === undefined ? [] : [t.until].flat(); return { ...(t.title ? { title: t.title } : {}), start: t.start, steps, ...(t.needs?.length ? { needs: [...t.needs] } : {}), ...(until.length ? { until } : {}), ...(t.later ? { later: t.later } : {}) };
}
/** wer auf das Ende eines Gesprächs wartet (Auftrag) */ export const ears: ((w: World, playerId: number, talk: string) => void)[] = [];
/** eigene Gespräche, nach Kennung */ export const TALKS = new Map<string, TalkDef>();
export const mods: TalkMods = {
  find: (id) => TALKS.get(id),
  fits: (w, playerId, t) => { const p = w.actor(playerId), own = whole.get(t); return !own?.if?.length || (!!p && all(w, p, own.if)); },
  allows: (w, playerId, s, n) => { const p = w.actor(playerId), o = extra.get(s)?.options[n]; return !o?.if?.length || (!!p && all(w, p, o.if)); },
  shown(w, playerId, s) { const x = extra.get(s), p = w.actor(playerId); if (!x || !p) return; run(w, x.do, p); if (x.look) run(w, [{ k: 'look', place: x.look, s: 4 }], p); },
  picked(w, playerId, t, s, n, over, read) { const p = w.actor(playerId), o = extra.get(s)?.options[n]; if (p && o?.do) run(w, o.do, p); if (over && read) for (const f of ears) f(w, playerId, t.id); },
  idle(w, playerId, n) { if (!n.shop) return false; desk.shop(w, playerId, n.shop, w.state.interactables.find((i) => i.kind === 'npc' && i.data.npc === n.id)); return true; },
};

// ---------------------------------------------------------------- Bewohner
interface Guest { id: number; who: string; spot: number; /** Station und Ankunftszeit; -1 = unterwegs */ leg: number; since: number; said: boolean }
interface Memory { t: number; list: Guest[] }
const PACE = 1.5, /** Prüfung, wer da sein soll, alle … s */ LOOK = 0.5, RAD = Math.PI / 180;
const memory = (w: World): Memory => (w.mem.packPeople ??= { t: 0, list: [] });
const spots = (w: World): { who: string; spot: Spot; n: number }[] => Object.entries(stock.dialogue.people).flatMap(([who, p]) => p.spots.flatMap((spot, n) => (spot.region === w.state.spec.regionId ? [{ who, spot, n }] : [])));
/** Vergisst alle Bewohner dieser Welt; sie treten gleich neu auf (nach einer Änderung im Editor) */
export function resettle(w: World): void { const m = memory(w), gone = new Set(m.list.map((g) => g.id)); w.state.interactables = w.state.interactables.filter((i) => !gone.has(i.id)); m.list = []; m.t = 0; }
function arrive(w: World, who: string, spot: Spot, n: number): Guest | null {
  const def = npcById(who), at = placeAt(w, spot.place); if (!def || !at) return null; const p = w.freeSpot(at.x, at.z, 0.6), c = w.map.rooms.find((r) => r.id === at.room), rot = spot.turn !== undefined ? spot.turn * RAD : c && hypot(c.x - p.x, c.z - p.z) > 1 ? angleTo(p.x, p.z, c.x, c.z) : Math.PI / 4;
  const i = w.addInteractable({ kind: 'npc', x: p.x, z: p.z, rot, radius: 0.7, state: 0, prompt: `Mit ${def.name} sprechen`, hold: 0, roomId: at.room, data: { npc: who } }); return { id: i.id, who, spot: n, leg: 0, since: w.state.time, said: false };
}
/** Bringt hinzu, wer jetzt da sein soll, schickt weg, wer nicht, und lässt sie ihren Tag leben. */
export function live(w: World, dt: number): void {
  const m = memory(w); if (!w.players.length) return;
  if ((m.t -= dt) <= 0) {
    m.t = LOOK; const want = spots(w).filter(({ who }) => w.players.some((p) => all(w, p, stock.dialogue.people[who]!.needs)));
    for (const g of [...m.list]) if (!want.some((q) => q.who === g.who && q.n === g.spot)) { m.list = m.list.filter((o) => o !== g); w.state.interactables = w.state.interactables.filter((i) => i.id !== g.id); }
    /* Einmal je Ort: Steht dieselbe Person schon da, etwa für einen Auftrag, kommt sie nicht doppelt */ for (const q of want) if (!m.list.some((g) => g.who === q.who && g.spot === q.n) && !w.state.interactables.some((i) => i.kind === 'npc' && i.data.npc === q.who)) { const g = arrive(w, q.who, q.spot, q.n); if (g) m.list.push(g); }
  }
  for (const g of m.list) { const spot = stock.dialogue.people[g.who]?.spots[g.spot], i = w.state.interactables.find((q) => q.id === g.id); if (spot?.day.length && i) stroll(w, g, i, [{ place: spot.place, stay: 12 }, ...spot.day], dt); }
}
/** Tagesablauf: der Reihe nach von Station zu Station. Wer angesprochen wird, bleibt stehen. */
function stroll(w: World, g: Guest, i: Interactable, day: readonly DayStop[], dt: number) {
  const near = w.players.some((p) => !p.dead && hypot(p.x - i.x, p.z - i.z) < 2.6), stop = day[g.leg % day.length]!;
  if (g.since >= 0) { if (stop.say && !g.said && near) { g.said = true; for (const p of w.players) w.toast(p.id, `${npcById(g.who)?.name}: „${stop.say}“`, 'info'); } if (w.state.time - g.since < stop.stay || near) return; g.leg = (g.leg + 1) % day.length; g.since = -1; g.said = false; return; }
  if (near) return; const to = placeAt(w, stop.place); if (!to) { g.since = w.state.time; return; } const d = hypot(to.x - i.x, to.z - i.z); if (d < 1.2) { g.since = w.state.time; i.roomId = to.room; return; }
  const n = navOf(w).waypoint(i.x, i.z, to.x, to.z, 0.45, 900_000 + g.id); if (n === undefined) return; /* Weg wird noch gerechnet */ if (!n) { g.since = w.state.time; return; } /* kein Weg: Er bleibt, wo er ist */ const aim = n; const len = hypot(aim.x - i.x, aim.z - i.z) || 1, step = Math.min(len, PACE * dt); i.x += ((aim.x - i.x) / len) * step; i.z += ((aim.z - i.z) / len) * step; i.rot = angleTo(i.x, i.z, aim.x, aim.z);
}
/** Eigene Bewohner und geänderte des Spiels, fertig für das Verzeichnis (data/npcs/book) */
export function folkOf(plain: (id: string) => NpcDef | undefined, talkOf: (id: string) => TalkDef | undefined): NpcDef[] {
  const { people, folk, changed } = stock.dialogue, out: NpcDef[] = [], swap = (l: readonly TalkDef[]) => l.map((t) => (changed[t.id] ? compile(t.id, changed[t.id]!) : t));
  for (const [id, p] of Object.entries(people)) { const like = plain(p.figure); out.push({ id, name: p.name, role: p.role, bye: p.bye, figure: p.figure, voice: p.voice || p.figure, ...(p.shop ? { shop: p.shop } : {}), talks: p.talks.flatMap((t) => talkOf(t) ?? []), idle: p.idle.length ? p.idle.map((l) => ({ ...l })) : [{ text: like ? 'Schön, dass ihr da seid.' : 'Seid gegrüßt.' }] }); }
  return out.concat(edited(plain, talkOf, swap, folk, changed));
}
function edited(plain: (id: string) => NpcDef | undefined, talkOf: (id: string) => TalkDef | undefined, swap: (l: readonly TalkDef[]) => TalkDef[], folk: typeof stock.dialogue.folk, changed: typeof stock.dialogue.changed): NpcDef[] {
  const ids = new Set(Object.keys(folk)); for (const id of allPlain()) if (plain(id)?.talks.some((t) => changed[t.id])) ids.add(id); return [...ids].flatMap((id) => { const n = plain(id), p = folk[id] ?? {}; return n ? [{ ...n, ...(p.name ? { name: p.name } : {}), ...(p.role ? { role: p.role } : {}), ...(p.bye ? { bye: p.bye } : {}), ...(p.shop ? { shop: p.shop } : {}), ...(p.idle?.length ? { idle: p.idle.map((l) => ({ ...l })) } : {}), talks: [...(p.talks ?? []).flatMap((t) => talkOf(t) ?? []), ...swap(n.talks)] }] : []; });
}
let allPlain: () => string[] = () => []; export const setPlain = (f: () => string[]): void => { allPlain = f; };
