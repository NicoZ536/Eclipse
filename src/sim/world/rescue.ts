/**
 * Rettung: Rückstoß, Versetzen oder schließende Tore können jemanden an Stellen bringen, von denen kein Weg wegführt.
 * Maßstab ist immer die tatsächliche Begehbarkeit der Karte, nicht der Abstand zu einer Raummitte.
 */
import type { Actor, LevelMap } from '../../contracts/sim';
import type { World } from '../World';
import { isFree } from '../movement';
import { flood, reached, stampGates, walkMask } from './gen/walk';
import { hypot } from '../../core/math';
import { navOf } from '../ai/nav';
import { footing, hasWayOut } from './footing';
import { bars } from './shared';

interface P { x: number; z: number }
/** vom Start aus erreichbare Halbmeterzellen (Tore offen gedacht); einmal je Karte berechnet */
export interface Terrain { /** Hindernisse ohne Tore */ mask: Uint8Array; reach: Uint8Array; /** dasselbe mit Luft um den Körper: Hier kommt sicher jeder durch */ wide: Uint8Array }
const maps = new WeakMap<LevelMap, Terrain>();
/** Von der Ankunft aus erreichbar, dazu Orte ohne Weg dorthin: hinter vereisten Türen und auf den Inseln */
const walkable = (map: LevelMap, mask: Uint8Array): Uint8Array => { const reach = flood(mask, map.w, map.spawn.x, map.spawn.z); for (const r of map.rooms) if (r.tags.includes('annex') || (map.sea && !reached(reach, map.w, r.x, r.z, r.r * 0.5))) flood(mask, map.w, r.x, r.z).forEach((v, i) => { if (v) reach[i] = v; }); return reach; };
/** Rechnet die Begehbarkeit (rund 80 ms); mit `adoptTerrain` läuft das vor dem ersten Schritt oder in einem Helfer statt mitten im ersten Bild. */
export const prepareTerrain = (map: LevelMap): Terrain => { const mask = walkMask(map, 0.45); return { mask, reach: walkable(map, mask), wide: walkable(map, walkMask(map, 0.6)) }; };
export const adoptTerrain = (map: LevelMap, t: Terrain) => { maps.set(map, t); };
function terrain(w: World): Terrain { let m = maps.get(w.map); if (!m) maps.set(w.map, (m = prepareTerrain(w.map))); return m; }
const reachable = (w: World) => terrain(w).reach;
/** Innenfläche eines Raums bei geschlossenen Toren */
function interior(w: World, roomId: number): Uint8Array {
  const cache = (w.mem.interiors ??= {}) as Record<number, Uint8Array>; if (cache[roomId]) return cache[roomId]!;
  const r = w.map.rooms.find((o) => o.id === roomId)!, all = reachable(w), from = nearest(w, all, r, r.r * 0.9) ?? r;
  return (cache[roomId] = flood(stampGates(terrain(w).mask.slice(), w.map, 0.45, w.state.gates.filter((g) => bars(g, roomId) || g.look === 'hidden')), w.map.w, from.x, from.z));
}
/** Zellen der letzten Suche und ihr Abstand. Flach und gemeinsam benutzt: Je Zelle ein Objekt waren es bei einem Raum Tausende, mitten im ersten Takt eines Kampfes */
let cells = new Int32Array(1 << 14), away = new Float64Array(1 << 14); /** So viele der nächsten Zellen werden einzeln herausgesucht, bevor sich das Sortieren lohnt */ const PICKS = 24;
/** Nächste Zelle einer Fläche; `ok` filtert, z. B. auf freien Platz, und darf selbst keine Zelle suchen. Bei gleichem Abstand gilt die zuerst gefundene. */
function nearest(w: World, area: Uint8Array, a: P, reach: number, ok: (x: number, z: number) => boolean = () => true): P | null {
  const W = w.map.w * 2; let n = 0;
  for (let j = Math.max(0, Math.floor((a.z - reach) * 2)); j <= Math.min(w.map.h * 2 - 1, (a.z + reach) * 2); j++) for (let i = Math.max(0, Math.floor((a.x - reach) * 2)); i <= Math.min(W - 1, (a.x + reach) * 2); i++) if (area[j * W + i]) {
    if (n === cells.length) { const c = new Int32Array(n * 2), d = new Float64Array(n * 2); c.set(cells); d.set(away); cells = c; away = d; } cells[n] = j * W + i; away[n++] = hypot((i + 0.5) / 2 - a.x, (j + 0.5) / 2 - a.z);
  }
  const at = (k: number): P => ({ x: ((cells[k]! % W) + 0.5) / 2, z: (Math.floor(cells[k]! / W) + 0.5) / 2 });
  // Fast immer passt schon eine der ersten
  for (let pick = 0; pick < PICKS; pick++) { let best = -1, d = Infinity; for (let k = 0; k < n; k++) if (away[k]! < d) { d = away[k]!; best = k; } if (best < 0) return null; away[best] = Infinity; const p = at(best); if (ok(p.x, p.z)) return p; }
  const rest: number[] = []; for (let k = 0; k < n; k++) if (away[k]! < Infinity) rest.push(k); rest.sort((p, q) => away[p]! - away[q]!); for (const k of rest) { const p = at(k); if (ok(p.x, p.z)) return p; } return null;
}

