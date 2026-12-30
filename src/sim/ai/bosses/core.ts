/**
 * Bossgerüst: Auftritt, Phasen, Übergänge, Angriffswahl, Ketten, Ende. Ein Boss beschreibt sich als `BossSpec`;
 * Angriffe sind AbilityDefs (data/bosses), Mechaniken laufen in `tick`. Zustand liegt JSON-fähig in `actor.mem`.
 */
import type { BossId } from '../../../contracts/ids';
import type { Actor, Tone } from '../../../contracts/sim';
import type { World } from '../../World';
import { BOSS_LINES } from '../../../data/story/bossLines';
import { bossLine, type BossMoment } from '../../../data/story/regions';
import { Abilities, Brains, Enemies } from '../../registry';
import { angleDiff, angleTo, clamp01, dist } from '../../../core/math';
import { canCast, setAction } from '../../combat/actions';
import { navOf, walkTo } from '../nav';
import { aliveHeroes } from '../util';
import { bark, blink } from '../kit';
import { clearOrder } from '../orders';
import { inTurn, isGroup, partyOf } from '../../party';
import { leashOf, pickTarget, visibleHeroes } from '../senses';
import { insight, type Verdict } from '../insight';
import { rangeOf, temper } from '../temper';

export interface Boss {
  w: World; a: Actor; /** aktuelles Ziel */ t: Actor; /** Abstand Rand zu Rand */ gap: number; dir: number;
  /** 1-basiert */ phase: number; now: number; dt: number; arena: { x: number; z: number; r: number }; /** = a.mem */ m: Record<string, any>;
}
export interface BossMove {
  /** AbilityDef-ID */ id: string; /** Gewicht der Zufallswahl */ w: number;
  /** nur in diesen Phasen */ phases?: number[]; /** Mindest-/Höchstabstand Rand zu Rand; Standard-Höchstabstand: range der Fähigkeit */ min?: number; max?: number;
  when?(b: Boss): boolean;
  /** Folgeangriffe, die sofort anschließen (je Phase oder immer) */ then?: string[] | ((b: Boss) => string[]);
}
export interface BossSpec {
  id: BossId; 
  /** Wunschabstand im Kampf */ keep: number;
  /** Atempause nach Angriffen je Phase [min, max] */ rest: [number, number][];
  /** Tempo je Phase */ speed: number[];
  /** mood.arena / mood.eclipse je Phase */ arena: number[]; eclipse: number[];
  moves: BossMove[];
  /** Beginn des Übergangs (Boss ist unverwundbar) */ onPhase?(b: Boss): void;
  /** Übergang beendet, neue Phase läuft */ onSettle?(b: Boss): void;
  /** jeden Tick im Kampf, auch während eigener Aktionen; true = Boss ist beschäftigt, keine Angriffswahl/Bewegung */ tick?(b: Boss): boolean | void;
  /** ersetzt die Standardbewegung */ move?(b: Boss): void;
  /** Alle Helden sind geflohen: eigene Sonderzustände beenden */ onLeave?(w: World, a: Actor): void;
  /** Tod: zusätzliches Aufräumen */ onEnd?(w: World, a: Actor): void;
  /** nur aus dem Inhaltspaket: eigene Ansage statt der Geschichte; null = nichts sagen */ say?(when: BossMoment, phase: number): string | null;
}
export const TRANSITION = 3.2;
/** So lange läuft er in der Gruppe einem Helden nach, den er nicht zu fassen bekommt. */
const PATIENCE = 4;
/** Ganz allein, ohne Begleiter: Der Partneranteil entfällt, Treffer wiegen etwas leichter. Schwer, aber für jede Klasse machbar. */
const ALONE = { hp: 0.8, power: 0.85 };
const specs = new Map<string, BossSpec>();

