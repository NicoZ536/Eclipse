/**
 * Das Boot: Alle sitzen darin, jeder Mensch rudert mit der gewohnten Bewegung. Ort und Richtung stehen im Objekt `boat` und werden übertragen;
 * an Bord trägt jeder den Zustand `aboard` (value = Sitz). Gefahren kosten Planken, niemals den Lauf.
 */
import type { Actor, Interactable, LevelMap } from '../../../contracts/sim';
import { SOLID } from '../../../contracts/ids';
import { angleDiff, clamp, dist, hypot, turnTowards } from '../../../core/math';
import { bodiesOf } from '../../colliders';
import type { World } from '../../World';

/** Halbe Breite des Rumpfs */ export const HULL = 1.5;
/** Tempo in m/s, Beschleunigung, Auslaufen je Sekunde, Drehung in rad/s */ const TOP = 7.4, PUSH = 6.5, DRAG = 0.55, TURN = 1.9;
/** Zuschlag, wenn alle in dieselbe Richtung ziehen, je weiterem Ruderer */ const TOGETHER = 0.085;
/** Aufprall: ab diesem Tempo kostet er Planken, so viele je m/s, Pause danach */ const HARD = 2.6, COST = 3, NUMB = 0.9;
/** Sitze: rechts, vorn; zu zweit sitzt man schräg voreinander */ const SEATS: [number, number][] = [[-0.55, 0.75], [0.55, -0.7], [0.55, 0.75], [-0.55, -0.7], [0, -1.7], [0, 1.7]];

export const aboard = (a: Actor): boolean => { const l = a.statuses; for (let i = 0; i < l.length; i++) if (l[i]!.id === 'aboard') return true; return false; };
export const boatOf = (w: World): Interactable | undefined => w.state.interactables.find((i) => i.kind === 'boat');

/** Wo der Rumpf schwimmt: 1 = Wasser, 2 = Sandbank (nur bei Flut). Felsen zählen als eigene Körper. */
interface Water { w: number; h: number; cell: Uint8Array; rocks: { x: number; z: number; r: number }[] }
const waters = new WeakMap<LevelMap, Water>();
export function waterOf(map: LevelMap): Water {
  let v = waters.get(map); if (v) return v; const cell = new Uint8Array(map.w * map.h); for (let i = 0; i < cell.length; i++) cell[i] = map.sea?.bar[i] ? (map.sea.quest ? 0 /* Watt trägt kein Boot */ : 2) : map.solid[i] && map.fill[i] === SOLID.water ? 1 : 0;
  const rocks = map.props.filter((p) => p.collide > 0 && cell[Math.floor(p.z) * map.w + Math.floor(p.x)] === 1).flatMap((p) => bodiesOf(p).map((b) => ({ x: b.x + b.dx / 2, z: b.z + b.dz / 2, r: b.r + hypot(b.dx, b.dz) / 2 }))); waters.set(map, (v = { w: map.w, h: map.h, cell, rocks })); return v;
}
/** Schiebt den Rumpf von Ufer, Bänken und Felsen weg. */
export function float(map: LevelMap, flood: boolean, x: number, z: number, r = HULL): { x: number; z: number; hit: boolean } {
  const v = waterOf(map), X = clamp(x, r + 1, v.w - r - 1), Z = clamp(z, r + 1, v.h - r - 1); let hit = X !== x || Z !== z; x = X; z = Z; const dry = (cx: number, cz: number) => { if (cx < 1 || cz < 1 || cx >= v.w - 1 || cz >= v.h - 1) return true; const c = v.cell[cz * v.w + cx]; return c === 0 || (c === 2 && !flood); };
  for (let it = 0; it < 4; it++) {
    const ox = x, oz = z, x1 = Math.floor(x + r), z1 = Math.floor(z + r), x0 = Math.floor(x - r);
    for (let cz = Math.floor(z - r); cz <= z1; cz++) for (let cx = x0; cx <= x1; cx++) { if (!dry(cx, cz)) continue; const nx = clamp(x, cx, cx + 1), nz = clamp(z, cz, cz + 1), dx = x - nx, dz = z - nz, d = hypot(dx, dz); if (d >= r || d < 1e-5) continue; hit = true; x = nx + (dx / d) * r; z = nz + (dz / d) * r; }
    for (const b of v.rocks) { const dx = x - b.x, dz = z - b.z, rr = r + b.r; if (Math.abs(dx) > rr || Math.abs(dz) > rr) continue; const d = hypot(dx, dz) || 1e-4; if (d < rr) { hit = true; x = b.x + (dx / d) * rr; z = b.z + (dz / d) * rr; } }
    if (x === ox && z === oz) break;
  }
  return { x, z, hit };
}

