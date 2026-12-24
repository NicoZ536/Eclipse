/** Hiebe auf Dinge, die keine Gegner sind (Fässer, Kisten), und Abstand halten: gemeinsame Bausteine der Hauptleute. */
import type { Actor, Zone } from '../../../contracts/sim';
import type { World } from '../../World';
import { angleDiff, angleTo, dist } from '../../../core/math';
import { ownerOf } from '../../combat/damage';
import { shapeHits, wallBetween } from '../../combat/shapes';
import { Abilities } from '../../registry';
import { navOf, walkTo } from '../nav';
import { expose, stalk, type Boss } from './core';

export interface Blow { by: Actor; /** Schlagrichtung */ dir: number }
/**
 * Neuer Treffer eines Spielers (oder seiner Beschworenen) auf diese Stelle. Jede Aktion und jedes Geschoss zählt je Zone einmal.
 * Begleiter zählen nicht: Die Gewohnheit eines Hauptmanns nutzt der Spieler.
 */
export function blowOn(w: World, z: Zone, r: number): Blow | null {
  const seen = (z.mem.struck ??= {}) as Record<string, number>;
  for (const a of w.state.actors) {
    const act = a.action; if (a.team !== 'heroes' || a.kind === 'companion' || a.dead || !act || act.phase === 'windup' || seen[a.id] === a.anim.seq) continue;
    const d = Abilities.find(act.id); if (!d || dist(a.x, a.z, z.x, z.z) > 14) continue; let hit = false;
    if (d.hits?.length) for (let i = 0; i < Math.min(act.hit, d.hits.length) && !hit; i++) { const h = d.hits[i]!, at = h.origin === 'aim'; hit = shapeHits(h.shape, at ? act.aimX : a.x, at ? act.aimZ : a.z, act.aim, z.x, z.z, r); }
    else if (act.phase === 'active' && !d.tags.some((t) => t === 'ranged' || t === 'heal' || t === 'protect')) hit = shapeHits({ k: 'cone', r: Math.min(d.range, 3), arc: d.aim === 'self' ? 6.28 : 2.4 }, a.x, a.z, act.aim, z.x, z.z, r);
    if (!hit || wallBetween(w, a.x, a.z, z.x, z.z)) continue;
    seen[a.id] = a.anim.seq; const to = angleTo(a.x, a.z, z.x, z.z); return { by: a, dir: Math.abs(angleDiff(act.aim, to)) < 1 ? act.aim : to };
  }
  for (const p of w.state.projectiles) {
    if (p.team !== 'heroes' || p.mem.done || seen[`p${p.id}`] || dist(p.x, p.z, z.x, z.z) > r + p.radius) continue; const by = w.actor(p.ownerId); if (!by || by.kind === 'companion') continue;
    seen[`p${p.id}`] = 1; return { by, dir: p.dir };
  }
  return null;
}
/** Stammt dieser Treffer von einem Spieler? */
export const byPlayer = (w: World, src: Actor | null) => !!src && ownerOf(w, src).kind === 'player';
/** Lohn der Gewohnheit: Er liegt offen, und Treffer wiegen `k`-fach. Läuft über `gape` im Tick des Hauptmanns. */
export function open(w: World, a: Actor, dur: number, k: number) { expose(w, a, dur); w.status(a, 'vulnerable', dur); a.mem.openUntil = w.state.time + dur; a.mem.openK = k; }
export function gape(b: Boss) { if (b.m.openUntil > b.now) b.m.taken = b.m.openK; }
/** Beendet eine Zone sofort, ohne Wirkung und ohne onEnd. */
export function drop(w: World, id: number | undefined) { if (id) { const z = w.state.zones.find((q) => q.id === id); if (z) { z.mem = {}; z.t = z.arm + z.life; } } }

/** Schützen halten Abstand: zurückweichen, wo Platz ist, sonst seitlich vorbei; ist das Ziel zu fern, nachrücken. */
export function hover(b: Boss, min: number, max: number, speed: number) {
  const { w, a, t, arena } = b; if (b.gap > max) return void walkTo(w, a, t.x, t.z, speed, t.id); if (b.gap >= min) return stalk(b, max, speed);
  const n = navOf(w), away = b.dir + Math.PI; let best = away, bs = -Infinity;
  for (const o of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) { let d = 0; while (d < 4 && n.fits(a.x + Math.sin(away + o) * (d + 0.5), a.z + Math.cos(away + o) * (d + 0.5), a.radius) && dist(a.x + Math.sin(away + o) * d, a.z + Math.cos(away + o) * d, arena.x, arena.z) < arena.r - a.radius) d += 0.5; const s = d - Math.abs(o) * 0.8 + (Math.sign(o) === b.m.hoverSide ? 0.6 : 0); if (s > bs) { bs = s; best = away + o; } }
  b.m.hoverSide = Math.sign(angleDiff(away, best)); a.intent.mx = Math.sin(best); a.intent.mz = Math.cos(best); a.intent.speed = speed; a.intent.face = b.dir;
}
/** Weitester freier Weg nach hinten: Richtung und Länge */
export function escape(w: World, a: Actor, from: { x: number; z: number }, far: number): { dir: number; d: number } {
  const n = navOf(w), away = angleTo(from.x, from.z, a.x, a.z); let dir = away, best = 0; for (const o of [0, 0.4, -0.4, 0.9, -0.9, 1.5, -1.5, 2.2, -2.2]) { let d = 0; while (d < far && n.fits(a.x + Math.sin(away + o) * (d + 0.5), a.z + Math.cos(away + o) * (d + 0.5), a.radius)) d += 0.5; if (d > best + 1) { best = d; dir = away + o; } } return { dir, d: best };
}
