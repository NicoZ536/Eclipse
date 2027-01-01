import type { EliteModId, EnemyId } from '../../../contracts/ids';
import type { Actor } from '../../../contracts/sim';
import { exact } from '../../../core/exact';
import { hypot } from '../../../core/math';
import type { World } from '../../../sim/World';
import { dealDamage, healActor } from '../../../sim/combat/damage';
import { EliteMods, Enemies } from '../../../sim/registry';
import type { Vec } from '../../shape/scene';
import type { LevelMap } from '../../../contracts/sim';
import { type Stage, type Thing, stageOf } from './place';
import type { Carry } from '../../../sim/world/carry';
import { addKnower, arrivalOf, rosterOf } from '../folk';
import { claimRooms, playFights, syncRooms } from './fights';
import { type Lock, OWN, freshId, promptOf, sealUse, syncUses, useOf } from './things';
import { dress, sameWorth, worthOf } from './worth';
import { roomNamed } from './yard';

/** Ablauf eigener Auslöser und Spawnpunkte. Läuft nur dort, wo die Welt gerechnet wird; alle anderen bekommen Figuren und Ereignisse wie sonst auch. */
interface SpawnState { on: boolean; wave: number; next: number; ids: number[]; done: boolean }
interface TriggerState { inside: number[]; fired: number; last: number; due: { at: number; who: number[] }[] }
interface Memory { spawns: Record<string, SpawnState>; triggers: Record<string, TriggerState>; /** Schloss → war zuletzt erfüllt */ locks: Record<string, boolean>; /** Ding → so oft benutzt */ used: Record<string, number> }
const memory = (w: World): Memory => (w.mem.packScene ??= { spawns: {}, triggers: {}, locks: {}, used: {} });
/** So viele Gegner eines Spawnpunkts stehen höchstens zugleich */ export const CROWD = 40;

/** Liegt der Punkt im Bereich? `size` = Durchmesser bzw. Kantenlängen */
export function within(t: { at: Vec; rot: Vec; size: Vec; p: { form?: unknown } }, x: number, z: number): boolean {
  const dx = x - t.at[0], dz = z - t.at[2]; if (t.p.form !== 'box') { const a = t.size[0] / 2, b = t.size[2] / 2; if (a === b) return dx * dx + dz * dz <= a * a; const r = (t.rot[1] * Math.PI) / 180, c = exact.cos(r), s = exact.sin(r), u = dx * c - dz * s, v = dx * s + dz * c; return (u / a) ** 2 + (v / b) ** 2 <= 1; }
  const r = (t.rot[1] * Math.PI) / 180, c = exact.cos(r), s = exact.sin(r); return Math.abs(dx * c - dz * s) <= t.size[0] / 2 && Math.abs(dx * s + dz * c) <= t.size[2] / 2;
}

/** Gibt es hier etwas, das mitläuft? */ export const lively = (s: Stage): boolean => s.things.length > 0 || s.locks.length > 0 || s.then.size > 0 || s.fights.size > 0 || !!s.title;
export function playScene(w: World): void {
  const stage = stageOf(w.map), { things, locks, then } = stage; if (!lively(stage)) return; const m = memory(w); playFights(w); /* Auf eigenen Karten gibt es kein Ziel, außer man baut einen Boss oder Siegelraum */ if (stage.title && !w.map.rooms.some((r) => r.type === 'boss' || r.type === 'elite') && !w.state.run.bossId) { w.state.run.objective = stage.title; w.state.run.goal = null; }
  for (const t of things) { if (t.kind === 'trigger') trigger(w, m, t); else if (t.kind === 'spawn') spawn(w, m, t); }
  for (const l of locks) lock(w, m, stage, l); for (const [ref, to] of then) follow(w, m, stage, ref, to);
}

