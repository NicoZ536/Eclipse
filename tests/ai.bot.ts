/** Bot-Spieler für simulierte Kämpfe: mittelmäßige Reaktion, weicht aus, trinkt, folgt Bossmechaniken. */
import type { Actor, SimEvent } from '../src/contracts/sim';
import { BTN } from '../src/contracts/sim';
import type { ClassId, CompanionId, DifficultyId, EnemyId, RegionId } from '../src/contracts/ids';
import { World } from '../src/sim/World';
import { Abilities, Classes, Regions } from '../src/sim/registry';
import { newCharacter, newProfile } from '../src/meta/profile';
import { buildSetup } from '../src/meta/setup';
import { dangersFor, projectileThreat, safeSpot, threatAt } from '../src/sim/ai/danger';
import { currentOrder, type OrderPoint } from '../src/sim/ai/orders';
import { navOf } from '../src/sim/ai/nav';
import { gearCurve } from '../src/sim/ai';
import { angleTo, dist } from '../src/core/math';
import { spec } from './helpers';

export interface BotOpts { /** Reaktionszeit in s */ react?: number; /** Anteil erkannter Gefahren */ alert?: number; /** hält Bossmechaniken ein */ orders?: boolean; seed?: number }
interface Brain { sawAt?: number; skip?: boolean; src?: number; last: number; hist: number }
const brains = new WeakMap<World, Map<number, Brain>>();
/** kleiner eigener Zufall, damit der Bot die Simulation nicht verschiebt */
const roll = (b: Brain) => { b.hist = (Math.imul(b.hist ^ (b.hist >>> 15), 2246822519) + 0x6d2b79f5) >>> 0; return b.hist / 4294967296; };

