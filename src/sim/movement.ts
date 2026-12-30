import type { Actor, Gate, Interactable, LevelMap } from '../contracts/sim';
import type { World } from './World';
import { clamp, turnTowards, hypot } from '../core/math';
import { Enemies } from './registry';
import { RULES, bodyRule, frictionOf, stilled } from './rules';
import { bodiesNear, bodyAt, bodyDist, GIANT, lintelsOf, looseOf } from './colliders';

export function solidAt(map: LevelMap, x: number, z: number): boolean {
  const cx = Math.floor(x), cz = Math.floor(z);
  return cx < 0 || cz < 0 || cx >= map.w || cz >= map.h || map.solid[cz * map.w + cx] === 1;
}

/** Ergebnis von `resolveAt`, gilt bis zum nächsten Aufruf */
const spot = { x: 0, z: 0, hit: false };
/** Reserve der Vorauswahl über das Quadrat: Was knapp scheint, entscheidet wie bisher die genaue Länge. */
const NEAR = 1 + 1e-9;
/** Kante zu einem ebenfalls blockierten Nachbarn: nur als letzte Wahl, sonst pendelt der Kreis in Innenecken. */
const edge = (map: LevelMap, cx: number, cz: number, v: number) => (solidAt(map, cx + 0.5, cz + 0.5) ? v + 10 : v);

/** Schiebt einen Kreis aus Wänden, Hindernissen und geschlossenen Toren. Läuft tausendfach je Schritt, darum ohne neue Objekte: Das Ergebnis liegt in einem gemeinsamen Feld und ist sofort auszulesen. */
export function resolveAt(map: LevelMap, gates: readonly Gate[], x: number, z: number, r: number): Readonly<typeof spot> {
  let hit = false; const { w, h, solid } = map, r2 = r * r * NEAR;
  for (let it = 0; it < 4; it++) { // mehrere Durchgänge für Winkel zwischen zwei Körpern
    const ox = x, oz = z, x0 = Math.floor(x - r), x1 = Math.floor(x + r), z0 = Math.floor(z - r), z1 = Math.floor(z + r);
    for (let cz = z0; cz <= z1; cz++) for (let cx = x0; cx <= x1; cx++) {
      if (cx >= 0 && cz >= 0 && cx < w && cz < h && solid[cz * w + cx] !== 1) continue;
      const nx = x < cx ? cx : x > cx + 1 ? cx + 1 : x, nz = z < cz ? cz : z > cz + 1 ? cz + 1 : z, dx = x - nx, dz = z - nz; if (dx * dx + dz * dz > r2) continue;
      const d = hypot(dx, dz); if (d >= r) continue;
      hit = true;
      if (d > 1e-5) { x = nx + (dx / d) * r; z = nz + (dz / d) * r; }
      else { // Mittelpunkt in der Wand: über die nächste freie Kante hinaus
        const l = edge(map, cx - 1, cz, x - cx), ri = edge(map, cx + 1, cz, cx + 1 - x), t = edge(map, cx, cz - 1, z - cz), b = edge(map, cx, cz + 1, cz + 1 - z), m = Math.min(l, ri, t, b);
        if (m === l) x = cx - r; else if (m === ri) x = cx + 1 + r; else if (m === t) z = cz - r; else z = cz + 1 + r;
      }
    }
    // Riesen stoßen zusätzlich an niedrige Bogenscheitel
    for (let near = bodiesNear(map, x, z), more = r >= GIANT; ; near = lintelsOf(map), more = false) {
      for (let i = 0; i < near.length; i++) { const b = near[i]!, t = bodyAt(b, x, z), px = b.x + b.dx * t, pz = b.z + b.dz * t, dx = x - px, dz = z - pz, rr = r + b.r; if (dx * dx + dz * dz > rr * rr * NEAR) continue; const d = hypot(dx, dz); if (d < rr) { hit = true; const k = d > 1e-4 ? rr / d : 0; x = k ? px + dx * k : px + rr; z = k ? pz + dz * k : pz; } }
      if (!more) break;
    }
    for (let i = 0, loose = looseOf(map); i < loose.length; i++) { const b = loose[i]!, dx = x - b.x, dz = z - b.z, d = hypot(dx, dz), rr = r + b.r; if (d < rr) { hit = true; const k = d > 1e-4 ? rr / d : 0; x = b.x + (k ? dx * k : rr); z = b.z + dz * k; } }
    for (let i = 0; i < gates.length; i++) { const g = gates[i]!; if (!g.closed) continue;
      const ux = Math.cos(g.rot), uz = -Math.sin(g.rot), dx = x - g.x, dz = z - g.z, along = clamp(dx * ux + dz * uz, -g.len / 2, g.len / 2);
      const nx = g.x + ux * along, nz = g.z + uz * along, ex = x - nx, ez = z - nz, d = hypot(ex, ez), rr = r + 0.3;
      if (d < rr) { hit = true; const k = d > 1e-4 ? rr / d : 1; x = nx + ex * k; z = nz + ez * k; }
    }
    if (x === ox && z === oz) break;
  }
  spot.x = x; spot.z = z; spot.hit = hit; return spot;
}
/** Wie `resolveAt`, als eigenes Objekt zum Behalten */
export function resolveCircle(map: LevelMap, gates: readonly Gate[], x: number, z: number, r: number): { x: number; z: number; hit: boolean } { const p = resolveAt(map, gates, x, z, r); return { x: p.x, z: p.z, hit: p.hit }; }