// ---- Schlösser an Toren, Truhen und Schaltern
function met(w: World, m: Memory, stage: Stage, l: Lock): boolean {
  switch (l.opens) {
    case 'room': { const r = roomNamed(w.map, stage.rooms, l.by); return !!r && w.state.run.cleared.includes(r.id); } case 'spawn': { const s = m.spawns[String(l.by).slice(5)]; return !!s?.done && !s.ids.length; }
    case 'lever': return (useOf(w, String(l.by))?.state ?? 0) >= 1; case 'key': return !!w.mem.packKeys?.[String(l.by)]; default: return false;
  }
}
function lock(w: World, m: Memory, stage: Stage, l: Lock) { if (l.opens === 'script') return; const now = met(w, m, stage, l), was = m.locks[l.ref] ?? false; if (now === was) return; m.locks[l.ref] = now; setLock(w, l.ref, !now); }
/** Schließt oder öffnet ein Tor, eine Truhe oder einen Schalter: für Auslöser, Skripte und den Editor */
export function setLock(w: World, ref: string, closed: boolean): boolean {
  const stage = stageOf(w.map), i = stage.gates.get(ref), g = i === undefined ? undefined : w.state.gates[i]; if (g) { if (g.closed === closed) return false; g.closed = closed; if (g.look !== 'hidden') w.emit({ type: 'gate', gateId: g.id, closed }); else if (!closed) { const wall = useOf(w, `${ref}#1`); if (wall) wall.state = 2; } return true; }
  const t = stage.things.find((q) => q.ref === ref), q = useOf(w, ref); if (!t || !q || !sealUse(q, closed, promptOf(t))) return false; if (!closed) w.emit({ type: 'fx', fx: 'seal_break', x: q.x, z: q.z, r: 1.6, element: 'arcane' }); return true;
}
/** Startet den Auslöser eines Dings, sobald es benutzt wurde */
function follow(w: World, m: Memory, stage: Stage, ref: string, to: string) {
  const t = stage.things.find((q) => q.ref === ref), i = useOf(w, ref), n = t?.p.what === 'key' ? (w.mem.packKeys?.[ref] ? 1 : 0) : i ? (Number(i.data.told ?? 0) || (i.state >= (t?.p.what === 'event' ? 2 : 1) ? 1 : 0)) : m.used[ref] ?? 0, was = m.used[ref] ?? 0; m.used[ref] = n; if (n <= was) return;
  const q = stage.things.find((o) => o.ref === to && o.kind === 'trigger'); if (q) act(w, m, q, w.players.map((a) => a.id));
}
/** Neue Fassung der Karte: Tore und Benutzbares der laufenden Welt ziehen nach. */
export function syncWorld(w: World, old: LevelMap, next: LevelMap): void {
  const m = memory(w), a = stageOf(old), b = stageOf(next), from = new Map([...b.gates].map(([ref, n]) => [n, a.gates.get(ref)] as const)), list = w.state.gates.slice(), locks = JSON.stringify;
  next.gates.forEach((g, i) => {
    /* Tore der Karte behalten ihre Nummer, eigene findet man über ihren Namen */ const k = from.has(i) ? from.get(i) ?? (i < old.gates.length && !a.gates.size ? i : undefined) : i, live = k === undefined ? undefined : list[k], was = k === undefined ? undefined : old.gates[k]; if (!live || !was) { w.state.gates[i] = { ...g, id: freshId(w) }; return; }
    const closed = live.closed; Object.assign(live, { x: g.x, z: g.z, rot: g.rot, len: g.len, look: g.look, roomId: g.roomId, also: g.also }); if (g.closed !== was.closed && closed !== g.closed) { live.closed = g.closed; if (g.look !== 'hidden') w.emit({ type: 'gate', gateId: live.id, closed: g.closed }); } w.state.gates[i] = live;
  }); w.state.gates.length = next.gates.length;
  syncRooms(w, old, next); claimRooms(w);
  syncSpawns(w, m, a.things, b.things);
  // Geänderte Bedingungen werden neu geprüft, von geschlossen aus
  const before = new Map(a.locks.map((l) => [l.ref, locks(l)])); for (const l of b.locks) if (before.get(l.ref) !== locks(l)) { delete m.locks[l.ref]; setLock(w, l.ref, true); } for (const l of a.locks) if (!b.locks.some((q) => q.ref === l.ref)) delete m.locks[l.ref];
  syncUses(w, old, next, (ref) => { delete m.used[ref]; delete m.locks[ref]; if (w.mem.packKeys) delete w.mem.packKeys[ref]; });
}