/** Platz für etwas, das jeder erreichen muss (Heimportal): `p` selbst oder die nächste Stelle auf breitem Grund. Freier Boden allein genügt nicht, er kann zugestellt sein. */
export function openGround(w: World, p: P, radius: number): P {
  const { wide } = terrain(w), W = w.map.w * 2; if (wide[Math.floor(p.z * 2) * W + Math.floor(p.x * 2)] && isFree(w, p.x, p.z, radius)) return p; return nearest(w, wide, p, 14, (x, z) => isFree(w, x, z, radius)) ?? p;
}
export const isTrapped = (w: World, a: P) => !reached(reachable(w), w.map.w, a.x, a.z, 0.5);
/** Steht der Akteur innerhalb der geschlossenen Tore dieses Raums? Nischen zwischen genauen Kollisionskörpern fehlen im Halbmeterraster, daher 0,75 m Spielraum; ein Tor sperrt 1,5 m tief. */
export const isInside = (w: World, roomId: number, a: P) => reached(interior(w, roomId), w.map.w, a.x, a.z, 0.75);
/** Freie Stelle im Raum möglichst nah an `near`, mindestens `gap` Meter von den Helden entfernt */
export function spotInside(w: World, roomId: number, near: P, radius: number, gap = 0): P {
  const far = (x: number, z: number) => !gap || w.heroes.every((h) => !w.isAlive(h) || hypot(h.x - x, h.z - z) >= gap), area = interior(w, roomId), free = (x: number, z: number) => isFree(w, x, z, radius);
  return nearest(w, area, near, 30, (x, z) => free(x, z) && far(x, z)) ?? nearest(w, area, near, 30, free) ?? near;
}
export function moveTo(w: World, a: Actor, p: P, fx: string) { a.x = a.px = p.x; a.z = a.pz = p.z; a.vx = a.vz = a.kx = a.kz = 0; w.emit({ type: 'fx', fx, x: p.x, z: p.z, r: 1.2, element: 'arcane' }); }

/** ab diesem Halbmesser passt jemand nicht mehr überall hindurch, wo Helden gehen */ const BULKY = 0.85, /** so lange ohne Weg, s */ PENNED = 4;
/**
 * Ein Riese hinter Stämmen und Ständern: genug Platz zum Stehen, aber kein Weg hinaus, obwohl das Ziel im selben Raum ist. Dann kommt er an die nächste Stelle, von der er es erreicht.
 * Ist das Ziel in einem anderen Raum, bleibt er: Unter niedrigen Bögen soll er nicht hindurch.
 */