export function isFree(w: World, x: number, z: number, r: number): boolean {
  if (solidAt(w.map, x, z)) return false;
  return !resolveAt(w.map, w.state.gates, x, z, r).hit;
}

/** Führt von a nach b eine Gerade ohne Wand, Wasser, Hindernis oder geschlossenes Tor? (Gleiche Seite, nicht volle Körperbreite.) */
export function pathClear(w: World, ax: number, az: number, bx: number, bz: number): boolean {
  const n = Math.max(1, Math.ceil(hypot(bx - ax, bz - az) / 0.3));
  for (let i = 1; i <= n; i++) { const t = i / n; if (!isFree(w, ax + (bx - ax) * t, az + (bz - az) * t, 0.2)) return false; }
  return true;
}

/** Freie Gerade zwischen zwei Punkten (für Projektile und KI-Sicht). Hohe Hindernisse blockieren, Deko nicht. `onto`: Worin das Ziel selbst steht, zählt nicht; ein bewachter Stein verdeckt sich sonst selbst. */
export function lineClear(w: World, ax: number, az: number, bx: number, bz: number, r = 0.1, onto = false): boolean {
  const d = hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(d / 0.5));
  for (let i = 1; i <= n; i++) { const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (blocksShot(w, x, z, r, onto ? bx : NaN, bz)) return false; }
  return true;
}
/** Trifft ein Geschoss hier auf etwas? Wasser, Lava und Leere sind überfliegbar. Körper, in denen der Punkt `tx`/`tz` liegt, zählen nicht. */
export function blocksShot(w: World, x: number, z: number, r = 0.1, tx = NaN, tz = NaN): boolean {
  const cx = Math.floor(x), cz = Math.floor(z), m = w.map;
  if (cx < 0 || cz < 0 || cx >= m.w || cz >= m.h) return true;
  const i = cz * m.w + cx; if (m.solid[i] === 1) { const f = m.fill[i]; if (f !== 1 && f !== 5 && f !== 6) return true; }
  const near = bodiesNear(m, x, z), gates = w.state.gates; for (let i = 0; i < near.length; i++) if (near[i]!.cover && bodyDist(near[i]!, x, z) < r && !(bodyDist(near[i]!, tx, tz) < 0)) return true; for (let i = 0, loose = looseOf(m); i < loose.length; i++) if (bodyDist(loose[i]!, x, z) < r) return true;
  for (let i = 0; i < gates.length; i++) { const g = gates[i]!; if (!g.closed) continue; const ux = Math.cos(g.rot), uz = -Math.sin(g.rot), dx = x - g.x, dz = z - g.z, al = dx * ux + dz * uz; if (Math.abs(al) < g.len / 2 && Math.abs(dx * uz - dz * ux) < 0.4) return true; }
  return false;
}

