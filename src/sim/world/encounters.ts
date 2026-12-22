/** Begegnungen: Zusammenstellung nach Rollen und Budget, Wellen, Hinterhalte, Arenasperre. */
import type { EliteModId, EnemyId } from '../../contracts/ids';
import type { Actor, MapRoom } from '../../contracts/sim';
import type { EnemyDef } from '../../contracts/defs';
import type { World } from '../World';
import { dist } from '../../core/math';
import { solidAt } from '../movement';
import { isInside, moveTo, spotInside } from './rescue';
import { EliteMods, Enemies, Regions } from '../registry';

export type FightKind = 'guard' | 'ambush' | 'arena' | 'key' | 'trial' | 'boss';
export interface Spawn { id: EnemyId; elite?: EliteModId[] }
export interface FightOpts {
  kind: FightKind; waves: Spawn[][]; /** Raum absperren */ lock?: boolean;
  onWave?(w: World, wave: number): void; onDone?(w: World): void;
}
export interface Fight extends FightOpts { roomId: number; wave: number; ids: number[]; active: boolean; locked: boolean; t: number; quiet: number; done: boolean; /** Zeit bis zur nächsten Prüfung, wer drinnen ist */ checkT?: number }

export const fightsOf = (w: World): Fight[] => (w.mem.fights ??= []);
export const fightIn = (w: World, roomId: number) => fightsOf(w).find((f) => f.roomId === roomId && !f.done);
export const roomById = (w: World, id: number): MapRoom | undefined => w.map.rooms.find((r) => r.id === id);
export const inRoom = (r: MapRoom, a: { x: number; z: number }, pad = 0) => dist(a.x, a.z, r.x, r.z) < r.r + pad;

// ---------------------------------------------------------------- Zusammenstellung
type Role = EnemyDef['role'];
/** Mischungen: jede fordert eine andere Antwort des Duos. `lead` wird zuerst gekauft, `fill` füllt das Budget auf. */
const RECIPES: { id: string; w: number; min: number; lead: Role[]; fill: Role[] }[] = [
  { id: 'Rudel', w: 4, min: 0, lead: ['skirmisher'], fill: ['swarm', 'swarm', 'swarm', 'skirmisher'] },
  { id: 'Phalanx', w: 3, min: 0.15, lead: ['tank', 'ranged'], fill: ['swarm', 'ranged', 'swarm'] },
  { id: 'Zirkel', w: 3, min: 0, lead: ['support', 'ranged'], fill: ['swarm', 'swarm', 'skirmisher'] },
  { id: 'Hetzjagd', w: 2, min: 0.1, lead: ['skirmisher', 'skirmisher'], fill: ['skirmisher', 'swarm'] },
  { id: 'Aderlass', w: 2, min: 0.3, lead: ['drainer'], fill: ['swarm', 'swarm', 'ranged'] },
  { id: 'Riese', w: 1.6, min: 0.45, lead: ['bruiser'], fill: ['swarm', 'swarm'] },
];
export const MAX_WAVE = 9;
export function compose(w: World, budget: number, depth: number, eliteCount = 0): Spawn[] {
  const pool = Regions.get(w.state.spec.regionId).enemies.map((e) => ({ w: e.w, v: Enemies.get(e.id) })), byRole = (r: Role) => pool.filter((e) => e.v.role === r);
  const fits = RECIPES.filter((r) => depth >= r.min && byRole(r.lead[0]!).some((e) => e.v.cost <= budget * 0.6)), recipe = fits.length ? w.rng.weighted(fits.map((v) => ({ w: v.w, v }))) : null;
  const out: Spawn[] = []; let left = budget;
  const buy = (role: Role | null) => {
    const afford = (l: typeof pool) => l.filter((e) => e.v.cost <= Math.max(left, 1)), list = afford(role ? byRole(role) : pool), from = list.length ? list : afford(pool); if (!from.length) return false;
    const d = w.rng.weighted(from); if (d.role === 'bruiser' && out.some((s) => Enemies.get(s.id).role === 'bruiser')) return true;
    out.push({ id: d.id }); left -= Math.max(0.5, d.cost); return true;
  };
  for (const r of recipe?.lead ?? []) if (left > 0) buy(r);
  for (let i = 0; i < 24 && left >= 1 && out.length < MAX_WAVE; i++) if (!buy(recipe ? w.rng.pick(recipe.fill) : null)) break;
  const cheap = pool.reduce((a, b) => (b.v.cost < a.v.cost ? b : a)).v.id; while (out.length < 2) out.push({ id: cheap });
  // Einförmige Trupps aufbrechen: ein Mitglied mit anderer Rolle
  const roles = new Set(out.map((s) => Enemies.get(s.id).role)), other = pool.filter((e) => !roles.has(e.v.role) && e.v.cost <= budget * 0.6); if (roles.size === 1 && out.length > 2 && other.length) out[out.length - 1] = { id: w.rng.weighted(other).id };
  // Eliten sind die teuersten Mitglieder: sie führen die Gruppe an.
  const lead = [...out].sort((a, b) => Enemies.get(b.id).cost - Enemies.get(a.id).cost); for (let i = 0; i < eliteCount && i < lead.length; i++) lead[i]!.elite = eliteMods(w, depth);
  return out;
}
export function eliteMods(w: World, depth: number): EliteModId[] {
  const known = EliteMods.ids() as EliteModId[], all: EliteModId[] = known.length ? known : ['frenzied', 'shielded', 'swift', 'vampiric'], d = w.state.spec.difficulty;
  const n = Math.min(3, 1 + (w.rng.chance(depth * 0.5) ? 1 : 0) + (d === 'nightmare' || d === 'eclipse' ? 1 : 0)); return w.rng.shuffle([...all]).slice(0, n);
}
/** Budget einer Welle: wächst mit der Tiefe; zu zweit kommen mehr Gegner. */
export const waveBudget = (w: World, depth: number, k = 1) => (6 + depth * 8) * (w.players.length > 1 ? 1.3 : 1) * k;