// ---- Auslöser
function trigger(w: World, m: Memory, t: Thing) {
  const s = (m.triggers[t.id] ??= { inside: [], fired: 0, last: -1e9, due: [] }), { p } = t, now = w.state.time;
  const l = p.who === 'foes' ? w.state.actors.filter((a) => a.kind === 'enemy' && !a.dead) : (p.who === 'heroes' ? w.heroes : w.players).filter((a) => !a.dead), here = l.filter((a) => within(t, a.x, a.z)).map((a) => a.id);
  const hit = p.on === 'leave' ? s.inside.filter((id) => !here.includes(id)) : p.on === 'stay' ? here : here.filter((id) => !s.inside.includes(id)); s.inside = here;
  if (hit.length && (!p.times || s.fired < Number(p.times)) && now - s.last >= Number(p.every)) { s.fired++; s.last = now; s.due.push({ at: now + Number(p.delay), who: hit }); }
  while (s.due.length && s.due[0]!.at <= now) act(w, m, t, s.due.shift()!.who);
}
/** Führt alles aus, was am Auslöser steht. Der Editor ruft es auch von Hand. */
function act(w: World, m: Memory, t: Thing, who: readonly number[]) {
  const { p } = t, stage = stageOf(w.map), of = (ref: unknown) => stage.things.find((q) => q.ref === ref), actors = who.map((id) => w.actor(id)).filter((a): a is Actor => !!a && !a.dead);
  if (p.text) for (const a of w.players) w.emit({ type: 'toast', playerId: a.id, text: String(p.text), tone: p.tone as 'info' });
  if (p.spawn) { const q = of(p.spawn); if (q) startSpawn(m, q.id); }
  if (p.gate) { const ref = String(p.gate), i = stage.gates.get(ref), shut = i === undefined ? !!useOf(w, ref)?.data.sealed : !!w.state.gates[i]?.closed; setLock(w, ref, p.gateDo === 'close' || (p.gateDo === 'toggle' && !shut)); }
  for (const a of actors) {
    if (p.heal) healActor(w, null, a, (a.stats.maxHp * Number(p.heal)) / 100); if (p.hurt) dealDamage(w, null, a, { amount: (a.stats.maxHp * Number(p.hurt)) / 100, flat: true, raw: true, unblockable: true, element: 'physical', x: t.at[0], z: t.at[2] });
    if (p.to) { const q = of(p.to); if (q && !a.dead) { const at = w.freeSpot(q.at[0], q.at[2], a.radius); a.x = a.px = at.x; a.z = a.pz = at.z; a.vx = a.vz = a.kx = a.kz = 0; w.emit({ type: 'fx', fx: 'portal', x: at.x, z: at.z, r: 1.4, element: 'arcane' }); } }
  }
  if (Number(p.shake)) w.emit({ type: 'shake', x: t.at[0], z: t.at[2], power: Number(p.shake) });
  if (p.sound || p.camera) w.emit({ type: 'cue', id: t.id, x: t.at[0], z: t.at[2] });
}
/** Von Hand auslösen (Editor), als stünden alle Spieler darin */
export function fireTrigger(w: World, id: string): void { const t = stageOf(w.map).things.find((q) => q.id === id && q.kind === 'trigger'); if (!t) throw new Error('Diesen Auslöser gibt es in der laufenden Szene nicht.'); act(w, memory(w), t, w.players.map((a) => a.id)); }