export const arenaOf = (w: World, a: Actor): { x: number; z: number; r: number } => a.mem.den ?? w.map.arena ?? { x: a.mem.homeX as number, z: a.mem.homeZ as number, r: 13 };
/** Begehbarer Punkt in der Arena; rückt bei Hindernissen zur Mitte. */
export function arenaPoint(b: Pick<Boss, 'w' | 'arena'>, angle: number, d: number, radius = 0.5): { x: number; z: number } {
  const n = navOf(b.w); for (let k = d; k > 0; k -= 0.6) { const x = b.arena.x + Math.sin(angle) * k, z = b.arena.z + Math.cos(angle) * k; if (n.fits(x, z, radius)) return { x, z }; } return b.w.freeSpot(b.arena.x, b.arena.z, radius);
}
/** Unterbricht den Boss und öffnet ein Zeitfenster mit erhöhtem Schaden. */
export function expose(w: World, a: Actor, dur: number, line?: string, tone: Tone = 'hurt') {
  w.clearStatus(a, 'invulnerable'); setAction(a, 'stagger', 0, 0, dur, 'stagger'); a.mem.exposed = w.state.time + dur; a.mem.queue = []; w.emit({ type: 'stagger', actorId: a.id }); if (line) bark(w, a, line, 0, a.boss?.id, tone);
}
/** Entfernt Zonen und Geschosse des Bosses; `keep` behält Zonen mit diesem Schlagwort. */
export function sweep(w: World, a: Actor, keep?: string) {
  for (const z of w.state.zones) if (z.ownerId === a.id && !(keep && z.tags.includes(keep))) { z.mem = {}; z.t = z.arm + z.life; }
  w.state.zones = w.state.zones.filter((z) => z.t < z.arm + z.life); w.state.projectiles = w.state.projectiles.filter((p) => p.ownerId !== a.id);
}
/** Bricht laufende Aktion ab und startet sofort die genannte Fähigkeit (für Mechaniken). */
export function force(b: Boss, id: string, t: { x: number; z: number; id?: number } = b.t) { b.a.action = null; b.w.clearStatus(b.a, 'chill'); delete b.a.cooldowns[id]; b.m.queue = []; order(b, id, t); }
function order(b: Boss, id: string, t: { x: number; z: number; id?: number }) { const i = b.a.intent; i.cast = id; i.aimX = t.x; i.aimZ = t.z; i.targetId = t.id ?? 0; i.mx = i.mz = 0; i.face = null; b.m.last = id; b.m.lastAt = b.now; }
export const toCenter = (b: Boss, fx = 'shadowstep') => dist(b.a.x, b.a.z, b.arena.x, b.arena.z) < 1 || blink(b.w, b.a, b.arena.x, b.arena.z, b.arena, fx);
/** true, wenn `every` Sekunden seit dem letzten Mal vergangen sind (Zeitgeber je Schlüssel, pausiert nicht) */
export function every(b: Boss, key: string, sec: number, first = sec): boolean { const k = `ev_${key}`; b.m[k] ??= b.now + first; if (b.now < b.m[k]) return false; b.m[k] = b.now + sec; return true; }

export function defineBoss(s: BossSpec) { specs.set(s.id, s); Brains.add(`boss_${s.id}`, bossBrain(s)); }
export const bossBrain = (s: BossSpec) => (w: World, a: Actor, dt: number) => think(s, w, a, dt);
/** Beschreibungen aller Bosse nach Kennung; das Inhaltspaket ergänzt und ersetzt hier */ export const bossSpecs: ReadonlyMap<string, BossSpec> & Map<string, BossSpec> = specs;