// ---------------------------------------------------------------- Ablauf
export function startFight(w: World, roomId: number, o: FightOpts): Fight {
  const f: Fight = { ...o, roomId, wave: 0, ids: [], active: o.kind !== 'guard', locked: false, t: 0, quiet: 0, done: false };
  fightsOf(w).push(f); (w.mem.spawned ??= {})[roomId] = true; spawnWave(w, f); return f;
}
function spawnWave(w: World, f: Fight) {
  const room = roomById(w, f.roomId)!, list = f.waves[f.wave++]!, visible = f.kind === 'guard' && f.wave === 1, lvl = w.mem.level as number;
  const base = w.rng.range(0, Math.PI * 2), heroes = w.heroes.filter((h) => w.isAlive(h));
  list.forEach((s, i) => {
    const def = Enemies.get(s.id), back = def.role === 'ranged' || def.role === 'support'; let best = { x: room.x, z: room.z }, bs = -Infinity;
    for (let k = 0; k < 10; k++) { // Nahkämpfer vorn, Zauberer hinten; niemand erscheint auf den Helden
      const a = visible ? base + w.rng.range(-0.9, 0.9) : f.kind === 'ambush' ? base + (i / list.length) * Math.PI * 2 + w.rng.range(-0.2, 0.2) : w.rng.range(0, Math.PI * 2), d = room.r * (f.kind === 'ambush' ? 0.72 : w.rng.range(0.25, 0.8));
      const x = room.x + Math.sin(a) * d, z = room.z + Math.cos(a) * d; if (solidAt(w.map, x, z)) continue;
      const near = Math.min(99, ...heroes.map((h) => dist(h.x, h.z, x, z))), sc = (near < 5 ? -50 + near : 0) + (back ? near : -near * 0.4) + w.rng.range(0, 4); if (sc > bs) { bs = sc; best = { x, z }; }
    }
    const a = w.spawnEnemy(s.id, best.x, best.z, { level: lvl, elite: s.elite, look: visible ? 'none' : 'emerge', roomId: room.id }); if (!visible) a.mem.alert = true; f.ids.push(a.id);
  });
  if (f.wave > 1) { w.emit({ type: 'room', roomId: room.id, what: 'wave' }); f.onWave?.(w, f.wave); }
}
/** Setzt einen Gegner in den Raum, mit Abstand zu den Helden. */
function callIn(w: World, r: MapRoom, a: Actor) {
  const an = w.rng.range(0, Math.PI * 2), d = r.r * w.rng.range(0.1, 0.6), p = spotInside(w, r.id, { x: r.x + Math.sin(an) * d, z: r.z + Math.cos(an) * d }, a.radius, 5);
  moveTo(w, a, p, 'portal_pull'); a.mem.alert = true; a.mem.outT = 0; w.emit({ type: 'spawn', actorId: a.id, look: 'emerge' });
}
const living = (w: World, f: Fight): Actor[] => f.ids.map((id) => w.actor(id)).filter((a): a is Actor => !!a && !a.dead);

