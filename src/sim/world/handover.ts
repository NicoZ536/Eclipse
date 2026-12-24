/**
 * Umzug einer allein begonnenen Mission: `giveHandover` packt im Browser ein, was den weiteren Lauf bestimmt, `takeHandover` trägt es auf dem Server geprüft in
 * eine neu aus dem Startwert erzeugte Welt ein. Dem Browser wird nichts geglaubt, was sich ableiten lässt: Tore, Schlüssel, Siegel und Aufschriften folgen
 * aus geräumten Räumen und verbrauchten Dingen. Beutemengen und Segen sind nach Zeit und Räumen gedeckelt.
 */
import { restChest } from './climb';
import { DIFFICULTY_IDS, DOOR_IDS, EXPEDITION_REGIONS, type DoorId, RESOURCE_IDS } from '../../contracts/ids';
import type { ItemInstance } from '../../contracts/meta';
import type { Actor, DoorSpec, Interactable, RunPlayerLoot } from '../../contracts/sim';
import type { Handover } from '../../contracts/social';
import { DOORS, DOORS_READY } from '../../data/doors';
import { Rng, hash2 } from '../../core/rng';
import { dist } from '../../core/math';
import type { World } from '../World';
import { recomputeStats } from '../combat/effects';
import { areaLevel } from '../loot';
import { isFree } from '../movement';
import { giveStages, takeStages } from './carry';
import { giveCold, isCold, takeCold } from './cold';
import { covers, isCover, isMorning, setCover } from './light';
import { Boons } from '../registry';
import { rewardScale, storyOf } from './api';
import { isDay } from '../../data/chain';
import { isleOf } from './gen/sea';
import { fightsOf, roomById, setRoomGates } from './encounters';
import { type RunEffectId, runEffect } from './effects';
import { eventDef } from './events/registry';
import { flag, int, num, oneOf, order, sift } from './events/keep';
import { giveQuest, resumeQuest } from './quests';

export type HandoverWorld = Pick<Handover, 'spec' | 'run' | 'loot' | 'hero' | 'world'>;
/** Ein Ding, das vom Kartenstand abweicht: Nummer in der Karte, Zustand, Ort (nur Bewegliches) und Felder, die sein Ereignis freigibt */
interface Thing { n: number; s: number; x?: number; z?: number; d?: Record<string, unknown> }
/** Truhe, die erst im Lauf entstand */ interface Chest { chest: number; s: number; x: number; z: number; room: number }
/** `known`: Kennungen der Gegenstände, die der Charakter schon hat · `repair`: Prüfung eines Gegenstands (meta/saving/repair) */
export interface TakeDeps { repair(raw: unknown): ItemInstance | null; known: ReadonlySet<string> }

/** Höchstsummen der Laufeffekte: mehr geben alle Schreine, Händler und Ereignisse eines Gebiets zusammen nicht her. */
const FX_MAX: Record<RunEffectId, number> = { w_might: 0.8, w_swift: 0.5, w_ward: 0.8, w_soul: 0.6, w_vigor: 0.6, w_focus: 0.4, w_haste: 0.4, w_frail: 0.7, w_brittle: 1, w_weary: 0.7, w_dull: 0.6 };
/** Einmal je Lauf Verbrauchtes und lange Sperren (Zeitpunkte) an der Figur */
const USED = { bEmber: flag }, LOCKS = ['g_lastStandT', 'lgWatch'];
const KINDS = ['guard', 'ambush', 'arena'], /** Dinge, die nur unbenutzt oder verbraucht sein können */ SIMPLE = ['chest', 'shrine', 'campfire', 'resource', 'breakable', 'secret_wall', 'sealed_gate', 'lore', 'lever', 'chain_bolt', 'flotsam'];
const round = (v: number) => Math.round(v * 100) / 100;
const eventsOf = (w: World) => (w.mem.events ??= {}) as Record<string, Record<string, any>>;