function think(s: BossSpec, w: World, a: Actor, dt: number) {
  const m = a.mem, now = w.state.time, def = Enemies.get(a.defId), arena = arenaOf(w, a), boss = a.boss!;
  m.homeX ??= a.x; m.homeZ ??= a.z; a.stamina = a.stats.maxStamina; m.taken = m.exposed > now || a.action?.id === 'stagger' ? 1.3 : 1;
  // Taumeln beendet jede Kette; danach bleibt eine kurze Atempause.
  if (a.action?.id === 'stagger') { m.queue = []; m.next = Math.max(m.next ?? 0, now + a.action.recover - a.action.t + 0.5); }
  // ---- Auftritt
  if (!m.introAt) {
    const near = aliveHeroes(w).some((h) => dist(h.x, h.z, arena.x, arena.z) < arena.r - 0.5 || dist(h.x, h.z, a.x, a.z) < 9); if (!near && !m.threat) return;
    m.introAt = now || 1e-3;
    // Mehrere Spieler leisten mehr als Spieler plus Begleiter; der allgemeine Faktor (scaleEnemy) reicht für Bosse nicht.
    const party = partyOf(w); m.steady = party.bossPoise; a.stats.power *= party.bossDamage;
    if (party.bossHp !== 1 && a.hp >= a.stats.maxHp * 0.98) { a.stats.maxHp = Math.round(a.stats.maxHp * party.bossHp); a.hp = a.stats.maxHp; m.partyHp = party.foeHp * party.bossHp; }
    if (w.heroes.length < 2 && a.hp >= a.stats.maxHp * 0.98) { a.stats.maxHp = Math.round(a.stats.maxHp * ALONE.hp); a.hp = a.stats.maxHp; a.stats.power *= ALONE.power; } m.mood0 = { ...w.state.mood }; m.alert = m.alarmed = true; m.queue = []; m.next = now + 3; w.emit({ type: 'bossIntro', actorId: a.id, bossId: s.id }); setAction(a, 'intro', 0, 0, 2.6, 'roar'); w.status(a, 'invulnerable', 2.6); mood(w, s, 1); return;
  }
  if (!m.introLine && now - m.introAt > 0.7) { m.introLine = true; speak(w, a, s, 'intro'); }
  // ---- Phasenwechsel
  const threshold = def.boss!.phases[boss.phase - 1];
  if (!m.transEnd && threshold !== undefined && a.hp < a.stats.maxHp * threshold) {
    boss.phase++; m.transEnd = now + TRANSITION; a.hp = Math.max(a.hp, a.stats.maxHp * (threshold - 0.02)); sweep(w, a); clearOrder(w); m.queue = []; m.exposed = 0; for (const st of [...a.statuses]) w.clearStatus(a, st.id);
    setAction(a, 'phase', 0, 0, TRANSITION, 'roar'); w.status(a, 'invulnerable', TRANSITION); a.poise = a.maxPoise; w.emit({ type: 'bossPhase', actorId: a.id, bossId: s.id, phase: boss.phase }); w.emit({ type: 'shake', x: a.x, z: a.z, power: 1 });
    speak(w, a, s, boss.phase === 2 ? 'phase2' : 'phase3'); mood(w, s, boss.phase); s.onPhase?.(frame(w, a, a, dt, now, arena));
  }
  if (m.transEnd) { boss.transition = clamp01(1 - (m.transEnd - now) / TRANSITION); if (now < m.transEnd) return; m.transEnd = 0; boss.transition = 0; m.next = now + 0.4; s.onSettle?.(frame(w, a, a, dt, now, arena)); }
  if (now - m.introAt < 2.6) return;
  // ---- Niemand da: warten, bei Flucht aller Helden erholen
  const heroes = aliveHeroes(w); if (!heroes.some((h) => dist(h.x, h.z, arena.x, arena.z) < arena.r + 14)) { m.away = (m.away ?? 0) + dt; if (m.away > 6) {
    if (!m.reset) { m.reset = true; sweep(w, a, 'arena'); clearOrder(w); a.action = null; a.y = 0; m.queue = []; w.clearStatus(a, 'invulnerable'); s.onLeave?.(w, a); } // laufende Mechaniken abbrechen
    const cap = a.stats.maxHp * (def.boss!.phases[boss.phase - 2] ?? 1); if (a.hp < cap) a.hp = Math.min(cap, a.hp + a.stats.maxHp * 0.03 * dt); if (dist(a.x, a.z, arena.x, arena.z) > 1.5) walkTo(w, a, arena.x, arena.z); return; } } else { m.away = 0; m.reset = false; }
  const t = (isGroup(w) ? turnTarget(w, a) : null) ?? pickTarget(w, a, def), b = frame(w, a, t ?? a, dt, now, arena);
  if (s.tick?.(b)) return; if (a.action || a.intent.cast) return; if (!t) { if (dist(a.x, a.z, arena.x, arena.z) > 2) walkTo(w, a, arena.x, arena.z, 0.6); return; }
  a.intent.face = b.dir; if (m.exposed > now) return;
  // ---- Kette fortsetzen, sonst neuen Angriff wählen
  if (m.queue.length) { const id = m.queue.shift() as string, d = Abilities.get(id); if (b.gap < d.range + 3 && canCast(w, a, d) !== 'none') { delete a.cooldowns[id]; aim(b, id); setRest(b, s, d.windup + d.active + d.recover); return; } }
  if (now >= m.next && Math.abs(angleDiff(a.facing, b.dir)) < 0.9) {
    const pool = poolOf(b, s.moves);
    if (pool.length) { const mv = w.rng.weighted(pool), d = Abilities.get(mv.id); m.queue = [...((typeof mv.then === 'function' ? mv.then(b) : mv.then) ?? [])]; aim(b, mv.id); setRest(b, s, d.windup + d.active + d.recover); return; }
  }
  if (s.move) s.move(b); else stalk(b, s.keep, s.speed[b.phase - 1] ?? 1);
}
/** In der Gruppe reihum: Keiner ist zweimal hintereinander dran, solange andere stehen. Ein Angriff samt Folgeschlägen zählt als eine Runde. */
export function turnTarget(w: World, a: Actor): Actor | null {
  const m = a.mem, l = visibleHeroes(w, a).filter((h) => dist(h.x, h.z, a.x, a.z) < leashOf(a)), cur = l.find((h) => h.id === m.turnOf); if (!l.length) return null;
  const busy = !!a.action || !!m.queue?.length; if (cur && (busy || (m.lastAt === m.turnAt && w.state.time < m.turnUntil))) return cur;
  const t = inTurn(a, 'target', l, 1)[0]!; m.turnOf = m.target = t.id; m.turnAt = m.lastAt; m.turnUntil = w.state.time + PATIENCE; return t;
}
/** Auftritt, Phasen und Ende erzählt die Geschichte (data/story), sobald die Regie den Kampf führt; eigene Zeilen gelten nur ohne sie. */
function speak(w: World, a: Actor, s: BossSpec, when: BossMoment) {
  if (s.say) { const text = s.say(when, a.boss?.phase ?? 1); if (text) bark(w, a, text, 0, s.id); return; }
  const { id } = s, l = w.state.run.bossId === a.id ? null : a.mem.den ? bossLine(w, id, when) : BOSS_LINES[id].first[when][0]; if (l) bark(w, a, l.text, 0, id, l.tone);
}
function setRest(b: Boss, s: BossSpec, len: number) { const r = s.rest[b.phase - 1] ?? [1, 1.5], late = b.now - b.m.introAt > 360 ? 0.5 : 1; b.m.next = b.now + len + (b.w.rng.range(r[0], r[1]) * late * partyOf(b.w).bossRest) / (temper(b.a, 'aggression') ?? 1); }
/** Angriffe, die jetzt infrage kommen, mit ihrem Gewicht; der zuletzt benutzte zählt nur ein Viertel */
export function poolOf(b: Boss, moves: readonly BossMove[]): { w: number; v: BossMove }[] {
  const { w, a, m, gap } = b, pool: { w: number; v: BossMove }[] = [], ear = insight.ear;
  for (const mv of moves) {
    const d = Abilities.get(mv.id), min = mv.min ?? 0, max = mv.max ?? rangeOf(a, d) - a.radius;
    if ((mv.phases && !mv.phases.includes(b.phase)) || gap < min || gap > max || canCast(w, a, d) !== 'ok' || (mv.when && !mv.when(b))) {
      if (ear) { const c = canCast(w, a, d); if (mv.phases && !mv.phases.includes(b.phase)) ear.weigh(a, mv.id, 'phase', b.phase); else if (gap < min) ear.weigh(a, mv.id, 'near', gap, min); else if (gap > max) ear.weigh(a, mv.id, 'far', gap, max); else if (c !== 'ok') ear.weigh(a, mv.id, refused(c), a.cooldowns[mv.id]); else ear.weigh(a, mv.id, 'when'); }
      continue;
    }
    const share = mv.w * (m.last === mv.id ? 0.25 : 1); pool.push({ w: share, v: mv }); ear?.weigh(a, mv.id, 'ok', gap, max, share);
  }
  return pool;
}
export const refused = (c: ReturnType<typeof canCast>): Verdict => (c === 'none' ? 'disabled' : c);
const aim = (b: Boss, id: string) => order(b, id, b.t);
const frame = (w: World, a: Actor, t: Actor, dt: number, now: number, arena: Boss['arena']): Boss => ({ w, a, t, dt, now, arena, phase: a.boss!.phase, m: a.mem, gap: t === a ? 99 : Math.max(0, dist(a.x, a.z, t.x, t.z) - a.radius - t.radius), dir: t === a ? a.facing : angleTo(a.x, a.z, t.x, t.z) });
function mood(w: World, s: BossSpec, phase: number) { w.state.mood.arena = s.arena[phase - 1] ?? 0; w.state.mood.eclipse = Math.max(w.state.mood.eclipse, s.eclipse[phase - 1] ?? 0); }