interface Sail { vx: number; vz: number; numb: number }
const sail = (w: World): Sail => (w.mem.sail ??= { vx: 0, vz: 0, numb: 0 });
export const speedOf = (w: World): number => { const s = sail(w); return hypot(s.vx, s.vz); };

/** Setzt alle Helden auf ihre Plätze. Wer am Boden liegt, wird mitgenommen und liegt im Boot. */
export function board(w: World, b: Interactable) {
  const s = sail(w); s.vx = s.vz = 0; b.state = 1; b.prompt = ''; b.data = { ...b.data, at: -1, crew: w.heroes.filter((h) => !h.dead).length }; let n = 0;
  for (const h of w.heroes) { if (h.dead) continue; h.action = null; h.guarding = false; w.status(h, 'aboard', 1e5, { value: n++ }); }
  for (const a of w.state.actors) if (a.kind === 'summon' && a.team === 'heroes') a.mem.life = 0;
  seat(w, b); w.emit({ type: 'fx', fx: 'boat_push', x: b.x, z: b.z, r: 3, element: 'physical' });
}
/** Bringt alle an Land, gefächert um den Anleger */
export function ashore(w: World, b: Interactable, at: { x: number; z: number }) {
  b.state = 0; b.data = { ...b.data, crew: 0 }; const s = sail(w); s.vx = s.vz = 0; let k = 0;
  for (const h of w.heroes) { if (!h.statuses.some((q) => q.id === 'aboard')) continue; w.clearStatus(h, 'aboard'); const a = k++ * 1.6, p = w.freeSpot(at.x + (k > 1 ? Math.sin(a) * 1.2 : 0), at.z + (k > 1 ? Math.cos(a) * 1.2 : 0), h.radius); h.x = h.px = p.x; h.z = h.pz = p.z; h.vx = h.vz = h.kx = h.kz = 0; h.y = 0; }
}
type Berth = Pick<Interactable, 'x' | 'z' | 'rot'>;
/** Platz auf der Bank `q`, vom Boot aus */
const bench = (b: Berth, q: number) => { const c = Math.cos(b.rot), n = Math.sin(b.rot), [r, f] = SEATS[q % SEATS.length]!; return { x: b.x + c * r + n * f, z: b.z - n * r + c * f }; };
const berth = (a: Actor): number | undefined => { const q = a.statuses.find((o) => o.id === 'aboard'); return q && (q.value ?? 0); };
function put(h: Actor, b: Berth, q: number) { const p = bench(b, q); h.x = p.x; h.z = p.z; h.facing = b.rot; h.vx = h.vz = h.kx = h.kz = 0; h.y = 0.35; }
function seat(w: World, b: Interactable) { for (const h of w.heroes) { const q = berth(h); if (q !== undefined) put(h, b, q); } }
/**
 * Auf dem Gerät eines Mitspielers: Orte der Figuren kommen oft und werden geglättet, das Boot selbst nur in größeren Schritten. Darum folgt es hier der
 * Figur `me`, deren geglätteter Ort `at` bekannt ist, und alle anderen sitzen darin. `smooth` sagt der Darstellung, dass nichts mehr zu glätten ist.
 */
