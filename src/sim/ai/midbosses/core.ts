/**
 * Gerüst der Zwischengegner: Auftritt, eine Wendung bei halbem Leben, Angriffswahl, Ketten, Ende. Schlanker als bei den Bossen (../bosses/core),
 * mit denselben Bausteinen und derselben Anpassung an die Zahl der Spieler. Sie brauchen keine Bossarena: Ihr Platz ist der Raum, in dem sie stehen.
 */
import type { MidbossId } from '../../../contracts/ids';
import type { Actor } from '../../../contracts/sim';
import type { World } from '../../World';
import { MIDBOSS_LINES } from '../../../data/story/midbossLines';
import { beatenFlag, metFlag } from '../../../data/story/midbossTales';
import { story } from '../../world/api';
import { angleDiff, angleTo, clamp01, dist } from '../../../core/math';
import { Abilities, Brains, Enemies } from '../../registry';
import { canCast, setAction } from '../../combat/actions';
import { stalk, sweep, turnTarget, type Boss, type BossMove } from '../bosses/core';
import { bark } from '../kit';
import { walkTo } from '../nav';
import { pickTarget } from '../senses';
import { isGroup, partyOf } from '../../party';
import { aliveHeroes } from '../util';

export { arenaPoint, every, expose, force, stalk } from '../bosses/core';
export type { Boss as Duel } from '../bosses/core';
export interface MidbossSpec {
  id: MidbossId; /** Wunschabstand */ keep: number;
  /** Atempause nach Angriffen je Phase [min, max] */ rest: [[number, number], [number, number]]; /** Tempo je Phase */ speed: [number, number]; /** Finsternis nach der Wendung */ dusk: number;
  moves: BossMove[];
  /** Beginn der Wendung (unverwundbar) */ onTurn?(b: Boss): void; /** danach geht der Kampf weiter */ onSettle?(b: Boss): void;
  /** jeden Tick, auch während eigener Aktionen; true = beschäftigt */ tick?(b: Boss): boolean | void;
  /** ersetzt die Standardbewegung */ move?(b: Boss): void;
  /** räumt Eigenes auf: Flucht der Helden, Wendung, Tod */ reset?(w: World, a: Actor): void;
}
export const INTRO = 2.6, TURN = 2.2;
/** Ganz allein, ohne Begleiter: wie bei den Bossen */ const ALONE = { hp: 0.8, power: 0.85 };
/** Kleinster Kampfplatz in Räumen ohne eigenen Radius */ const PLACE = 12;
const specs = new Map<string, MidbossSpec>();

/** Der Raum, in dem er steht; ohne Raum sein Standort */
export function placeOf(w: World, a: Actor): Boss['arena'] {
  const r = w.map.rooms.find((q) => q.id === a.mem.roomId); return r ? { x: r.x, z: r.z, r: Math.max(8, Math.min(17, r.r)) } : { x: a.mem.homeX, z: a.mem.homeZ, r: PLACE };
}
/** Zuruf, der den Angriff ansagt */
export function call(b: Pick<Boss, 'w' | 'a'>, key: string, gap = 9) { const l = MIDBOSS_LINES[b.a.midboss!.id].calls?.[key]; if (l) bark(b.w, b.a, l.text, gap, b.a.midboss!.id, l.tone); }
const speak = (w: World, a: Actor, when: 'intro' | 'turn' | 'death') => { const id = a.midboss!.id, l = MIDBOSS_LINES[id][when]; bark(w, a, l.text, 0, id, l.tone); };

export function defineMidboss(s: MidbossSpec) { specs.set(s.id, s); Brains.add(`midboss_${s.id}`, (w, a, dt) => think(s, w, a, dt)); }