/** Schwere Standardbewegung: aufrücken, im Nahbereich langsam umkreisen, Arena nicht verlassen. */
export function stalk(b: Boss, keep: number, speed: number) {
  const { w, a, t, m, arena } = b; a.intent.face = b.dir; insight.ear?.does(a, b.gap > keep ? 'approach' : 'stalk', t);
  if (b.gap > keep) { let x = t.x, z = t.z; const d = dist(x, z, arena.x, arena.z), max = arena.r - a.radius - 0.3; if (d > max) { x = arena.x + ((x - arena.x) / d) * max; z = arena.z + ((z - arena.z) / d) * max; } if (dist(a.x, a.z, x, z) > 0.5) walkTo(w, a, x, z, speed, x === t.x ? t.id : 0); return; }
  if (b.now > (m.circleAt ?? 0)) { m.circleAt = b.now + w.rng.range(2, 4); m.circle = w.rng.chance(0.5) ? 1 : -1; }
  const vx = Math.cos(b.dir) * m.circle, vz = -Math.sin(b.dir) * m.circle; if (navOf(w).walkable(a.x, a.z, a.x + vx * 1.5, a.z + vz * 1.5, a.radius)) { a.intent.mx = vx; a.intent.mz = vz; a.intent.speed = speed * 0.45; } else m.circle = -m.circle;
}
/** Vom Akteurslauf nach dem Tod eines Bosses aufgerufen. */
export function endBoss(w: World, a: Actor) {
  const s = specs.get(a.defId) ?? specs.get(a.boss?.id ?? a.defId); if (!s) return; sweep(w, a); clearOrder(w); speak(w, a, s, 'death'); s.onEnd?.(w, a);
  const m0 = a.mem.mood0; if (m0) { w.state.mood.arena = m0.arena; w.state.mood.eclipse = m0.eclipse; }
}