// ------------------------------------------------------------ Abgeben (Browser)
/** Liest nur: Scheitert der Umzug, läuft diese Welt weiter, als wäre nichts gewesen. Vorher `quiet` prüfen. */
export function giveHandover(w: World, playerId: number): HandoverWorld {
  const s = w.state, a = w.actor(playerId)!, run = s.run, from = w.map.interactables, things: (Thing | Chest)[] = [], events: Record<number, { all?: object; own?: object }> = {}, runes: Record<string, object> = {}, lore: number[] = [];
  // Ein Kampf, von dem nur noch Verirrte übrig sind, gilt als gewonnen: Seine Wellen sollen nicht über den Neuen herfallen.
  const spent = fightsOf(w).filter((f) => !f.done && !f.lock && !f.waiting.length && f.wave >= f.waves.length && f.ids.filter((id) => w.isAlive(w.actor(id))).length <= 3).map((f) => f.roomId);
  s.interactables.forEach((i, n) => {
    const was = from[n]; if (!was) { if (i.kind === 'chest') things.push({ chest: i.data.tier ?? 1, s: i.state, x: round(i.x), z: round(i.z), room: i.roomId }); return; }
    const k = eventDef(i.data.event)?.keep, all = sift(eventsOf(w)[`${i.id}:0`], k?.all), own = sift(eventsOf(w)[`${i.id}:${a.id}`], k?.own), d = sift(i.data, k?.data), moved = dist(i.x, i.z, was.x, was.z) > 0.05;
    if (all || own) events[n] = { all, own }; if (w.mem.loreRead?.[i.id]?.includes(a.id)) lore.push(n);
    if (i.kind === 'lever' && !i.data.event) { const r = w.mem.runes?.[i.data.group]; if (r) runes[i.data.group] = { order: r.order, fails: r.fails }; }
    if (i.state !== was.state || moved || d) things.push({ n, s: i.state, ...(moved ? { x: round(i.x), z: round(i.z) } : null), ...(d ? { d } : null) });
  });
  const l = w.lootOf(a.id), loot: RunPlayerLoot = structuredClone(l); let potions = a.potions; // auch was noch auf dem Boden liegt, kommt mit
  for (const p of s.pickups) if (!p.ownerId || p.ownerId === a.id) { if (p.kind === 'item' && p.item) loot.items.push(structuredClone(p.item)); else if (p.kind === 'resource' && p.resource) loot.resources[p.resource] = (loot.resources[p.resource] ?? 0) + p.amount; else if (p.kind === 'potion') potions += p.amount; }
  const before = (w.mem.storyBefore as Record<number, Set<string>> | undefined)?.[a.id], turns: Record<string, number> = {}; for (const [k, v] of Object.entries((w.mem.talkTurn ?? {}) as Record<string, number>)) if (k.startsWith(`${a.id}:`)) turns[k.slice(k.indexOf(':') + 1)] = v;
  return {
    spec: { regionId: s.spec.regionId, seed: s.spec.seed, difficulty: s.spec.difficulty, ...(s.spec.quest ? { quest: s.spec.quest.id } : null), ...(s.spec.climb?.day ? { day: s.spec.climb.day } : null), ...(s.spec.door ? { door: s.spec.door } : null), ...(s.spec.early ? { early: true as const } : null) }, loot,
    run: { time: run.time, discovered: [...run.discovered], cleared: [...new Set([...run.cleared, ...spent])], secrets: run.secrets, bossDown: run.bossDown, ...(isMorning(w) ? { opened: run.opened, rested: run.rested } : null), boons: (run.boons[a.id] ?? []).map((b) => ({ id: b.id, rank: b.rank })), ...(run.quest ? { quest: giveQuest(w) } : null) },
    hero: { x: round(a.x), z: round(a.z), f: round(a.facing), hp: a.hp, energy: a.energy, ult: a.ult, potions },
    world: { things, gates: s.gates.map((g) => g.closed), mem: {
      lastKind: w.mem.lastKind, pity: w.mem.pity?.[a.id], turns, lore, runes, events, mood: [round(s.mood.eclipse), round(s.mood.danger)], story: before ? [...storyOf(w, a.id)].filter((f) => !before.has(f)) : [], stages: giveStages(w, a),
      ...(isCold(w) ? { cold: giveCold(w, a) } : null), ...(run.doors ? { doors: { clean: run.doorsClean ?? 0, tricked: run.tricked ?? 0 } } : null),
      fx: ((a.mem.runFx ?? []) as { id: string; value: number }[]).map((e) => ({ id: e.id, value: e.value })), used: sift(a.mem, USED), locks: Object.fromEntries(LOCKS.map((k) => [k, a.mem[k]]).filter(([, v]) => typeof v === 'number' && v > s.time)),
    } },
  };
}