// ---- Spawnpunkte
function startSpawn(m: Memory, id: string) { const s = m.spawns[id]; if (!s || s.done) m.spawns[id] = { on: true, wave: 0, next: 0, ids: [], done: false }; else s.on = true; }
export function fireSpawn(w: World, id: string): void { if (!stageOf(w.map).things.some((q) => q.id === id && q.kind === 'spawn')) throw new Error('Diesen Spawnpunkt gibt es in der laufenden Szene nicht.'); const m = memory(w); delete m.spawns[id]; startSpawn(m, id); }
/** Räumt die Gegner eines Spawnpunkts weg und setzt ihn zurück; ohne `id` alle */
export function clearSpawns(w: World, id?: string): void { const m = memory(w); for (const a of w.state.actors.filter((q) => q.mem.packSpawn && (!id || q.mem.packSpawn === id))) w.removeActor(a.id); if (id) delete m.spawns[id]; else { m.spawns = {}; m.triggers = {}; } }
export const spawnInfo = (w: World, id: string): SpawnState | undefined => (w.mem.packScene as Memory | undefined)?.spawns[id];

/** Geänderte Spawnpunkte wirken sofort, auch in der Pause: Werte an den lebenden Gegnern, alles andere durch neue Gegner, solange der erste Trupp noch vollzählig steht. */
function syncSpawns(w: World, m: Memory, old: readonly Thing[], next: readonly Thing[]) {
  const was = new Map(old.filter((t) => t.kind === 'spawn').map((t) => [t.id, t])), alive = (id: string) => (m.spawns[id]?.ids ?? []).map((n) => w.actor(n)).filter((a): a is Actor => !!a && !a.dead);
  for (const t of next) {
    if (t.kind !== 'spawn') continue; const from = was.get(t.id); was.delete(t.id);
    if (from && from !== t) {
      const list = alive(t.id), [dx, dz] = [t.at[0] - from.at[0], t.at[2] - from.at[2]], fresh = m.spawns[t.id]?.wave === 1 && list.length > 0 && list.length === m.spawns[t.id]!.ids.length;
      if (!!t.hidden !== !!from.hidden || (fresh && TROOP.some((k) => t.p[k] !== from.p[k]))) clearSpawns(w, t.id);
      else { if (fresh && (dx || dz)) for (const a of list) { a.x = a.px = a.x + dx; a.z = a.pz = a.z + dz; a.mem.homeX += dx; a.mem.homeZ += dz; } const v = worthOf(t.p); if (!sameWorth(v, worthOf(from.p))) for (const a of list) dress(a, v); }
    }
    if (t.p.when === 'start' && !m.spawns[t.id]) spawn(w, m, t, 'none');
  }
  for (const id of was.keys()) clearSpawns(w, id);
}
/** Angaben, die einen anderen Trupp ergeben */ const TROOP = ['enemy', 'count', 'radius', 'level', 'elite', 'when'];
function spawn(w: World, m: Memory, t: Thing, look: 'emerge' | 'none' = 'emerge') {
  const { p } = t, s = (m.spawns[t.id] ??= { on: false, wave: 0, next: 0, ids: [], done: false }); if (t.hidden) return;
  if (!s.on && !s.done) { if (p.when === 'start') s.on = true; else if (p.when === 'near') s.on = w.players.some((a) => !a.dead && hypot(a.x - t.at[0], a.z - t.at[2]) <= Number(p.near)); else if (p.when === 'after') s.on = !!stageOf(w.map).things.some((q) => q.ref === p.after && m.spawns[q.id]?.done && !m.spawns[q.id]!.ids.length); }
  if (s.ids.length) { s.ids = s.ids.filter((id) => { const a = w.actor(id); return a && !a.dead; }); if (!s.ids.length) s.next = w.state.time + Number(p.pause); } if (p.path) patrol(w, t, s.ids);
  if (!s.on || s.done || s.ids.length || w.state.time < s.next) return; const def = String(p.enemy) as EnemyId; if (!Enemies.find(def)) { s.done = true; return; }
  const n = Math.min(CROWD, Math.round(Number(p.count))), /* eine oder mehrere Eigenschaften, mit Komma getrennt */ elite = p.elite ? (String(p.elite).split(',').filter((e) => EliteMods.find(e)) as EliteModId[]) : [];
  for (let i = 0; i < n; i++) { const an = (i / n) * Math.PI * 2 + s.wave * 0.7, r = n > 1 ? Number(p.radius) * (0.45 + 0.55 * ((i * 0.618) % 1)) : 0, a = w.spawnEnemy(def, t.at[0] + exact.sin(an) * r, t.at[2] + exact.cos(an) * r, { level: Number(p.level) || (w.mem.level as number) || 1, elite, look }); s.ids.push(a.id); a.mem.packSpawn = t.id; dress(a, worthOf(p)); }
  if (++s.wave >= Number(p.waves)) s.done = true;
}
/** Streife: Der Ruhepunkt der Gegner wandert von Station zu Station; wer einen Helden bemerkt, verhält sich wie jeder andere. */
function patrol(w: World, t: Thing, ids: readonly number[]) {
  const stage = stageOf(w.map), way = stage.paths.get(String(t.p.path)); if (!way?.length) return; const back = stage.things.find((q) => q.ref === t.p.path)?.p.loop === 'back';
  for (const id of ids) {
    const a = w.actor(id); if (!a || a.mem.alert || a.action) continue; const m = a.mem, walk = (m.packWalk ??= { leg: 0, step: 1, until: -1 }) as { leg: number; step: number; /** Ende der Rast, -1 = unterwegs */ until: number }, at = way[walk.leg % way.length]!;
    if (hypot(a.x - at.x, a.z - at.z) < 1.4) { if (walk.until < 0) walk.until = w.state.time + at.wait; if (w.state.time >= walk.until) { walk.until = -1; if (way.length > 1) { if (back) { if (walk.leg + walk.step < 0 || walk.leg + walk.step >= way.length) walk.step = -walk.step; walk.leg += walk.step; } else walk.leg = (walk.leg + 1) % way.length; } } }
    const to = way[walk.leg % way.length]!; m.homeX = m.strollX = to.x; m.homeZ = m.strollZ = to.z; m.strolling = walk.until < 0; m.strollAt = w.state.time + 5;
  }
}

