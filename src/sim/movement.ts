import type { Actor, Gate, LevelMap, PropPlacement } from '../contracts/sim';
import type { World } from './World';
import { clamp, turnTowards } from '../core/math';
import { Enemies } from './registry';

const BUCKET = 4;
const propIndex = new WeakMap<LevelMap, Map<number, PropPlacement[]>>();
function propsNear(map: LevelMap, x: number, z: number): PropPlacement[] {
  let idx = propIndex.get(map);
  if (!idx) {
    idx = new Map();
    for (const p of map.props) if (p.collide > 0) {
      const x0 = Math.floor((p.x - p.collide - 1.5) / BUCKET), x1 = Math.floor((p.x + p.collide + 1.5) / BUCKET), z0 = Math.floor((p.z - p.collide - 1.5) / BUCKET), z1 = Math.floor((p.z + p.collide + 1.5) / BUCKET);
      for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) { const k = cx * 4096 + cz; let l = idx.get(k); if (!l) idx.set(k, (l = [])); l.push(p); }
    }
    propIndex.set(map, idx);
  }
  return idx.get(Math.floor(x / BUCKET) * 4096 + Math.floor(z / BUCKET)) ?? [];
}

export function solidAt(map: LevelMap, x: number, z: number): boolean {
  const cx = Math.floor(x), cz = Math.floor(z);
  return cx < 0 || cz < 0 || cx >= map.w || cz >= map.h || map.solid[cz * map.w + cx] === 1;
}

/** Schiebt einen Kreis aus Wänden, Hindernissen und geschlossenen Toren. */
export function resolveCircle(map: LevelMap, gates: Gate[], x: number, z: number, r: number): { x: number; z: number; hit: boolean } {
  let hit = false;
  for (let it = 0; it < 2; it++) {
    const x0 = Math.floor(x - r), x1 = Math.floor(x + r), z0 = Math.floor(z - r), z1 = Math.floor(z + r);
    for (let cz = z0; cz <= z1; cz++) for (let cx = x0; cx <= x1; cx++) {
      if (!solidAt(map, cx + 0.5, cz + 0.5)) continue;
      const nx = clamp(x, cx, cx + 1), nz = clamp(z, cz, cz + 1); let dx = x - nx, dz = z - nz; const d = Math.hypot(dx, dz);
      if (d >= r) continue;
      hit = true;
      if (d > 1e-5) { x = nx + (dx / d) * r; z = nz + (dz / d) * r; }
      else { // Mittelpunkt in der Wand: über die nächste freie Kante hinaus
        // Kanten zu ebenfalls blockierten Nachbarn nur als letzte Wahl, sonst pendelt der Kreis in Innenecken.
        const edge = (ox: number, oz: number, v: number) => (solidAt(map, cx + ox + 0.5, cz + oz + 0.5) ? v + 10 : v);
        const l = edge(-1, 0, x - cx), ri = edge(1, 0, cx + 1 - x), t = edge(0, -1, z - cz), b = edge(0, 1, cz + 1 - z), m = Math.min(l, ri, t, b);
        if (m === l) x = cx - r; else if (m === ri) x = cx + 1 + r; else if (m === t) z = cz - r; else z = cz + 1 + r;
      }
    }
    for (const p of propsNear(map, x, z)) { const dx = x - p.x, dz = z - p.z, rr = r + p.collide, d = Math.hypot(dx, dz); if (d < rr) { hit = true; const k = d > 1e-4 ? rr / d : 0; x = k ? p.x + dx * k : p.x + rr; z = k ? p.z + dz * k : p.z; } }
    for (const g of gates) if (g.closed) {
      const ux = Math.cos(g.rot), uz = -Math.sin(g.rot), dx = x - g.x, dz = z - g.z, along = clamp(dx * ux + dz * uz, -g.len / 2, g.len / 2);
      const nx = g.x + ux * along, nz = g.z + uz * along, ex = x - nx, ez = z - nz, d = Math.hypot(ex, ez), rr = r + 0.3;
      if (d < rr) { hit = true; const k = d > 1e-4 ? rr / d : 1; x = nx + ex * k; z = nz + ez * k; }
    }
  }
  return { x, z, hit };
}

