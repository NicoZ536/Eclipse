/**
 * Umzug einer Mission: die Figuren, von denen Blaupausen und eigene Karten wissen. Der Server stellt Gegner sonst selbst neu auf; diese hier sollen dieselben bleiben.
 * Mit geht, wer in einer Variable, Liste oder einem laufenden Ablauf steht, wem eine Blaupause gehört, wer von einer gerufen wurde oder zu einem eigenen Spawnpunkt zählt.
 * Gehört so jemand zum Kampf eines Raums, geht der ganze Trupp mit: Beginnt der Server dort seinen Kampf, übernimmt dieser die Figuren, statt neue zu stellen (`adoptFights`).
 * Der Stand kommt vom Browser und ist deshalb begrenzt: keine Bosse, keine höhere Stufe, als hier vorkommen kann, kein Trupp in schon geräumten Räumen über die übliche Zahl Verirrter hinaus.
 */
import type { CompanionId, EliteModId, EnemyId, SummonId } from '../../../contracts/ids';
import type { Actor } from '../../../contracts/sim';
import { isFree } from '../../../sim/movement';
import { Companions, EliteMods, Enemies, Summons } from '../../../sim/registry';
import type { World } from '../../../sim/World';
import type { Carry, Raw } from '../../../sim/world/carry';
import { type Fight, fightsOf, roomById } from '../../../sim/world/encounters';

/** Merker an der Figur: von einer Blaupause gerufen */ export const CALLED = 'called';
/** So viele ziehen höchstens um, so viele Wellen eines Kampfs, so viele Verirrte bleiben je geräumtem Raum */ const MOST = 60, WAVE = 40, STRAYS = 3;
/** Wer weiß von welchen Figuren? Blaupausen und Szene tragen sich ein. `top` nennt die höchste Stufe, in der sie selbst Gegner rufen; 0 = sie rufen keine. */
interface Knower { ids(w: World): Iterable<number>; top(w: World): number }
const knowers = new Map<string, Knower>();
export const addKnower = (id: string, k: Knower): void => { knowers.set(id, k); };

const STATS = ['power', 'armor', 'resist', 'moveSpeed', 'attackSpeed', 'critChance', 'cdr', 'healPower'] as const, round = (v: number) => Math.round(v * 1000) / 1000;
const obj = (v: unknown): Raw => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : {}), list = (v: unknown, max: number): Raw[] => (Array.isArray(v) ? v.slice(0, max).map(obj) : []);
const num = (v: unknown, lo: number, hi: number, or: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or);

// ---------------------------------------------------------------- Abgeben
const movable = (a: Actor | undefined): a is Actor => !!a && !a.dead && a.kind !== 'player' && !a.boss && !a.midboss && (a.kind === 'enemy' || !!a.mem[CALLED]);
/** Alle, die mitkommen, in fester Reihenfolge: Ihr Platz ist drüben ihre Nummer. */
export function rosterOf(w: World): Actor[] {
  const known = new Set<number>(w.state.actors.filter((a) => a.mem[CALLED]).map((a) => a.id)); for (const k of knowers.values()) for (const id of k.ids(w)) known.add(id);
  for (const f of fightsOf(w)) if (!f.done && f.ids.some((id) => known.has(id) && movable(w.actor(id)))) for (const id of f.ids) known.add(id);
  return w.state.actors.filter((a) => known.has(a.id) && movable(a)).slice(0, MOST);
}
function give(w: World): Raw | null {
  const l = rosterOf(w); if (!l.length) return null; const at = new Map(l.map((a, n) => [a.id, n])), fights = fightsOf(w).filter((f) => !f.done && f.ids.some((id) => at.has(id)));
  return {
    list: l.map((a) => ({ kind: a.kind, def: a.defId, x: round(a.x), z: round(a.z), f: round(a.facing), level: a.level, hp: round(a.hp / a.stats.maxHp), top: a.stats.maxHp, shield: Math.round(a.shield), stats: Object.fromEntries(STATS.map((k) => [k, a.stats[k]])), ...(a.elite.length ? { elite: a.elite } : {}), name: a.name, ...(a.team === (a.kind === 'enemy' ? 'foes' : 'heroes') ? {} : { turned: true }),
      ...(a.mem[CALLED] ? { called: true } : {}), ...(a.mem.grown ? { grown: a.mem.grown } : {}), ...(a.mem.brain === 'blaupause' ? { order: a.mem.order ?? {} } : {}), ...(a.mem.packSpawn ? { spawn: a.mem.packSpawn } : {}), ...(a.mem.risen ? { risen: true } : {}), ...(typeof a.mem.place === 'number' ? { place: a.mem.place } : {}), ...(a.kind === 'summon' ? { life: round(a.mem.life ?? 0) } : {}) })),
    fights: fights.map((f) => ({ room: f.roomId, wave: f.wave, of: f.waves[f.wave - 1]?.length ?? 0, foes: f.ids.flatMap((id) => at.get(id) ?? []), wait: f.waiting.map((q) => ({ id: q.s.id, k: q.k, ...(q.s.elite?.length ? { elite: q.s.elite } : {}), ...(q.hp ? { hp: round(q.hp) } : {}) })) })),
  };
}

