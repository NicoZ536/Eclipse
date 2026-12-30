import type { EliteModId, EnemyId } from '../../../contracts/ids';
import type { Actor } from '../../../contracts/sim';
import { exact } from '../../../core/exact';
import { hypot } from '../../../core/math';
import type { World } from '../../../sim/World';
import { dealDamage, healActor } from '../../../sim/combat/damage';
import { EliteMods, Enemies } from '../../../sim/registry';
import type { Vec } from '../../shape/scene';
import { type Thing, stageOf } from './place';

/** Ablauf eigener Auslöser und Spawnpunkte. Läuft nur dort, wo die Welt gerechnet wird; alle anderen bekommen Figuren und Ereignisse wie sonst auch. */
interface SpawnState { on: boolean; wave: number; next: number; ids: number[]; done: boolean }
interface TriggerState { inside: number[]; fired: number; last: number; due: { at: number; who: number[] }[] }
interface Memory { spawns: Record<string, SpawnState>; triggers: Record<string, TriggerState> }
const memory = (w: World): Memory => (w.mem.packScene ??= { spawns: {}, triggers: {} });
/** So viele Gegner eines Spawnpunkts stehen höchstens zugleich */ export const CROWD = 40;

/** Liegt der Punkt im Bereich? `size` = Durchmesser bzw. Kantenlängen */
export function within(t: { at: Vec; rot: Vec; size: Vec; p: { form?: unknown } }, x: number, z: number): boolean {
  const dx = x - t.at[0], dz = z - t.at[2]; if (t.p.form !== 'box') { const a = t.size[0] / 2, b = t.size[2] / 2; if (a === b) return dx * dx + dz * dz <= a * a; const r = (t.rot[1] * Math.PI) / 180, c = exact.cos(r), s = exact.sin(r), u = dx * c - dz * s, v = dx * s + dz * c; return (u / a) ** 2 + (v / b) ** 2 <= 1; }
  const r = (t.rot[1] * Math.PI) / 180, c = exact.cos(r), s = exact.sin(r); return Math.abs(dx * c - dz * s) <= t.size[0] / 2 && Math.abs(dx * s + dz * c) <= t.size[2] / 2;
}

export function playScene(w: World): void {
  const { things } = stageOf(w.map); if (!things.length) return; const m = memory(w);
  for (const t of things) { if (t.kind === 'trigger') trigger(w, m, t); else if (t.kind === 'spawn') spawn(w, m, t); }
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
  if (p.gate) { const i = stage.gates.get(String(p.gate)), g = i === undefined ? undefined : w.state.gates[i], closed = p.gateDo === 'close' || (p.gateDo === 'toggle' && !g?.closed); if (g && g.closed !== closed) { g.closed = closed; w.emit({ type: 'gate', gateId: g.id, closed }); } }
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

function spawn(w: World, m: Memory, t: Thing) {
  const { p } = t, s = (m.spawns[t.id] ??= { on: false, wave: 0, next: 0, ids: [], done: false }); if (t.hidden) return;
  if (!s.on && !s.done) { if (p.when === 'start') s.on = true; else if (p.when === 'near') s.on = w.players.some((a) => !a.dead && hypot(a.x - t.at[0], a.z - t.at[2]) <= Number(p.near)); else if (p.when === 'after') s.on = !!stageOf(w.map).things.some((q) => q.ref === p.after && m.spawns[q.id]?.done && !m.spawns[q.id]!.ids.length); }
  if (s.ids.length) { s.ids = s.ids.filter((id) => { const a = w.actor(id); return a && !a.dead; }); if (!s.ids.length) s.next = w.state.time + Number(p.pause); } if (p.path) patrol(w, t, s.ids);
  if (!s.on || s.done || s.ids.length || w.state.time < s.next) return; const def = String(p.enemy) as EnemyId; if (!Enemies.find(def)) { s.done = true; return; }
  const n = Math.min(CROWD, Math.round(Number(p.count))), elite = p.elite && EliteMods.find(String(p.elite)) ? [String(p.elite) as EliteModId] : [];
  for (let i = 0; i < n; i++) { const an = (i / n) * Math.PI * 2 + s.wave * 0.7, r = n > 1 ? Number(p.radius) * (0.45 + 0.55 * ((i * 0.618) % 1)) : 0, a = w.spawnEnemy(def, t.at[0] + exact.sin(an) * r, t.at[2] + exact.cos(an) * r, { level: Number(p.level) || (w.mem.level as number) || 1, elite, look: 'emerge' }); s.ids.push(a.id); a.mem.packSpawn = t.id; }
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