export function isFree(w: World, x: number, z: number, r: number): boolean {
  if (solidAt(w.map, x, z)) return false;
  const p = resolveCircle(w.map, w.state.gates, x, z, r); return !p.hit;
}

/** Führt von a nach b eine Gerade ohne Wand, Wasser, Hindernis oder geschlossenes Tor? (Gleiche Seite, nicht volle Körperbreite.) */
export function pathClear(w: World, ax: number, az: number, bx: number, bz: number): boolean {
  const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.3));
  for (let i = 1; i <= n; i++) { const t = i / n; if (!isFree(w, ax + (bx - ax) * t, az + (bz - az) * t, 0.2)) return false; }
  return true;
}

/** Freie Gerade zwischen zwei Punkten (für Projektile und KI-Sicht). Hohe Hindernisse blockieren, Deko nicht. */
export function lineClear(w: World, ax: number, az: number, bx: number, bz: number, r = 0.1): boolean {
  const d = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(d / 0.5));
  for (let i = 1; i <= n; i++) { const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (blocksShot(w, x, z, r)) return false; }
  return true;
}
/** Trifft ein Geschoss hier auf etwas? Wasser, Lava und Leere sind überfliegbar. */
export function blocksShot(w: World, x: number, z: number, r = 0.1): boolean {
  const cx = Math.floor(x), cz = Math.floor(z), m = w.map;
  if (cx < 0 || cz < 0 || cx >= m.w || cz >= m.h) return true;
  const i = cz * m.w + cx; if (m.solid[i] === 1) { const f = m.fill[i]; if (f !== 1 && f !== 5 && f !== 6) return true; }
  for (const p of propsNear(m, x, z)) if (p.collide >= 0.35 && Math.hypot(p.x - x, p.z - z) < p.collide + r) return true;
  for (const g of w.state.gates) if (g.closed) { const ux = Math.cos(g.rot), uz = -Math.sin(g.rot), dx = x - g.x, dz = z - g.z, al = dx * ux + dz * uz; if (Math.abs(al) < g.len / 2 && Math.abs(dx * uz - dz * ux) < 0.4) return true; }
  return false;
}

export interface MoveInputs { vx: number; vz: number; kx: number; kz: number }

/** Integriert Bewegung. Wunschgeschwindigkeit steht in vx/vz (gesetzt von combat/actions), Impulse in kx/kz. */
export function moveActors(w: World, dt: number) {
  const list = w.state.actors;
  for (const a of list) {
    if (a.dead) continue;
    integrate(w.map, w.state.gates, a, dt);
  }
  // Weiche Trennung: Akteure überlappen nicht, Spieler werden von Gegnern nicht geschoben, Verbündete weichen aus.
  for (const a of list) {
    if (a.dead || a.downed || a.y > 1) continue;
    w.grid.each(a.x, a.z, a.radius + 2, (b) => {
      if (b.id <= a.id || b.dead || b.downed || b.y > 1) return;
      const dx = b.x - a.x, dz = b.z - a.z, rr = (a.radius + b.radius) * 0.95, d2 = dx * dx + dz * dz; if (d2 >= rr * rr) return;
      const dodge = a.action?.id === 'dodge' || b.action?.id === 'dodge';
      // Rollen gehen durch jeden Gegner. Unter Verbündeten weichen Begleiter und Beschwörungen trotzdem aus.
      if (a.team !== b.team ? dodge : (dodge || a.kind === 'player' || b.kind === 'player') && !yields(a) && !yields(b)) return;
      const d = Math.sqrt(d2) || 0.01, ux = d2 ? dx / d : 1, uz = d2 ? dz / d : 0;
      separate(w, a, b, ux, uz, rr - d);
    });
  }
}
const yields = (a: Actor) => a.kind === 'companion' || a.kind === 'summon';
/** Akteure mit Grundgeschwindigkeit 0 (Trainingspuppe) sind unverrückbar. Status wie Betäubung zählt nicht. */
const fixed = (a: Actor) => a.kind === 'enemy' && Enemies.find(a.defId)?.speed === 0;
const mass = (a: Actor) => (fixed(a) ? Infinity : a.kind === 'player' ? 1000 : a.boss ? 5000 : a.kind === 'companion' ? 2 : a.kind === 'summon' ? 1 : a.radius * a.radius * 30 * (a.maxPoise >= 200 ? 8 : 1));
/** So weit löst sich je Tick höchstens eine Überlappung mit Bossen oder Unverrückbaren (6 m/s): kein Sprung nach einer Rolle; schnelle Bossstürme gehen durch den Spieler hindurch. */
const EASE = 0.1;