/** Gruppe ab drei: Jeden Haltepunkt übernimmt der nächste freie Held, die übrigen kämpfen weiter. */
function postOf(w: World, p: Actor, points: OrderPoint[]): OrderPoint | undefined {
  const free = w.players.filter((h) => w.isAlive(h)); for (const q of points) { if (!free.length) return; const h = free.reduce((a, b) => (dist(b.x, b.z, q.x, q.z) < dist(a.x, a.z, q.x, q.z) ? b : a)); if (h === p) return q; free.splice(free.indexOf(h), 1); } return;
}
export function drive(w: World, p: Actor, o: BotOpts = {}) {
  let m = brains.get(w); if (!m) brains.set(w, (m = new Map())); let b = m.get(p.id); if (!b) m.set(p.id, (b = { last: 0, hist: (o.seed ?? 7) * 7919 + p.id }));
  const now = w.state.time, inp = { seq: 0, mx: 0, mz: 0, aimX: p.x, aimZ: p.z, buttons: 0, targetId: 0 }; w.inputs.set(p.id, inp); if (p.downed || p.dead) return;
  const go = (x: number, z: number, near = 0.3) => { const d = dist(p.x, p.z, x, z); if (d <= near) return; const wp = navOf(w).waypoint(p.x, p.z, x, z, p.radius) ?? { x, z }, h = angleTo(p.x, p.z, wp.x, wp.z); inp.mx = Math.sin(h); inp.mz = Math.cos(h); };
  const cls = Classes.get(p.setup!.classId), wp = cls.weapons.find((x) => x.type === p.setup!.weapon) ?? cls.weapons[0]!, reach = Abilities.get(wp.light).range;
  if (p.hp < p.stats.maxHp * 0.45 && p.potions > 0 && now - b.last > 1) { inp.buttons |= BTN.potion; b.last = now; }
  // Zielwahl: nächster, Zauberer etwas bevorzugt
  let t: Actor | null = null, bs = Infinity; for (const e of w.state.actors) { if (e.team === p.team || !w.isAlive(e) || e.defId === 'training_dummy') continue; const s = dist(e.x, e.z, p.x, p.z) - (e.id === b.src ? 0.5 : 0) + (e.boss ? 1 : 0); if (s < bs) { bs = s; t = e; } }
  if (t) { inp.aimX = t.x; inp.aimZ = t.z; inp.targetId = t.id; }
  // Gefahr: nach Reaktionszeit herauslaufen oder rollen
  const list = dangersFor(w, 'heroes'), hit = threatAt(list, p.x, p.z, p.radius + 0.1, 1.4);
  if (!hit) b.sawAt = undefined;
  else { if (b.sawAt === undefined) { b.sawAt = now; b.skip = roll(b) > (o.alert ?? 0.8); }
    if (now - b.sawAt >= (o.react ?? 0.28) && !b.skip) { const s = safeSpot(w, p, list, t ?? undefined, 1.4); if (s) { go(s.x, s.z, 0); if (hit.in < 0.32 && hit.in > 0 && dist(p.x, p.z, s.x, s.z) / 5 > hit.in) inp.buttons |= BTN.dodge; return; } } }
  if (p.stamina > 50 && w.state.tick % 20 === p.id % 20 && roll(b) < 0.5) { const side = projectileThreat(w, p, 0.35); if (side !== null) { inp.mx = Math.sin(side); inp.mz = Math.cos(side); inp.buttons |= BTN.dodge; return; } }
  const ord = o.orders === false ? null : currentOrder(w); let bound = false;
  if (ord?.kind === 'near') { const q = w.players.find((h) => h !== p && w.isAlive(h) && h.id < p.id); if (q && dist(p.x, p.z, q.x, q.z) > ord.r * 0.6) { go(q.x, q.z, 1); return; } }
  if (ord && (ord.kind === 'hold' || ord.kind === 'safe')) { const pt = ord.kind === 'hold' && w.players.length > 2 ? postOf(w, p, ord.points.filter((q) => !q.done)) : ord.points.filter((q) => !q.done).filter((q, i, l) => ord.kind === 'safe' || l.length < 2 || !w.players.some((h) => h !== p && w.isAlive(h) && h.id < p.id && dist(h.x, h.z, q.x, q.z) <= dist(h.x, h.z, l[1 - i]!.x, l[1 - i]!.z)))
    .sort((x, y) => dist(p.x, p.z, x.x, x.z) - dist(p.x, p.z, y.x, y.z))[0]; if (pt) { go(pt.x, pt.z, pt.r * 0.35); bound = true; if (dist(p.x, p.z, pt.x, pt.z) > pt.r * 0.8) return; } }
  // Partner aufheben, wenn kein Gegner direkt daneben steht
  const down = w.heroes.find((h) => h.kind === 'player' && h !== p && h.downed && !h.dead), helps = !!down && (w.players.length < 3 || w.players.filter((h) => w.isAlive(h) && dist(h.x, h.z, down.x, down.z) < dist(p.x, p.z, down.x, down.z)).length < 2); if (!bound && down && helps) { go(down.x, down.z, 1.6); if (dist(p.x, p.z, down.x, down.z) < 2) inp.buttons |= BTN.interact; return; }
  if (!t) return; const gap = dist(p.x, p.z, t.x, t.z) - t.radius; if (!bound) { if (gap > reach * 0.85) go(t.x, t.z, 0); else if (reach > 5 && gap < 4) { inp.mx = -Math.sin(angleTo(p.x, p.z, t.x, t.z)); inp.mz = -Math.cos(angleTo(p.x, p.z, t.x, t.z)); } }
  if (p.action && p.action.phase !== 'recover') return; const tick = w.state.tick % 6;
  if (tick === 0) {
    if (p.ult >= 100 && gap < 6) { inp.buttons |= BTN.ult; return; }
    const su = p.setup!, keys = [BTN.a1, BTN.a2, BTN.a3, BTN.a4]; for (let i = 0; i < 4; i++) { const d = Abilities.get(su.abilities[i]!); if ((p.cooldowns[d.id] ?? 0) > 0 || p.energy < (d.energy ?? 0) || gap > Math.min(d.range, d.aim === 'self' ? 3 : 99) || roll(b) > 0.35) continue; inp.buttons |= keys[i]!; return; }
  }
  if (gap <= reach) inp.buttons |= (t.action?.id === 'stagger' || roll(b) < 0.08) && p.stamina > 50 && tick === 3 ? BTN.heavy : tick < 3 ? BTN.attack : 0;
}