export interface MoveInputs { vx: number; vz: number; kx: number; kz: number }

/** Integriert Bewegung. Wunschgeschwindigkeit steht in vx/vz (gesetzt von combat/actions), Impulse in kx/kz. */
export function moveActors(w: World, dt: number) {
  if (stilled(w)) return; const list = w.state.actors;
  for (const a of list) {
    if (a.dead || seated(a) || w.held.has(a.id)) continue;
    travel(w, a, dt);
  }
  // Weiche Trennung: Akteure überlappen nicht, Spieler werden von Gegnern nicht geschoben, Verbündete weichen aus.
  const near = w.grid.take();
  for (const a of list) {
    if (a.dead || a.downed || a.y > 1 || veiled(a) || seated(a)) continue;
    const n = w.grid.collect(a.x, a.z, a.radius + 2, near);
    for (let i = 0; i < n; i++) {
      const b = near[i]!; if (b.id <= a.id || b.dead || b.downed || b.y > 1) continue;
      const dx = b.x - a.x, dz = b.z - a.z, rr = (a.radius + b.radius) * 0.95, d2 = dx * dx + dz * dz; if (d2 >= rr * rr || veiled(b)) continue;
      const dodge = a.action?.id === 'dodge' || b.action?.id === 'dodge';
      // Rollen gehen durch jeden Gegner. Unter Verbündeten weichen Begleiter und Beschwörungen trotzdem aus.
      if (a.team !== b.team ? dodge : (dodge || a.kind === 'player' || b.kind === 'player') && !yields(a) && !yields(b)) continue;
      const d = Math.sqrt(d2) || 0.01, ux = d2 ? dx / d : 1, uz = d2 ? dz / d : 0;
      separate(w, a, b, ux, uz, rr - d);
    }
  }
  w.grid.give(near); if (w.mem.haul) makeWay(w, w.mem.haul);
}
/** Nachgeholter Schritt eines einzelnen Spielers (`World.catchUp`): Außer Wänden bremst ihn nur, was sich nicht schieben lässt. */
export function moveOne(w: World, a: Actor, dt: number) {
  if (a.dead || seated(a)) return; travel(w, a, dt); if (a.downed || a.y > 1 || a.action?.id === 'dodge') return;
  const near = w.grid.take(), n = w.grid.collect(a.x, a.z, a.radius + 2, near);
  for (let i = 0; i < n; i++) {
    const b = near[i]!; if (b.team === a.team || !(b.boss || fixed(b)) || b.dead || b.downed || b.y > 1 || veiled(b)) continue;
    const dx = b.x - a.x, dz = b.z - a.z, rr = (a.radius + b.radius) * 0.95, d = hypot(dx, dz); if (d < rr) separate(w, a, b, d ? dx / d : 1, d ? dz / d : 0, rr - d);
  }
  w.grid.give(near);
}
/** Etwas Rollendes, dem man ausweicht: eine Strecke vom Heck bis vor das Zugtier mit Halbmesser */ export interface Haul { x: number; z: number; dx: number; dz: number; r: number }
/** Alles, was gerade rollt (`data.haul` = Halbmesser, `data.pole` = Länge bis zum Zugtier); auch die Vorhersage im Browser fragt danach */
export const haulOf = (things: readonly Interactable[]): Haul[] | undefined => { const l = things.filter((i) => i.data.haul).map((i) => { const s = Math.sin(i.rot), c = Math.cos(i.rot), len = i.data.pole + 1.1; return { x: i.x - s * 0.6, z: i.z - c * 0.6, dx: s * len, dz: c * len, r: i.data.haul as number }; }); return l.length ? l : undefined; };
/** So weit rückt man je Tick höchstens zur Seite (7 m/s) */ const ASIDE = 0.12;
/**
 * Der Wagen schiebt jeden zur Seite, der ihm im Weg steht. Wer selbst dagegenläuft, wird nur halb so schnell und kommt hindurch: So klemmt er niemanden ein,
 * kein Weg ist je versperrt, und Gegner wie Begleiter brauchen keinen Umweg.
 */