/** Löst die Überlappung `o` auf; (ux, uz) zeigt von a nach b. */
function separate(w: World, a: Actor, b: Actor, ux: number, uz: number, o: number) {
  const ma = mass(a), mb = mass(b); let sa: number, sb: number;
  /** Eigener Weg dieses Ticks auf den anderen zu, höchstens die Überlappung */
  const own = (m: Actor) => clamp(((m.x - m.px) * ux + (m.z - m.pz) * uz) * (m === a ? 1 : -1), 0, o);
  if (ma === Infinity || mb === Infinity) { if (ma === mb) return; sa = ma === Infinity ? 0 : Math.min(o, own(a) + EASE); sb = mb === Infinity ? 0 : Math.min(o, own(b) + EASE); }
  else if (a.team !== b.team && (a.kind === 'player') !== (b.kind === 'player')) {
    const pa = a.kind === 'player', p = pa ? a : b, foe = pa ? b : a; let sp = 0, sf = o;
    if (foe.boss) { // Der Spieler schiebt keine Bosse weg: Er nimmt höchstens den eigenen Weg dieses Ticks zurück, wird also gebremst, nie geschoben.
      sp = own(p); sf = Math.min(o - sp, EASE);
    }
    sa = pa ? sp : sf; sb = pa ? sf : sp;
  } else { sa = o * (mb / (ma + mb)); sb = o * (ma / (ma + mb)); }
  if (sa > 0) shift(w, a, -ux * sa, -uz * sa); if (sb > 0) shift(w, b, ux * sb, uz * sb);
}
/** In Teilschritten, damit der Mittelpunkt nie über eine Tor- oder Wandlinie springt. */
function shift(w: World, a: Actor, dx: number, dz: number) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.3));
  for (let i = 0; i < n; i++) { const p = resolveCircle(w.map, w.state.gates, a.x + dx / n, a.z + dz / n, a.radius); a.x = p.x; a.z = p.z; }
}

/** Auch von der clientseitigen Vorhersage benutzt. */
export function integrate(map: LevelMap, gates: Gate[], a: Pick<Actor, 'x' | 'z' | 'vx' | 'vz' | 'kx' | 'kz' | 'radius'>, dt: number) {
  const dx = (a.vx + a.kx) * dt, dz = (a.vz + a.kz) * dt, n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.35));
  for (let i = 0; i < n; i++) { const p = resolveCircle(map, gates, a.x + dx / n, a.z + dz / n, a.radius); a.x = p.x; a.z = p.z; }
  const f = Math.exp(-6 * dt); a.kx *= f; a.kz *= f; if (Math.abs(a.kx) + Math.abs(a.kz) < 0.05) a.kx = a.kz = 0;
}
export const face = (a: Actor, dir: number, rate: number, dt: number) => { a.facing = turnTowards(a.facing, dir, rate * dt); };