// ---- Umzug auf den Spielserver
type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : {}), count = (v: unknown, max = 1e6): number => (typeof v === 'number' && v >= 0 && v <= max ? Math.floor(v) : 0), when = (v: unknown, or: number): number => (typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e7 ? v : or);
addKnower('szene', {
  ids: (w) => Object.values((w.mem.packScene as Memory | undefined)?.spawns ?? {}).flatMap((s) => s.ids),
  top: (w) => Math.max(0, ...stageOf(w.map).things.filter((t) => t.kind === 'spawn').map((t) => Math.max(Number(t.p.level) || 0, (w.mem.level as number) || 1))),
});
/** Dinge eigener Karten, deren Zustand der Kern nicht kennt: eigene Schalter, Schlüssel und Personen, dazu alles Verschlossene */
const carried = (w: World): string[] => { const s = stageOf(w.map); return s.things.filter((t) => t.kind === 'thing').map((t) => t.ref); };
/** Spawnpunkte, Auslöser, Schlösser, Schlüssel und begonnene Kämpfe einer eigenen Karte. Ohne sie stünden drüben alle Besiegten wieder da, und jeder Auslöser wäre frisch. */
export const sceneCarry: Carry = {
  id: 'szene', mem: ['packScene', 'packKeys', 'packFights'],
  give(w, hero) {
    const stage = stageOf(w.map), m = w.mem.packScene as Memory | undefined; if (!m || !lively(stage)) return null; const at = new Map(rosterOf(w).map((a, n) => [a.id, n]));
    return {
      spawns: Object.fromEntries(Object.entries(m.spawns).map(([id, s]) => [id, { ...s, ids: s.ids.flatMap((n) => at.get(n) ?? []) }])), locks: m.locks, used: m.used, keys: w.mem.packKeys ?? {},
      triggers: Object.fromEntries(Object.entries(m.triggers).map(([id, t]) => [id, { fired: t.fired, last: t.last, in: t.inside.includes(hero.id), due: t.due.filter((d) => d.who.includes(hero.id)).map((d) => d.at) }])),
      gates: Object.fromEntries([...stage.gates].flatMap(([ref, n]) => { const g = w.state.gates[n]; return g ? [[ref, g.closed]] : []; })),
      things: Object.fromEntries(carried(w).map((ref) => { const i = useOf(w, ref); return [ref, i ? { s: i.state, p: i.prompt, sealed: !!i.data.sealed, told: i.data.told ?? 0 } : null]; })),
    };
  },
  take(w, hero, raw, time) {
    /* Geräumtes beginnt nicht von vorn, auch ohne weitere Angaben */ const { fights } = stageOf(w.map), begun = w.state.run.cleared.filter((id) => fights.has(id)); if (begun.length) w.mem.packFights = Object.fromEntries(begun.map((id) => [id, true])); if (!raw.spawns) return;
    const stage = stageOf(w.map), m = memory(w), of = (kind: string) => stage.things.filter((t) => t.kind === kind), locks = obj(raw.locks), used = obj(raw.used), keys = obj(raw.keys), gates = obj(raw.gates), things = obj(raw.things);
    for (const t of of('spawn')) { const s = obj(obj(raw.spawns)[t.id]); if (typeof s.on !== 'boolean') continue; m.spawns[t.id] = { on: s.on, wave: count(s.wave, 1e4), next: Math.min(when(s.next, 0), time + 3600), done: s.done === true, ids: (Array.isArray(s.ids) ? s.ids : []).slice(0, CROWD).flatMap((n) => (Number.isInteger(n) ? arrivalOf(w, n as number) ?? [] : [])) }; }
    for (const t of of('trigger')) { const s = obj(obj(raw.triggers)[t.id]); if (typeof s.fired !== 'number') continue; m.triggers[t.id] = { inside: s.in === true ? [hero.id] : [], fired: count(s.fired), last: Math.min(when(s.last, -1e9), time), due: (Array.isArray(s.due) ? s.due : []).slice(0, 50).map((at) => ({ at: Math.min(when(at, time), time + 3600), who: [hero.id] })) }; }
    for (const t of of('thing')) {
      if (t.p.what === 'key' && keys[t.ref] === true) { (w.mem.packKeys ??= {})[t.ref] = true; const i = useOf(w, t.ref); if (i) w.state.interactables = w.state.interactables.filter((o) => o !== i); }
      const q = obj(things[t.ref]), i = useOf(w, t.ref); if (!i || typeof q.s !== 'number') continue; if (q.sealed === false) sealUse(i, false, promptOf(t)); else if (q.sealed === true) sealUse(i, true, ''); if (i.data.event === OWN) { i.state = count(q.s, 2); if (i.state && i.data.flip !== 'both') i.prompt = ''; if (q.told) i.data.told = count(q.told); }
    }
    for (const l of stage.locks) if (typeof locks[l.ref] === 'boolean') m.locks[l.ref] = locks[l.ref] as boolean; for (const ref of stage.then.keys()) if (used[ref]) m.used[ref] = count(used[ref]);
    /* Tore der Karte selbst nur, wenn hier etwas sie bewegen kann */ const moved = new Set([...stage.locks.map((l) => l.ref), ...of('trigger').map((t) => String(t.p.gate ?? ''))]); for (const [ref, n] of stage.gates) { const g = w.state.gates[n]; if (g && (ref.startsWith('made:') || moved.has(ref)) && typeof gates[ref] === 'boolean') g.closed = gates[ref] as boolean; }
  },
};