// ------------------------------------------------------------ Prüfen und Übernehmen (Server)
type Raw = Record<string, any>;
const obj = (v: unknown): Raw => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : {}), list = (v: unknown, max: number): any[] => (Array.isArray(v) ? v.slice(0, max) : []);
const amount = (v: unknown, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, v)) : 0);
const text = (v: unknown, max = 64): v is string => typeof v === 'string' && v.length > 0 && v.length <= max && /^[\w:.-]+$/.test(v);
const takeDoor = (s: Raw): { door?: DoorSpec } => { const id = obj(s.door).id as DoorId; return DOORS_READY && DOOR_IDS.includes(id) && DOORS[id].region === s.regionId ? { door: { id, ...(obj(s.door).empty === true ? { empty: true } : null) } } : {}; };
/** Kopf der Übergabe: Ohne ihn lässt sich nicht einmal eine Karte erzeugen. null = keine Übergabe. */
export function readHandover(raw: unknown): Handover | null {
  const h = obj(raw), s = obj(h.spec), r = obj(h.run); if (h.v !== 1 || !text(h.ticket) || !text(h.characterId) || !text(h.openRun) || !Number.isSafeInteger(h.rev) || h.rev < 0) return null;
  if (!EXPEDITION_REGIONS.includes(s.regionId) || !DIFFICULTY_IDS.includes(s.difficulty) || !Number.isInteger(s.seed) || s.seed < 0 || s.seed >= 2 ** 32) return null;
  return { v: 1, ticket: h.ticket, characterId: h.characterId, rev: h.rev, openRun: h.openRun, spec: { regionId: s.regionId, seed: s.seed, difficulty: s.difficulty, ...(text(s.quest) ? { quest: s.quest } : null), ...(s.regionId === 'skychain' && isDay(s.day) ? { day: s.day } : null), ...takeDoor(s), ...(s.early === true ? { early: true as const } : null) }, run: r as Handover['run'], loot: obj(h.loot) as Handover['loot'], hero: obj(h.hero) as Handover['hero'], world: obj(h.world) as Handover['world'] };
}
/** Räume, die von `start` aus durch lauter besuchte Räume zu erreichen sind; Geheimräume zählen über ihren Nachbarn. */
function walked(w: World, raw: unknown): Set<number> {
  const claim = new Set(list(raw, 200)), start = w.map.rooms.find((r) => r.type === 'start')!, seen = new Set([start.id]), open = [start.id];
  // Auf jede Insel führt das Boot, nur Runas Wacht liegt im Nebel, bis zwei Feuer brennen
  if (w.map.sea) { const fires = w.map.rooms.filter((r) => r.tags.includes('key') && claim.has(r.id)).length; for (const r of w.map.rooms) if (claim.has(r.id) && !seen.has(r.id) && r.type !== 'boss' && r.type !== 'secret' && (isleOf(r) !== 'watch' || fires > 1)) { seen.add(r.id); open.push(r.id); } }
  for (let k = 0; k < open.length; k++) for (const n of w.map.rooms) if (!seen.has(n.id) && claim.has(n.id) && (n.links.includes(open[k]!) || roomById(w, open[k]!)!.links.includes(n.id))) { seen.add(n.id); open.push(n.id); }
  return seen;
}
/** Vor jeder Frage nach dem Boden: Mit riesigen Zahlen liefe die Suche durch die Zellen endlos. */
const onMap = (w: World, p: { x?: unknown; z?: unknown }): p is { x: number; z: number } => num(0, w.map.w)(p.x) !== undefined && num(0, w.map.h)(p.z) !== undefined;
/** In einem besuchten Raum oder auf einem Weg, der an einem beginnt */
function reached(w: World, seen: Set<number>, x: number, z: number): boolean {
  const id = w.room(x, z); if (id >= 0) return seen.has(id); let near = w.map.rooms[0]!, bd = Infinity; for (const r of w.map.rooms) { const d = dist(r.x, r.z, x, z) - r.r; if (d < bd) { bd = d; near = r; } } return seen.has(near.id) || near.links.some((n) => seen.has(n));
}
/** Mehr kann ein Lauf dieser Länge nicht abgeworfen haben; großzügig, denn hier geht es um Erfundenes, nicht um Glück (Messwerte in tests/handover.test.ts). */
export function lootCaps(w: World, time: number, cleared: number) {
  const k = rewardScale(w) * (1 + (w.mem.level - 1) * 0.14), rooms = cleared + 2 + /* auf der Kette wachsen geräumte Glieder nach */ (w.state.run.climb ? Math.floor(time / 30) : 0), busy = Math.min(rooms, 2 + time / 12);
  return { xp: Math.round(600 * k * busy), gold: Math.round(350 * k * busy), other: Math.round(45 * k * busy), items: Math.ceil(6 * busy), kills: Math.ceil(24 * busy), boons: Math.ceil(2 + 2 * busy), potions: 3 + Math.ceil(busy) };
}
function takeLoot(w: World, raw: Raw, caps: ReturnType<typeof lootCaps>, o: TakeDeps): RunPlayerLoot {
  const items: ItemInstance[] = [], uids = new Set<string>(), top = areaLevel(w), res: RunPlayerLoot['resources'] = {}, claimed = new Set(list(raw.claimed, 1000));
  for (const r of list(raw.items, caps.items)) { const it = o.repair(r); if (!it || !text(it.uid) || uids.has(it.uid) || it.itemLevel > top || it.upgrade || it.rerolls) continue; uids.add(it.uid); items.push(it); }
  for (const id of RESOURCE_IDS) { const n = Math.round(amount(obj(raw.resources)[id], id === 'gold' ? caps.gold : caps.other)); if (n) res[id] = n; }
  // Was der Charakter schon trägt oder besitzt, ist kein Fund mehr, gleich was der Browser sagt: sonst käme es bei der Abrechnung ein zweites Mal.
  const mine = items.filter((i) => claimed.has(i.uid) || o.known.has(i.uid)).map((i) => i.uid);
  return { xp: Math.round(amount(raw.xp, caps.xp)), resources: res, items, kills: Math.round(amount(raw.kills, caps.kills)), damage: amount(raw.damage, 1e12), healing: amount(raw.healing, 1e12), downs: Math.round(amount(raw.downs, 1e4)), ...(mine.length ? { claimed: mine } : null) };
}
/** Trägt den Fortschritt in eine frische Welt ein, in der bisher nur `a` steht. */
export function takeHandover(w: World, a: Actor, h: Handover, o: TakeDeps): void {
  const s = w.state, run = s.run, raw = h.run as Raw, mem = obj(h.world.mem), from = s.interactables.length, time = amount(raw.time, 6 * 3600);
  // Beide Uhren gehen im Alleinlauf gleich; damit gelten Fristen (Schwüre, Sperren) unverändert weiter. Der Zufall darf nicht noch einmal von vorn beginnen.
  s.time = run.time = time; w.rng = new Rng(hash2(s.spec.seed, 0x51ab ^ Math.round(time * 60))); w.mem.arrived = true;
  // Wachen laufen heraus: Ein Raum kann vom Nachbarn aus geräumt sein, ohne dass ihn jemand betrat.
  const seen = walked(w, raw.discovered), cleared = new Set(list(raw.cleared, 200).filter((id) => { const r = roomById(w, id); return !!r && r.type !== 'boss' && (seen.has(id) || r.links.some((n) => seen.has(n))); })), quick = Math.floor(3 + time / 4);
  run.discovered = [...seen]; run.cleared = [...cleared].slice(0, quick) as number[]; for (const id of run.cleared) w.mem.spawned[id] = true;
  // ---- Dinge
  const group = (g: unknown, kind: Interactable['kind']) => s.interactables.filter((i) => i.kind === kind && i.data.group === g), used = new Map<number, Thing>(), chests: Chest[] = [];
  for (const t of list(h.world.things, 2000)) { if (Number.isInteger(t?.n) && t.n >= 0 && t.n < from) used.set(t.n, t); else if (Number.isInteger(t?.chest)) chests.push(t); }
  const events = obj(mem.events), memos = eventsOf(w);
  s.interactables.forEach((i, n) => {
    const def = eventDef(i.data.event), k = def?.keep, t = used.get(n), e = obj(events[n]), all = sift(e.all, k?.all) ?? {}, own = sift(e.own, k?.own); if (!t && !Object.keys(all).length && !own) return;
    Object.assign(i.data, sift(t?.d, k?.data)); if (Object.keys(all).length) memos[`${i.id}:0`] = all; if (own) memos[`${i.id}:${a.id}`] = own; if (!t) return;
    if (i.kind === 'firebowl') { if (t.s === 1 && reached(w, seen, i.x, i.z)) { i.state = 1; i.prompt = ''; } return; } // brennt weiter
    if (i.kind === 'ice_door') { if (t.s === 2 && !i.data.exit && !i.data.shut && reached(w, seen, i.x, i.z)) { const m = obj(mem.doors); i.state = 2; i.prompt = ''; run.doors = [i.data.door]; if (m.clean === 1) run.doorsClean = 1; const n = int(0, 60)(m.tricked) as number | undefined; if (n) run.tricked = n; } return; } // schon befreit
    if (isCover(i)) { if (t.s === 1 && reached(w, seen, i.x, i.z)) setCover(w, i, true); return; }
    if (!def) { if (t.s === 2 && SIMPLE.includes(i.kind)) i.state = 2; return; } if (t.s === 2) { i.state = 2; return; }
    if (t.s !== 1 || !k?.live) return; if (onMap(w, t) && isFree(w, t.x, t.z, 0.2) && reached(w, seen, t.x, t.z)) { i.x = t.x; i.z = t.z; }
    i.state = 1; memos[`${i.id}:0`] = all; if (!k.live(w, i, all, a)) { i.state = 0; i.x = w.map.interactables[n]!.x; i.z = w.map.interactables[n]!.z; delete i.data.round; }
  });
  for (const n of list(mem.lore, 500)) { const i = Number.isInteger(n) && n < from ? s.interactables[n] : undefined; if (i?.kind === 'lore') { (w.mem.loreRead ??= {})[i.id] = [a.id]; i.state = 2; } }
  // ---- Was daraus folgt: Tore, Siegel, Geheimnisse
  const free = (id: number) => { const g = s.gates.find((x) => x.id === id); if (g) g.closed = false; };
  for (const i of s.interactables) {
    if (i.state === 2 && (i.kind === 'secret_wall' || i.kind === 'sealed_gate')) { free(i.data.gate); run.secrets++; if (i.kind === 'sealed_gate') for (const p of group(i.data.group, 'rune_plate')) p.state = 2; }
    if (i.kind !== 'lever' || i.data.event) continue; const r = obj(obj(mem.runes)[i.data.group]), seq = order(i.data.runes)(r.order) as number[] | undefined, fails = (int(0, 99)(r.fails) as number | undefined) ?? 0;
    if (seq) (w.mem.runes ??= {})[i.data.group] = { order: seq, show: -1, t: 0, step: 0, over: new Set(), fails, phase: 'done' };
    if (i.state === 2) { run.secrets++; for (const p of group(i.data.group, 'rune_plate')) p.state = 2; for (const c of s.interactables) if (c.kind === 'chest' && c.data.sealed === i.data.group) { delete c.data.sealed; c.prompt = 'Truhe öffnen'; c.hold = 0.6; } } else if (fails) i.prompt = 'Runen erneut wecken';
  }
  for (const i of s.interactables) if (i.kind === 'chest' && i.data.sealed) i.state = 0;
  const keys = w.map.rooms.filter((r) => r.tags.includes('key')); w.mem.keysLeft = keys.filter((r) => !run.cleared.includes(r.id)).length; if (keys.length && w.mem.keysLeft <= 0) { const b = w.map.rooms.find((r) => r.type === 'boss'); if (b) setRoomGates(w, b.id, false); }
  // Truhen aus Kämpfen: höchstens eine je geräumtem Raum, nie die eines Bosses
  const had = new Set<number>(); for (const c of chests) { const r = roomById(w, c.room); if (!r || had.has(r.id) || !(run.cleared.includes(r.id) || restChest(w, r.id, c.chest)) || !onMap(w, c) || dist(c.x, c.z, r.x, r.z) > r.r + 2 || c.chest < 1 || (c.chest > 3 && !restChest(w, r.id, c.chest))) continue; had.add(r.id); const p = isFree(w, c.x, c.z, 0.3) ? c : w.freeSpot(c.x, c.z, 0.8, r); w.addInteractable({ kind: 'chest', x: p.x, z: p.z, rot: 0, radius: 0.8, state: c.s === 2 ? 2 : 0, prompt: 'Truhe öffnen', hold: 0.6, roomId: r.id, data: { tier: c.chest } }); }
  // ---- Merker der Regie
  w.mem.lastKind = oneOf(KINDS)(mem.lastKind); const [ecl, dan] = list(mem.mood, 2); s.mood.eclipse = amount(ecl, 1); s.mood.danger = amount(dan, 1);
  const pity = int(0, 200)(mem.pity); if (pity !== undefined) (w.mem.pity ??= {})[a.id] = pity; for (const [k, v] of Object.entries(obj(mem.turns)).slice(0, 60)) if (text(k) && int(0, 1e6)(v) !== undefined) (w.mem.talkTurn ??= {})[`${a.id}:${k}`] = v;
  const known = new Set(a.setup?.story ?? []); for (const f of list(mem.story, 200)) known.delete(f); (w.mem.storyBefore ??= {})[a.id] = known;
  // ---- Beute und Figur
  const caps = lootCaps(w, time, run.cleared.length); run.loot[a.id] = takeLoot(w, h.loot as Raw, caps, o);
  let left = caps.boons; const boons = new Map<string, number>(); for (const b of list(raw.boons, 100)) { const d = Boons.find(String(b?.id)); if (!d || boons.has(d.id) || (d.classId && d.classId !== a.setup?.classId) || !Number.isInteger(b.rank) || b.rank < 1) continue; const rank = Math.min(b.rank, d.maxRank, left); if (rank > 0) { boons.set(d.id, rank); left -= rank; } }
  run.boons[a.id] = [...boons].map(([id, rank]) => ({ id, rank })); recomputeStats(w, a);
  const sum: Partial<Record<RunEffectId, number>> = {}; for (const e of list(mem.fx, 60)) { const id = e?.id as RunEffectId; if (!Object.hasOwn(FX_MAX, String(id)) || typeof e.value !== 'number' || !(e.value > 0)) continue; const v = Math.min(e.value, FX_MAX[id] - (sum[id] ?? 0)); if (v > 1e-9) { sum[id] = (sum[id] ?? 0) + v; runEffect(w, a, id, v); } }
  Object.assign(a.mem, sift(mem.used, USED)); const locks = obj(mem.locks); for (const k of LOCKS) if (num(0, time + 600)(locks[k]) !== undefined) a.mem[k] = locks[k];
  const p = h.hero as Raw, there = onMap(w, p) && isFree(w, p.x, p.z, a.radius) && reached(w, seen, p.x, p.z), room = w.map.rooms.find((r) => r.type === 'start')!, at = there ? p : w.freeSpot(room.x, room.z, a.radius);
  a.x = a.px = at.x; a.z = a.pz = at.z; if (num(-10, 10)(p.f) !== undefined) a.facing = a.pf = p.f; a.hp = Math.max(1, amount(p.hp, a.stats.maxHp)); a.energy = amount(p.energy, a.stats.maxEnergy); a.ult = amount(p.ult, 100); a.potions = Math.round(amount(p.potions, (a.setup?.potions ?? 3) + caps.potions));
  takeStages(w, a, obj(mem.stages), time);
  if (isCold(w)) takeCold(w, a, obj(mem.cold), time);
  if (run.quest) { const q = obj(raw.quest); resumeQuest(w, a, list(q.done, 9), int(0, 999)(q.note) as number | undefined, (id) => seen.has(id), list(q.moved, 9).filter((o) => Number.isInteger(o?.n) && onMap(w, o) && isFree(w, o.x, o.z, 0.2) && reached(w, seen, o.x, o.z)).map((o) => ({ n: o.n, x: o.x, z: o.z }))); }
  // Licht: Offene Plätze sind geprüft, die Sonne steht höchstens so hoch, wie Zeit und Plätze hergeben; geruht haben höchstens so viele, wie gefallen sein können.
  if (isMorning(w)) { run.opened = covers(w).filter((i) => i.state === 1).length; run.rested = Math.round(amount(raw.rested, Math.min(caps.kills, run.loot[a.id]!.kills))); }
  w.mem.goalT = 0;
}