function makeWay(w: World, haul: readonly Haul[]) {
  for (const a of w.state.actors) {
    if (a.dead || a.downed || a.boss || a.y > 1 || fixed(a) || seated(a) || a.action?.id === 'dodge') continue;
    for (const h of haul) {
      const t = clamp(((a.x - h.x) * h.dx + (a.z - h.z) * h.dz) / (h.dx * h.dx + h.dz * h.dz), 0, 1), dx = a.x - h.x - h.dx * t, dz = a.z - h.z - h.dz * t, d = hypot(dx, dz), o = h.r + a.radius * 0.8 - d; if (o <= 0) continue;
      const ux = d > 1e-3 ? dx / d : h.dz / hypot(h.dx, h.dz), uz = d > 1e-3 ? dz / d : -h.dx / hypot(h.dx, h.dz), against = -((a.x - a.px) * ux + (a.z - a.pz) * uz), k = Math.min(o, against > 0.01 ? against / 2 : hypot(a.x - a.px, a.z - a.pz) > 0.01 ? 0 : ASIDE);
      for (const m of [1, -1]) if (k > 0 && isFree(w, a.x + ux * k * m, a.z + uz * k * m, a.radius)) { a.x += ux * k * m; a.z += uz * k * m; break; }
    }
  }
}
/** Wer im Boot sitzt, bewegt sich mit ihm (world/sea) */
function seated(a: Actor) { if (a.team !== 'heroes') return false; const l = a.statuses; for (let i = 0; i < l.length; i++) if (l[i]!.id === 'aboard') return true; return false; }
/** Unsichtbare Gegner sind auch nicht im Weg, sonst liefe man gegen Luft. */
function veiled(a: Actor) { if (bodyRule(a, 'ghost')) return true; if (a.team !== 'foes') return false; const l = a.statuses; for (let i = 0; i < l.length; i++) if (l[i]!.id === 'invisible') return true; return false; }
const yields = (a: Actor) => a.kind === 'companion' || a.kind === 'summon';
/** Akteure mit Grundgeschwindigkeit 0 (Trainingspuppe, zu haltendes Feuer) sind unverrückbar. Status wie Betäubung zählt nicht. */
const fixed = (a: Actor) => bodyRule(a, 'frozen') || (bodyRule(a, 'solid') ?? unmoved(a));
const unmoved = (a: Actor) => (a.kind === 'enemy' && Enemies.find(a.defId)?.speed === 0) || a.defId === 'ward_fire' || a.defId === 'ward_site';
const mass = (a: Actor) => (fixed(a) ? Infinity : bodyRule(a, 'mass') ?? ownMass(a));
/** Masse, wie das Spiel sie ansetzt */
export const ownMass = (a: Actor) => (a.kind === 'player' ? 1000 : a.boss ? 5000 : a.kind === 'companion' ? 2 : a.kind === 'summon' ? 1 : a.radius * a.radius * 30 * (a.maxPoise >= 200 ? 8 : 1));
/** So weit löst sich je Tick höchstens eine Überlappung mit Bossen oder Unverrückbaren (6 m/s): kein Sprung nach einer Rolle; schnelle Bossstürme gehen durch den Spieler hindurch. */
const EASE = 0.1;