function letOut(w: World, a: Actor): boolean {
  const m = a.mem, t = m.target ? w.actor(m.target) : undefined, r = w.map.rooms.find((o) => o.id === m.roomId), n = navOf(w), way = (p: P) => n.pathLength(p.x, p.z, t!.x, t!.z, a.radius, t!.id) < Infinity;
  const shut = !!t && !!r && !a.action && hypot(t.x - r.x, t.z - r.z) < r.r && !way(a); m.penT = shut ? (m.penT ?? 0) + EVERY : a.action ? m.penT : 0; if (!((m.penT ?? 0) >= PENNED)) return false; m.penT = 0;
  const p = nearest(w, interior(w, r!.id), a, 12, (x, z) => isFree(w, x, z, a.radius) && way({ x, z })); if (!p) return false; moveTo(w, a, p, 'blink'); m.trapT = m.jamT = 0; return true;
}
const EVERY = 0.5, PATIENCE = 1.5, JAM = 3, STILL = 1.5;
export function updateRescue(w: World, dt: number) {
  if ((w.mem.rescueT = (w.mem.rescueT ?? 0) - dt) > 0) return; w.mem.rescueT = EVERY;
  for (const a of w.state.actors) {
    if (a.dead || a.boss || a.kind === 'summon' || w.has(a, 'aboard') || a.action?.id === 'dodge' || (a.kind === 'enemy' && !a.mem.alert)) continue; // Schlafende bleiben, wo sie sind
    const m = a.mem, moved = hypot(a.x - (m.jamX ?? a.x), a.z - (m.jamZ ?? a.z)), pushing = a.kind === 'player' && !a.downed && !a.action && hypot(a.intent.mx, a.intent.mz) > 0.5; m.jamX = a.x; m.jamZ = a.z;
    // Wer lange drückt und nicht vom Fleck kommt, rückt höchstens einen Schritt; das hilft auch in winzigen Lücken.
    m.jamT = pushing && moved < 0.06 ? (m.jamT ?? 0) + EVERY : 0; m.trapT = isTrapped(w, a) ? (m.trapT ?? 0) + EVERY : 0;
    // Große Gegner passen nicht durch jede Lücke, die das Raster kennt: Wer im Kampf still steht, muss mit dem eigenen Körper hinauskommen.
    if (a.kind === 'enemy') { m.stillT = moved < 0.1 && !a.action ? (m.stillT ?? 0) + EVERY : 0; if (m.stillT >= STILL) { m.stillT = 0; if (!hasWayOut(w, a.x, a.z, a.radius)) { const p = footing(w, a.x, a.z, a.radius, { roomId: m.roomId }); if (hypot(p.x - a.x, p.z - a.z) > 0.2) { moveTo(w, a, p, 'blink'); m.trapT = m.jamT = 0; continue; } } } }
    if (a.kind === 'enemy' && a.radius > BULKY && letOut(w, a)) continue;
    // Zum zweiten Mal an derselben Stelle: Die nächste freie Zelle liegt in derselben Nische, etwa hinter Requisiten, zwischen denen es fast hindurchgeht. Dann rascher und hinaus auf breiten Grund.
    const again = hypot(a.x - (m.freedX ?? Infinity), a.z - (m.freedZ ?? Infinity)) < 2; if (m.trapT < PATIENCE && m.jamT < (again ? PATIENCE : JAM)) continue; m.trapT = m.jamT = 0; m.freedX = a.x; m.freedZ = a.z;
    const p = (again ? nearest(w, terrain(w).wide, a, 14, (x, z) => isFree(w, x, z, a.radius)) : null) ?? nearest(w, reachable(w), a, 9, (x, z) => isFree(w, x, z, a.radius)); if (p) moveTo(w, a, p, 'blink');
  }
}