/** Leben und Kraft nach Gruppengröße, einmal beim Auftritt */
function measure(w: World, a: Actor) {
  const p = partyOf(w), alone = w.heroes.length < 2, hp = p.bossHp * (alone ? ALONE.hp : 1), share = a.hp / a.stats.maxHp;
  a.mem.steady = p.bossPoise; a.stats.power *= p.bossDamage * (alone ? ALONE.power : 1); a.stats.maxHp = Math.round(a.stats.maxHp * hp); a.hp = a.stats.maxHp * share; a.mem.partyHp = p.foeHp * p.bossHp;
}
function think(s: MidbossSpec, w: World, a: Actor, dt: number) {
  const m = a.mem, now = w.state.time, def = Enemies.get(a.defId), place = placeOf(w, a), mid = a.midboss!;
  a.stamina = a.stats.maxStamina; m.taken = m.exposed > now || a.action?.id === 'stagger' ? 1.3 : (m.soft ?? 1);
  if (a.action?.id === 'stagger') { m.queue = []; m.next = Math.max(m.next ?? 0, now + a.action.recover - a.action.t + 0.4); }
  // ---- Auftritt. Wer verletzt gesetzt wird (Jagd nach einer Flucht), hat sich schon vorgestellt; die Phase folgt dem Lebensanteil.
  m.fresh ??= a.hp >= a.stats.maxHp * 0.98;
  if (!m.introAt) {
    if (!m.threat && !aliveHeroes(w).some((h) => dist(h.x, h.z, a.x, a.z) < 11 && w.has(h, 'invisible') === false)) return;
    m.introAt = now || 1e-3; m.alert = m.alarmed = true; m.queue = []; m.next = now + INTRO + 0.4; measure(w, a);
    const near = aliveHeroes(w).reduce<Actor | null>((o, h) => (!o || dist(h.x, h.z, a.x, a.z) < dist(o.x, o.z, a.x, a.z) ? h : o), null); if (near) a.facing = angleTo(a.x, a.z, near.x, near.z);
    if (!m.fresh) { m.introAt = now - INTRO || 1e-3; m.introLine = true; if (a.hp < a.stats.maxHp * def.midboss!.turn) { mid.phase = 2; s.onSettle?.(frame(w, a, a, dt, now, place)); } return; }
    w.emit({ type: 'midboss', actorId: a.id, midboss: s.id, what: 'intro' }); for (const p of w.players) story(w, p.id, metFlag(s.id)); setAction(a, 'intro', 0, 0, INTRO, 'roar'); w.status(a, 'invulnerable', INTRO); return;
  }
  if (!m.introLine && now - m.introAt > 0.6) { m.introLine = true; speak(w, a, 'intro'); }
  // ---- Wendung bei halbem Leben
  const turn = def.midboss!.turn;
  if (mid.phase < 2 && !m.turnEnd && now - m.introAt >= INTRO && a.hp < a.stats.maxHp * turn) {
    mid.phase = 2; m.turnEnd = now + TURN; a.hp = Math.max(a.hp, a.stats.maxHp * (turn - 0.03)); sweep(w, a); m.queue = []; m.exposed = 0; m.soft = 1; for (const st of [...a.statuses]) w.clearStatus(a, st.id);
    s.reset?.(w, a); setAction(a, 'turn', 0, 0, TURN, 'roar'); w.status(a, 'invulnerable', TURN); a.poise = a.maxPoise; w.emit({ type: 'midboss', actorId: a.id, midboss: s.id, what: 'turn' }); w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.7 });
    speak(w, a, 'turn'); s.onTurn?.(frame(w, a, a, dt, now, place));
  }
  if (mid.phase > 1 && w.state.mood.eclipse < s.dusk) w.state.mood.eclipse = Math.min(s.dusk, w.state.mood.eclipse + dt * 0.3); // danach führt wieder die Regie
  if (m.turnEnd) { mid.transition = clamp01(1 - (m.turnEnd - now) / TURN); if (now < m.turnEnd) return; m.turnEnd = 0; mid.transition = 0; m.next = now + 0.3; s.onSettle?.(frame(w, a, a, dt, now, place)); }
  if (now - m.introAt < INTRO) return;
  // ---- Alle geflohen: Kampf abbrechen, erholen, heimkehren
  if (!aliveHeroes(w).some((h) => dist(h.x, h.z, place.x, place.z) < place.r + 12)) {
    if ((m.away = (m.away ?? 0) + dt) > 6) {
      if (!m.reset) { m.reset = true; sweep(w, a); a.action = null; a.y = 0; m.queue = []; m.soft = 1; s.reset?.(w, a); }
      const cap = a.stats.maxHp * (mid.phase > 1 ? turn : 1); if (a.hp < cap) a.hp = Math.min(cap, a.hp + a.stats.maxHp * 0.03 * dt); if (dist(a.x, a.z, place.x, place.z) > 1.5) walkTo(w, a, place.x, place.z); return;
    }
  } else { m.away = 0; m.reset = false; }
  const t = (isGroup(w) ? turnTarget(w, a) : null) ?? pickTarget(w, a, def), b = frame(w, a, t ?? a, dt, now, place);
  if (s.tick?.(b)) return; if (a.action || a.intent.cast) return; if (!t) { if (dist(a.x, a.z, place.x, place.z) > 2) walkTo(w, a, place.x, place.z, 0.6); return; }
  a.intent.face = b.dir; if (m.exposed > now) return;
  // ---- Kette fortsetzen, sonst neuen Angriff wählen
  if (m.queue.length) { const id = m.queue.shift() as string, d = Abilities.get(id); if (b.gap < d.range + 3 && canCast(w, a, d) !== 'none') { delete a.cooldowns[id]; order(b, id, s); return; } }
  if (now >= m.next && Math.abs(angleDiff(a.facing, b.dir)) < 0.9) {
    const pool: { w: number; v: BossMove }[] = [];
    for (const mv of s.moves) { const d = Abilities.get(mv.id); if ((mv.phases && !mv.phases.includes(b.phase)) || b.gap < (mv.min ?? 0) || b.gap > (mv.max ?? d.range - a.radius) || canCast(w, a, d) !== 'ok' || (mv.when && !mv.when(b))) continue; pool.push({ w: mv.w * (m.last === mv.id ? 0.25 : 1), v: mv }); }
    if (pool.length) { const mv = w.rng.weighted(pool); m.queue = [...((typeof mv.then === 'function' ? mv.then(b) : mv.then) ?? [])]; order(b, mv.id, s); return; }
  }
  if (s.move) s.move(b); else stalk(b, s.keep, s.speed[b.phase - 1] ?? 1);
}
function order(b: Boss, id: string, s: MidbossSpec) {
  const i = b.a.intent, d = Abilities.get(id), r = s.rest[b.phase - 1]!; i.cast = id; i.aimX = b.t.x; i.aimZ = b.t.z; i.targetId = b.t.id; i.mx = i.mz = 0; i.face = null; b.m.last = id; b.m.lastAt = b.now;
  b.m.next = b.now + d.windup + d.active + d.recover + b.w.rng.range(r[0], r[1]) * partyOf(b.w).bossRest;
}
const frame = (w: World, a: Actor, t: Actor, dt: number, now: number, arena: Boss['arena']): Boss => ({ w, a, t, dt, now, arena, phase: a.midboss!.phase, m: a.mem, gap: t === a ? 99 : Math.max(0, dist(a.x, a.z, t.x, t.z) - a.radius - t.radius), dir: t === a ? a.facing : angleTo(a.x, a.z, t.x, t.z) });

/** Vom Akteurslauf nach seinem Tod aufgerufen */
export function endMidboss(w: World, a: Actor) { const s = specs.get(a.midboss!.id); if (!s) return; sweep(w, a); s.reset?.(w, a); speak(w, a, 'death'); w.emit({ type: 'midboss', actorId: a.id, midboss: s.id, what: 'down' }); for (const p of w.players) for (const f of [metFlag(s.id), beatenFlag(s.id)]) story(w, p.id, f); }