// ---------------------------------------------------------------- Übernehmen
interface Waits { id: EnemyId; elite?: EliteModId[]; k: number; hp?: number }
/** Trupp, der auf den Beginn seines Kampfs wartet */ interface Troop { room: number; wave: number; of: number; ids: number[]; wait: Waits[] }
const arrived = new WeakMap<World, readonly (number | undefined)[]>(), troops = (w: World): Troop[] => (w.mem.packTroops as Troop[] | undefined) ?? [];
/** Neue Kennung zu einer Nummer der Liste */ export const arrivalOf = (w: World, n: number): number | undefined => arrived.get(w)?.[n];

const elites = (v: unknown): EliteModId[] => (Array.isArray(v) ? [...new Set(v)].filter((e): e is EliteModId => typeof e === 'string' && !!EliteMods.find(e)).slice(0, 3) : []);
function settle(w: World, hero: Actor, r: Raw, top: number): Actor | undefined {
  const x = num(r.x, 0, w.map.w, hero.x), z = num(r.z, 0, w.map.h, hero.z), def = String(r.def), level = Math.round(num(r.level, 1, top, top)); let a: Actor;
  if (r.kind === 'companion') { if (!Companions.find(def)) return undefined; a = w.addCompanion(hero.id, def as CompanionId, level); }
  else if (r.kind === 'summon') { if (!Summons.find(def)) return undefined; a = w.spawnSummon(def as SummonId, hero, x, z, num(r.life, 0.1, 600, 1)); }
  else { const d = Enemies.find(def); if (!d || d.boss || d.midboss) return undefined; a = w.spawnEnemy(def as EnemyId, x, z, { level, elite: elites(r.elite), look: 'none', roomId: w.room(x, z) }); }
  if (isFree(w, x, z, a.radius)) { a.x = a.px = x; a.z = a.pz = z; } a.facing = a.pf = num(r.f, -10, 10, a.facing);
  /* Verstärkt oder geschwächt: in den Grenzen der Bausteine */ const own = obj(r.stats), from = a.stats.maxHp; a.stats.maxHp = Math.max(1, Math.round(num(r.top, from / 20, from * 20, from))); for (const k of STATS) { const was = a.stats[k]; a.stats[k] = k === 'resist' || k === 'critChance' || k === 'cdr' ? num(own[k], -1, 1, was) : num(own[k], was / 20, Math.max(was, 1) * 20, was); }
  a.hp = Math.max(1, a.stats.maxHp * num(r.hp, 0, 1, 1)); a.shield = num(r.shield, 0, a.stats.maxHp * 2, 0); if (typeof r.name === 'string' && r.name && r.name.length <= 60) a.name = r.name; if (r.turned === true) a.team = a.team === 'foes' ? 'heroes' : 'foes'; if (r.risen === true) a.mem.risen = true; if (r.place !== undefined) a.mem.place = Math.round(num(r.place, 0, 99, 0)); if (r.called === true) a.mem[CALLED] = true;
  const grown = num(r.grown, 0.3, 3, 0); if (grown) { a.scale *= grown; a.radius = Math.min(2.5, a.radius * grown); a.mem.grown = grown; }
  if (r.order) { const o = obj(r.order), to = typeof o.x === 'number' && typeof o.z === 'number'; a.mem.brain = 'blaupause'; a.mem.order = { ...(to ? { x: num(o.x, 0, w.map.w, a.x), z: num(o.z, 0, w.map.h, a.z) } : {}), speed: num(o.speed, 0.1, 3, 1) }; }
  return a;
}
function take(w: World, hero: Actor, raw: Raw): void {
  const l = list(raw.list, MOST); if (!l.length) return; const called = Math.max(0, ...[...knowers.values()].map((k) => k.top(w))), base = (w.mem.level as number) || 1, { cleared } = w.state.run, inFight = new Map<number, number>(), keep: Troop[] = [];
  for (const f of list(raw.fights, 30)) { const r = typeof f.room === 'number' ? roomById(w, f.room) : undefined; if (!r || r.type === 'boss' || cleared.includes(r.id) || keep.some((t) => t.room === r.id)) continue; const foes = (Array.isArray(f.foes) ? f.foes : []).filter((n): n is number => Number.isInteger(n) && n >= 0 && n < l.length && !inFight.has(n)).slice(0, WAVE); for (const n of foes) inFight.set(n, r.id); keep.push({ room: r.id, wave: Math.round(num(f.wave, 1, 99, 1)), of: Math.round(num(f.of, foes.length, WAVE, foes.length)), ids: foes, wait: list(f.wait, WAVE).flatMap((q): Waits[] => { const d = Enemies.find(String(q.id)); return d && !d.boss && !d.midboss ? [{ id: d.id as EnemyId, k: Math.round(num(q.k, 0, 99, 0)), ...(elites(q.elite).length ? { elite: elites(q.elite) } : {}), ...(typeof q.hp === 'number' ? { hp: num(q.hp, 0.01, 1, 1) } : {}) }] : []; }) }); }
  let strays = (cleared.length + 1) * STRAYS; const ids = l.map((r, n) => { const own = called > 0 && (r.called === true || typeof r.spawn === 'string'); if ((r.kind !== 'enemy' && !own) || (!own && !inFight.has(n) && strays-- <= 0)) return undefined; const a = settle(w, hero, r, own ? Math.max(base, called) : base); if (a && typeof r.spawn === 'string' && r.spawn.length <= 60) a.mem.packSpawn = r.spawn; const room = inFight.get(n); if (a && room !== undefined) a.mem.roomId = room; return a?.id; });
  arrived.set(w, ids); if (keep.length) w.mem.packTroops = keep.map((t) => ({ ...t, ids: t.ids.flatMap((n) => ids[n] ?? []) }));
}
/** Nach jedem Schritt: Hat in einem Raum mit mitgebrachtem Trupp der Kampf begonnen, gehört er ab jetzt diesem Trupp. Was der Server dafür eben aufstellte, verschwindet, ehe es jemand sieht. */
export function adoptFights(w: World): void {
  const l = troops(w); if (!l.length) return;
  for (const f of fightsOf(w)) { const t = f.done ? undefined : l.find((x) => x.room === f.roomId); if (!t) continue; enlist(w, f, t); w.mem.packTroops = troops(w).filter((x) => x !== t); } if (!troops(w).length) delete w.mem.packTroops;
}
function enlist(w: World, f: Fight, t: Troop): void {
  const fresh = new Set(f.ids); for (const id of fresh) w.removeActor(id); for (let i = w.events.length - 1; i >= 0; i--) { const e = w.events[i]!; if (e.type === 'spawn' && fresh.has(e.actorId)) w.events.splice(i, 1); }
  f.wave = Math.min(t.wave, f.waves.length); const all = t.ids.flatMap((id) => { const a = w.actor(id); return a && !a.dead ? [a] : []; }); f.waves[f.wave - 1] = Array.from({ length: Math.max(1, t.of) }, (_, k) => ({ id: (all[k]?.defId ?? t.wait[0]?.id ?? f.waves[f.wave - 1]![0]?.id ?? 'lost') as EnemyId })); f.ids = all.map((a) => a.id);
  f.waiting = t.wait.map(({ id, elite, ...q }) => ({ s: { id, ...(elite ? { elite } : {}) }, of: Math.max(1, t.of), base: 0, visible: false, ...q }));
  for (const [k, a] of all.entries()) { if (f.active) a.mem.alert = true; if (!f.onSpawn) continue; /* Der Anlass des Kampfs richtet seine Leute ein; ihre Werte brachten sie schon mit */ const stats = { ...a.stats }, { hp } = a; f.onSpawn(w, a, a.mem.place ?? k); Object.assign(a.stats, stats); a.hp = hp; }
}
export const folkCarry: Carry = { id: 'figuren', mem: ['packTroops'], give, take: (w, a, raw) => take(w, a, raw) };