export function setRoomGates(w: World, roomId: number, closed: boolean) {
  for (const g of w.state.gates) if (g.roomId === roomId && g.look !== 'hidden' && !w.mem.keepGate?.[g.id] && g.closed !== closed) { g.closed = closed; w.emit({ type: 'gate', gateId: g.id, closed }); }
}
/** Schließt den Raum und holt Nachzügler herein: niemand kämpft vor verschlossenem Tor. */
export function lockRoom(w: World, roomId: number) {
  const r = roomById(w, roomId)!, lead = w.players.find((p) => w.isAlive(p) && inRoom(r, p, -1)) ?? w.players[0]!;
  for (const h of w.heroes) if (!h.dead && (!inRoom(r, h, -0.8) || !isInside(w, roomId, h))) moveTo(w, h, spotInside(w, roomId, { x: lead.x + (r.x - lead.x) * 0.15, z: lead.z + (r.z - lead.z) * 0.15 }, h.radius), 'portal_pull');
  setRoomGates(w, roomId, true); w.emit({ type: 'room', roomId, what: 'locked' });
}
/** Holt Helden herein, die länger als eine Sekunde außerhalb der geschlossenen Tore stehen. */
export function gatherHeroes(w: World, roomId: number, dt: number) {
  const room = roomById(w, roomId)!; for (const h of w.heroes) { if (h.dead || isInside(w, roomId, h)) { h.mem.outT = 0; continue; } if ((h.mem.outT = (h.mem.outT ?? 0) + dt) > 1) { h.mem.outT = 0; moveTo(w, h, spotInside(w, roomId, room, h.radius), 'portal_pull'); } }
}
export function updateFights(w: World, dt: number) {
  for (const f of [...fightsOf(w)]) {
    if (f.done) continue; const room = roomById(w, f.roomId)!, alive = living(w, f); f.t += dt;
    if (!f.active && (alive.some((a) => a.mem.alert || a.hp < a.stats.maxHp) || w.players.some((p) => inRoom(room, p, -2)))) { f.active = true; for (const a of alive) a.mem.alert = true; }
    if (f.lock && f.active && !f.locked && w.players.some((p) => w.isAlive(p) && inRoom(room, p, -2.5))) { f.locked = true; lockRoom(w, f.roomId); for (const a of alive) if (!isInside(w, room.id, a)) callIn(w, room, a); }
    if (!f.active) continue;
    // Hinter verschlossenen Toren zählt nur, wer drinnen ist: Ausgesperrte kommen herein, Gegner wie Helden.
    if (f.locked && (f.checkT = (f.checkT ?? 0) - dt) <= 0) {
      f.checkT = 0.5; const out = (a: Actor) => (a.mem.outT = isInside(w, room.id, a) ? 0 : (a.mem.outT ?? 0) + 0.5);
      if (f.kind !== 'boss') for (const a of alive) if (out(a) > 2.5) callIn(w, room, a);
      gatherHeroes(w, room.id, 0.5);
    }
    if (f.kind !== 'boss') {
      const total = f.waves[f.wave - 1]?.length ?? 0; if (f.wave < f.waves.length && alive.length <= Math.floor(total * 0.25)) { spawnWave(w, f); continue; }
      // Verirrte Nachzügler: nach langer Stille zu den Helden holen, damit kein Raum offen bleibt
      f.quiet = alive.some((a) => (a.mem.lastHp ?? a.hp) !== a.hp) || alive.length > 3 ? 0 : f.quiet + dt; for (const a of alive) a.mem.lastHp = a.hp;
      if (f.quiet > 18 && alive.length) { f.quiet = 0; const p = w.players.find((o) => w.isAlive(o)); if (p) for (const a of alive) if (dist(a.x, a.z, p.x, p.z) > 9) callIn(w, room, a); }
    }
    if (alive.length || f.wave < f.waves.length) continue;
    f.done = true; w.mem.fights = fightsOf(w).filter((o) => o !== f); if (f.locked) setRoomGates(w, f.roomId, false);
    const run = w.state.run; if (!run.cleared.includes(f.roomId)) run.cleared.push(f.roomId); w.emit({ type: 'room', roomId: f.roomId, what: 'cleared' }); f.onDone?.(w);
  }
}