/** Eigener Weg dieses Ticks in Richtung (ux, uz), höchstens `o` */
const own = (m: Actor, ux: number, uz: number, sign: number, o: number) => clamp(((m.x - m.px) * ux + (m.z - m.pz) * uz) * sign, 0, o);
/** Löst die Überlappung `o` auf; (ux, uz) zeigt von a nach b. */
function separate(w: World, a: Actor, b: Actor, ux: number, uz: number, o: number) {
  const ma = mass(a), mb = mass(b); let sa: number, sb: number;
  if (ma === Infinity || mb === Infinity) { if (ma === mb) return; sa = ma === Infinity ? 0 : Math.min(o, own(a, ux, uz, 1, o) + EASE); sb = mb === Infinity ? 0 : Math.min(o, own(b, ux, uz, -1, o) + EASE); }
  else if (a.team !== b.team && (a.kind === 'player') !== (b.kind === 'player')) {
    const pa = a.kind === 'player', p = pa ? a : b, foe = pa ? b : a; let sp = 0, sf = o;
    if (foe.boss) { // Der Spieler schiebt keine Bosse weg: Er nimmt höchstens den eigenen Weg dieses Ticks zurück, wird also gebremst, nie geschoben.
      sp = own(p, ux, uz, pa ? 1 : -1, o); sf = Math.min(o - sp, EASE);
    }
    sa = pa ? sp : sf; sb = pa ? sf : sp;
  } else { sa = o * (mb / (ma + mb)); sb = o * (ma / (ma + mb)); }
  if (sa > 0) shift(w, a, -ux * sa, -uz * sa); if (sb > 0) shift(w, b, ux * sb, uz * sb);
}
/** In Teilschritten, damit der Mittelpunkt nie über eine Tor- oder Wandlinie springt. */
function shift(w: World, a: Actor, dx: number, dz: number) {
  if (bodyRule(a, 'through')) { a.x += dx; a.z += dz; return; }
  const n = Math.max(1, Math.ceil(hypot(dx, dz) / 0.3));
  for (let i = 0; i < n; i++) { const p = resolveAt(w.map, w.state.gates, a.x + dx / n, a.z + dz / n, a.radius); a.x = p.x; a.z = p.z; }
}

/** Eigener Weg eines Akteurs in diesem Schritt, mit den Regeln für seinen Körper */
function travel(w: World, a: Actor, dt: number) {
  if (bodyRule(a, 'frozen')) { a.vx = a.vz = a.kx = a.kz = 0; return; }
  if (bodyRule(a, 'through')) { a.x += (a.vx + a.kx) * dt; a.z += (a.vz + a.kz) * dt; fade(a, dt, frictionOf(a)); return; }
  integrate(w.map, w.state.gates, a, dt, frictionOf(a));
}
/** Stöße klingen ab */
function fade(a: Pick<Actor, 'kx' | 'kz'>, dt: number, friction: number) { const f = Math.exp(-6 * friction * dt); a.kx *= f; a.kz *= f; if (Math.abs(a.kx) + Math.abs(a.kz) < 0.05) a.kx = a.kz = 0; }
/** Wie stark ein Stoß wirkt: Schwereres rückt weniger. Ohne Regeln genau 1. */
export const shoveOf = (a: Actor) => { if (bodyRule(a, 'frozen')) return 0; const m = bodyRule(a, 'mass'); return m === undefined ? RULES.push : (RULES.push * ownMass(a)) / Math.max(0.01, m); };
/** Auch von der clientseitigen Vorhersage benutzt. */
export function integrate(map: LevelMap, gates: Gate[], a: Pick<Actor, 'x' | 'z' | 'vx' | 'vz' | 'kx' | 'kz' | 'radius'>, dt: number, friction = RULES.friction) {
  const dx = (a.vx + a.kx) * dt, dz = (a.vz + a.kz) * dt, n = Math.max(1, Math.ceil(hypot(dx, dz) / 0.35));
  for (let i = 0; i < n; i++) { const p = resolveAt(map, gates, a.x + dx / n, a.z + dz / n, a.radius); a.x = p.x; a.z = p.z; }
  fade(a, dt, friction);
}
export const face = (a: Actor, dir: number, rate: number, dt: number) => { a.facing = turnTowards(a.facing, dir, rate * dt); };