export function rideAlong(actors: readonly Actor[], b: Interactable, me: Actor, at: { x: number; z: number; f: number }): boolean {
  const mine = b.state === 1 ? berth(me) : undefined; if (mine === undefined) return false; const o = bench({ x: 0, z: 0, rot: at.f }, mine); b.x = at.x - o.x; b.z = at.z - o.z; b.rot = at.f; b.data = { ...b.data, smooth: true };
  for (const h of actors) { const q = berth(h); if (q === undefined || h.dead) continue; put(h, b, q); h.px = h.x; h.pz = h.z; h.pf = h.facing; } return true;
}

/** Ein Stoß gegen das Boot (Fels, Strudel, auftauchender Rücken). Liefert true, wenn es kentert. */
export function knock(w: World, b: Interactable, planks: number, from?: { x: number; z: number }, /** Tempo, mit dem es fortgestoßen wird */ k = 3.4): boolean {
  const s = sail(w); if (s.numb > 0) return false; s.numb = NUMB; b.data = { ...b.data, hull: Math.max(0, Math.round((b.data.hull as number) - planks * (w.mem.seaTough ?? 1))) };
  if (from) { const d = Math.max(0.1, dist(b.x, b.z, from.x, from.z)); s.vx += ((b.x - from.x) / d) * k; s.vz += ((b.z - from.z) / d) * k; }
  w.emit({ type: 'fx', fx: 'boat_hit', x: b.x, z: b.z, r: 2, element: 'physical' }); w.emit({ type: 'shake', x: b.x, z: b.z, power: clamp(planks / 24, 0.25, 0.8) }); return b.data.hull <= 0;
}

/** Ein Schritt auf dem Wasser. `drift` ist die Strömung hier (Strudel, Gezeiten). */
export function row(w: World, b: Interactable, dt: number, flood: boolean, drift: { x: number; z: number }): 'sunk' | null {
  const s = sail(w); s.numb = Math.max(0, s.numb - dt); let mx = 0, mz = 0, n = 0;
  for (const p of w.players) { if (!w.isAlive(p) || p.mem.absent) continue; const r = p.mem.row as { x: number; z: number } | undefined; if (r && hypot(r.x, r.z) > 0.15) { mx += r.x; mz += r.z; n++; } }
  const pull = hypot(mx, mz), one = n ? pull / n : 0, top = TOP * (w.mem.seaSwift ?? 1) * (1 + TOGETHER * Math.max(0, n * one - 1));
  if (pull > 0.1) { const a = Math.atan2(mx, mz), off = Math.abs(angleDiff(b.rot, a)); b.rot = turnTowards(b.rot, a, TURN * dt); const k = PUSH * one * (1 - 0.55 * clamp(off / Math.PI, 0, 1)) * dt; s.vx += Math.sin(b.rot) * k; s.vz += Math.cos(b.rot) * k; }
  const v = hypot(s.vx, s.vz), f = Math.exp(-DRAG * dt * (pull > 0.1 ? 1 : 1.6)); s.vx *= f; s.vz *= f; if (v > top) { const q = top / v; s.vx *= q; s.vz *= q; }
  const ox = b.x, oz = b.z, wx = b.x + (s.vx + drift.x) * dt, wz = b.z + (s.vz + drift.z) * dt, p = float(w.map, flood, wx, wz); b.x = Math.round(p.x * 1000) / 1000; b.z = Math.round(p.z * 1000) / 1000; let sunk = false;
  if (p.hit) { const px = p.x - wx, pz = p.z - wz, d = hypot(px, pz) || 1, into = -(s.vx * px + s.vz * pz) / d; if (into > 0) { if (into > HARD) sunk = knock(w, b, into * COST); s.vx += (px / d) * into * 1.25; s.vz += (pz / d) * into * 1.25; } }
  b.rot = Math.atan2(Math.sin(b.rot), Math.cos(b.rot)); b.data.v = Math.round(hypot(b.x - ox, b.z - oz) / dt * 10) / 10; seat(w, b); return sunk ? 'sunk' : null;
}