/** Kreisförmige Testarena mit Bossraum-Daten */
export function arenaWorld(o: { region?: RegionId; seed?: number; r?: number; difficulty?: DifficultyId } = {}) {
  const w = new World({ ...spec(o.region ?? 'valtheris', o.seed ?? 5), difficulty: o.difficulty ?? 'wanderer' }), r = o.r ?? 14, cx = 40, cz = 35; w.mem.spawned = Object.fromEntries(w.map.rooms.map((q) => [q.id, true]));
  w.map.solid.fill(1); w.map.props.length = 0; w.state.gates.length = 0; w.state.interactables.length = 0; for (let z = 0; z < w.map.h; z++) for (let x = 0; x < w.map.w; x++) if (Math.hypot(x + 0.5 - cx, z + 0.5 - cz) <= r) w.map.solid[z * w.map.w + x] = 0;
  w.map.arena = { x: cx, z: cz, r }; w.map.spawn = { x: cx, z: cz + r * 0.7, facing: Math.PI }; return w;
}
/** Held mit üblicher Ausrüstung seiner Stufe (als Faktor auf Kraft und Leben); `boost` weicht davon ab */
export function hero(w: World, cls: ClassId, level: number, gear = 1) { const boost = gear * gearCurve(level); const c = newCharacter('Bot', cls); c.level = level; const s = buildSetup(newProfile(), c); s.stats.power *= boost; s.stats.maxHp *= boost; return w.addPlayer(s); }

export interface FightResult { won: boolean; time: number; downs: number; events: SimEvent[]; w: World; phases: number[]; /** Verblutete */ deaths: number; heroes: Actor[]; damageShare: number; casts: Map<string, number> }
export interface FightOpts extends BotOpts { region?: RegionId; cls?: ClassId; cls2?: ClassId; /** ganze Gruppe, ersetzt cls und cls2 */ party?: ClassId[]; /** je Tick vor dem Schritt */ each?(w: World, t: number): void; companion?: CompanionId | null; level?: number; foes?: EnemyId[]; boss?: boolean; max?: number; difficulty?: DifficultyId; boost?: number; keep?: boolean; /** Arenaradius; echte Bossarenen haben 17 */ r?: number }
/** Simulierter Kampf bis zum Sieg, zur Niederlage oder zum Zeitlimit. */
export function fight(o: FightOpts): FightResult {
  const region = o.region ?? 'valtheris', level = o.level ?? Regions.get(region).level, w = arenaWorld({ region, seed: o.seed, difficulty: o.difficulty, r: o.r ?? (o.boss ? 17 : 14) }), list = o.party ?? [o.cls ?? 'guardian', ...(o.cls2 ? [o.cls2] : [])], heroes = list.map((c) => hero(w, c, level, o.boost)), p = heroes[0]!;
  if (o.companion !== null && heroes.length < 2) w.addCompanion(p.id, o.companion ?? 'c_guardian', level); const a = w.map.arena!, foes: Actor[] = [];
  if (o.boss) foes.push(w.spawnEnemy(Regions.get(region).boss!, a.x, a.z - 4, { level, roomId: 0 })); if (foes[0]) w.state.run.bossId = foes[0].id; (o.foes ?? []).forEach((id, i, l) => { const an = Math.PI + (i / l.length - 0.5) * 2; const e = w.spawnEnemy(id, a.x + Math.sin(an) * 7, a.z + Math.cos(an) * 7, { level, roomId: 0 }); foes.push(e); });
  const events: SimEvent[] = [], casts = new Map<string, number>(), phases: number[] = []; let byComp = 0, all = 0, t = 0;
  for (; t < (o.max ?? 420) && w.state.run.phase === 'active' && foes.some((f) => !f.dead); t += 1 / 60) {
    o.each?.(w, t); heroes.forEach((h, k) => { if (w.actor(h.id)) drive(w, h, k ? { ...o, seed: (o.seed ?? 1) + k * 50 } : o); }); w.step();
    for (const e of w.drain()) { if (o.keep !== false) events.push(e); if (e.type === 'cast' && e.phase === 'active') casts.set(e.ability, (casts.get(e.ability) ?? 0) + 1); if (e.type === 'bossPhase') phases.push(e.phase); if (e.type === 'hit') { const s = w.actor(e.srcId); if (s?.team === 'heroes') { all += e.amount; if (s.kind === 'companion') byComp += e.amount; } } }
  }
  const mine = new Set(heroes.map((h) => h.id)), downs = events.filter((e) => e.type === 'downed' && mine.has(e.actorId)).length, deaths = events.filter((e) => e.type === 'death' && mine.has(e.actorId)).length;
  return { won: foes.every((f) => f.dead), time: t, downs, deaths, heroes, events, w, phases, damageShare: all ? byComp / all : 0, casts };
}
