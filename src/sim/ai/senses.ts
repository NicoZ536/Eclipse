/** Wahrnehmung, Bedrohung, Zielwahl und Gruppenalarm der Gegner. */
import { hushed } from '../world/together';
import type { Actor } from '../../contracts/sim';
import type { EnemyDef } from '../../contracts/defs';
import type { World } from '../World';
import { angleDiff, angleTo, dist } from '../../core/math';
import { lineClear } from '../movement';
import { aliveHeroes } from './util';
import { hears, isBlind, startles } from '../world/noise';
import { insight } from './insight';
import { temper } from './temper';

export const LEASH = 34;
export const leashOf = (a: Actor) => temper(a, 'leash') ?? LEASH;
/** Statusinstanz ohne Allokation */
export const statusOf = (a: Actor, id: string) => { for (const s of a.statuses) if (s.id === id) return s; return undefined; };
/** Angreifbar: kampffähig, gegnerisch, nicht unsichtbar und kein getrennter Mitspieler */
export const seen = (w: World, a: Actor, b: Actor) => w.isAlive(b) && b.team !== a.team && !b.mem.absent && !statusOf(b, 'invisible') && !statusOf(b, 'aboard');

/** Helden, auf die Angriffe zielen dürfen: kampffähig und nicht unsichtbar */
export const visibleHeroes = (w: World, a: Actor) => aliveHeroes(w).filter((h) => seen(w, a, h));
export function canPerceive(w: World, a: Actor, b: Actor, sense: number): boolean {
  if (!seen(w, a, b) || (!a.boss && !a.midboss && hushed(w))) return false; if (isBlind(w, a)) return startles(w, a, b); const d = dist(a.x, a.z, b.x, b.z);
  // Im Rücken wird schlechter gehört als vorne gesehen.
  const back = Math.abs(angleDiff(a.facing, angleTo(a.x, a.z, b.x, b.z))) > 1.9; if (d > (back ? sense * 0.6 : sense)) return false;
  return d < 3 || lineClear(w, a.x, a.z, b.x, b.z);
}
/** Weiß dieser Gegner, wo der Held ist? In der Unterstadt nur, solange er ihn hört. */
const sensed = (w: World, a: Actor, b: Actor) => seen(w, a, b) && (!isBlind(w, a) || hears(w, a, b));
/** Alarmiert Gruppe: selber Raum in Rufweite oder unmittelbare Nähe. Versetzt, damit nicht alle im selben Moment losstürmen. */
export function raiseAlarm(w: World, a: Actor) {
  const now = w.state.time; a.mem.alert = true; a.mem.alarmed = true;
  for (const b of w.state.actors) {
    if (b === a || b.dead || b.team !== a.team || b.boss || b.midboss || b.mem.alert || b.mem.alarmAt) continue; const d = dist(a.x, a.z, b.x, b.z);
    if (d < 8 || (d < 18 && a.mem.roomId >= 0 && b.mem.roomId === a.mem.roomId)) b.mem.alarmAt = now + 0.15 + d * 0.04 + w.rng.range(0, 0.25);
  }
}

/** Wählt das Ziel. Spott zwingt, Unsichtbare werden vergessen, Bedrohung zieht an, Wechsel kostet Überwindung. */
export function pickTarget(w: World, a: Actor, def: EnemyDef): Actor | null {
  const m = a.mem, now = w.state.time, taunt = statusOf(a, 'taunt'), leash = leashOf(a), ear = insight.ear;
  // Wer die Verbindung verliert, ist unverwundbar: Sein Spott bindet niemanden mehr.
  if (taunt) { const t = w.actor(taunt.srcId); if (w.isAlive(t) && t.team !== a.team && !t.mem.absent) { m.target = t.id; m.alert = true; if (!m.alarmed) raiseAlarm(w, a); ear?.target(a, t, true); return t; } }
  const cur = m.target ? w.actor(m.target) : undefined, curOk = !!cur && !(m.skipId === cur.id && now < m.skipUntil) && sensed(w, a, cur) && dist(a.x, a.z, cur.x, cur.z) < leash;
  if (curOk && now < (m.thinkAt ?? 0)) return cur!;
  m.thinkAt = now + 0.35 + (a.id % 5) * 0.04;
  const threat: Record<string, number> = (m.threat ??= {}); let sum = 1; for (const k in threat) { threat[k]! *= 0.93; sum += threat[k]!; }
  if (!m.alert && sum === 1 && temper(a, 'passive')) { m.alarmAt = 0; return null; }
  if (!m.alert) { if (m.alarmAt && now >= m.alarmAt) m.alert = true; else { if (!w.state.actors.some((h) => h.team !== a.team && canPerceive(w, a, h, temper(a, 'sense') ?? def.sense))) return null; m.alert = true; } }
  if (!m.alarmed) raiseAlarm(w, a);
  let best: Actor | null = null, bs = -Infinity;
  for (const h of w.state.actors) {
    if (h.team === a.team || !sensed(w, a, h) || (m.skipId === h.id && now < m.skipUntil)) continue; const d = dist(a.x, a.z, h.x, h.z); if (d > leash) continue;
    const s = (12 - d) * 0.28 + ((threat[h.id] ?? 0) / sum) * 5 + (h === cur ? 1.3 : 0) + (h.kind === 'player' ? 0.8 : h.kind === 'summon' ? -1.2 : h.defId === 'c_guardian' ? 1.2 : 0) + (h.hp < h.stats.maxHp * 0.3 ? 0.5 : 0);
    ear?.rate(a, h, s); if (s > bs) { bs = s; best = h; }
  }
  ear?.target(a, best, false); m.target = best?.id ?? 0; if (best) { m.lastX = best.x; m.lastZ = best.z; m.lostAt = 0; }
  return best;
}
