/**
 * Letzter Schritt des Kartenbaus: Was fest aussieht, hält auch auf. Szenen stellen Holzstapel, Säcke, Boote, Staffeleien, Treppen und Tafeln ohne Körper auf, damit sie keinem Weg im Platz sind;
 * hier bekommen sie einen, wo niemandem dadurch etwas versperrt wird. Die Karte selbst ändert sich nicht: kein Würfeln, kein Rücken. Mit `soft` Gekennzeichnetes bleibt Bild.
 */
import { exact } from '../../../core/exact';
import { SOLID, type PropKind } from '../../../contracts/ids';
import type { LevelMap, PropPlacement } from '../../../contracts/sim';
import { hypot } from '../../../core/math';
import { COLLIDERS } from '../../../data/colliders';
import { bodiesOf, bodyDist } from '../../colliders';
import { COLLIDE } from './canvas';
import { shapeOf } from './outline';
import { flood, reached, walkMask } from './walk';

/** Platzbedarf der Arten, die Szenen von Hand aufstellen und darum in COLLIDE fehlen; auch Maß für Deckung */
const OWN: Partial<Record<PropKind, number>> = { woodpile: 0.8, sacks: 0.7, blocks: 0.7, boat: 0.8, easel: 0.35, feast: 0.8, stairs: 1 };
/** Reicht das Modell bis über die Knie? Flaches überschreitet man */
const high = (p: PropPlacement) => { const s = shapeOf(p.kind, p.variant); return !!s && p.scale >= 0.6 && s.bits.some((b) => b > 1); };
const HERO = 0.55, /** so viel Luft bleibt vor allem, was man benutzt */ HAND = 0.35, /** an Tüchern und Läden, wo man im Kampf steht */ COVER = 1.25, /** und am Startplatz */ START = 1.6, /** Winkel bis zu dieser Zahl halber Meterfelder */ NOOK = 32;

/** Wer diese bedient, steht davor und tritt zur Seite */ export const WORK = /^(sun_|stand_mirror|crank$)/;

export function firm(m: LevelMap): LevelMap {
  /** Kampfplätze der Bosse sind auf ihre Kämpfe abgestimmt */ const arenas = m.rooms.filter((r) => r.type === 'boss');
  const solid = (p: PropPlacement) => !!m.solid[Math.floor(p.z) * m.w + Math.floor(p.x)], size = (p: PropPlacement) => (p.collide > 0 || p.soft || p.hidden || p.kind === 'rubble' /* Schutt übersteigt man */ || solid(p) || !high(p) || arenas.some((r) => hypot(p.x - r.x, p.z - r.z) < r.r) ? 0 : (OWN[p.kind] ?? (COLLIDERS[p.kind] || p.kind in COLLIDE ? COLLIDE[p.kind] ?? 0 : 0)) * p.scale);
  const things = m.interactables, tracks = things.flatMap((i) => (i.data.track ? [i.data.track as { ax: number; az: number; bx: number; bz: number }] : []));
  /** Was jemand anfasst; Spuren am Boden, Zerbrechliches und Treibgut dürfen neben Säcken liegen */ const used = things.filter((i) => !(i.kind === 'beat' && i.data.pts) && i.kind !== 'breakable' && i.kind !== 'flotsam' && i.kind !== 'boat');
  /** Vor Tuch und Laden: wo man steht, um sie zu öffnen */ const covers = things.flatMap((i) => (i.kind === 'sun_cloth' ? [i] : i.kind === 'sun_shutter' ? [{ x: i.x + exact.sin(i.rot) * COVER, z: i.z + exact.cos(i.rot) * COVER }] : []));
  const onTrack = (x: number, z: number) => tracks.some((t) => { const dx = t.bx - t.ax, dz = t.bz - t.az, u = Math.min(1, Math.max(0, ((x - t.ax) * dx + (z - t.az) * dz) / (dx * dx + dz * dz || 1))); return hypot(x - t.ax - dx * u, z - t.az - dz * u) < 2.4; });
  /** Punkte der Fußspuren: Der gezeigte Weg bleibt frei */ const steps = things.flatMap((i) => (i.kind === 'beat' && Array.isArray(i.data.pts) ? trail(i.data.pts as number[]) : []));
  /** Am Ufer der See streift sonst das Boot daran entlang */ const quay = (p: PropPlacement) => { if (m.regionId !== 'mistsea') return false; for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) { const i = (Math.floor(p.z) + dz) * m.w + Math.floor(p.x) + dx; if (m.solid[i] && m.fill[i] === SOLID.water) return true; } return false; };
  const fits = (p: PropPlacement) => { const own = bodiesOf(p); return own.length > 0 && !quay(p) && !onTrack(p.x, p.z) && own.every((b) => bodyDist(b, m.spawn.x, m.spawn.z) > START && used.every((i) => bodyDist(b, i.x, i.z) > (WORK.test(i.kind) ? 2.6 : HAND)) && covers.every((i) => bodyDist(b, i.x, i.z) > COVER) && steps.every((q) => bodyDist(b, q.x, q.z) > HERO)); };
  const clear = offRoad(m);
  const next = new Map<number, PropPlacement>(); m.props.forEach((p, n) => { const collide = size(p); if (collide <= 0) return; const q = { ...p, collide }; if (fits(q) && clear(q)) next.set(n, q); }); if (!next.size) return m;
  const build = () => ({ ...m, props: m.props.map((p, n) => next.get(n) ?? p) });
  // Was man vorher erreichte, bleibt erreichbar: Schneidet ein Stück mehr als einen Winkel ab oder versperrt es ein Ding, verliert es seinen Körper wieder
  const walked = (o: LevelMap) => { const mask = walkMask(o, HERO), seen = flood(mask, m.w, m.spawn.x, m.spawn.z); for (const at of [...(m.sea?.landings ?? []), ...doors(m)]) flood(mask, m.w, at.x, at.z).forEach((v, i) => { if (v) seen[i] = 1; }); return { mask, seen }; };
  const before = walked(m).seen, W = m.w * 2, near = (seen: Uint8Array, i: { x: number; z: number; radius: number }) => reached(seen, m.w, i.x, i.z, i.radius + 0.7), goals = things.filter((i) => !(i.kind === 'beat' && i.data.pts) && near(before, i));
  for (let round = 0; next.size; round++) {
    const { mask, seen } = walked(build()), cut = pockets(before, seen, mask, W);
    for (const i of goals) if (!near(seen, i)) cut.push(Math.floor(i.z * 2) * W + Math.floor(i.x * 2)); if (!cut.length) break;
    const reach = 1.2 + round * 0.8; let gone = 0; for (const [n, p] of next) { const own = bodiesOf(p); if (cut.some((i) => { const x = ((i % W) + 0.5) / 2, z = (Math.floor(i / W) + 0.5) / 2; return Math.abs(x - p.x) < 8 && Math.abs(z - p.z) < 8 && own.some((b) => bodyDist(b, x, z) < reach); })) { next.delete(n); gone++; } }
    if (!gone && round > 5) return m;
  }
  return next.size ? build() : m;
}
/** Lässt dieses Stück die kürzesten Wege zwischen den Räumen frei? */
export function offRoad(m: LevelMap): (p: PropPlacement) => boolean {
  const road = roads(m); return (p) => bodiesOf(p).every((b) => {
    const d = b.r + HERO + 0.1, x0 = Math.min(b.x, b.x + b.dx) - d, x1 = Math.max(b.x, b.x + b.dx) + d, z0 = Math.min(b.z, b.z + b.dz) - d, z1 = Math.max(b.z, b.z + b.dz) + d;
    for (let j = Math.floor(z0 * 2); j <= z1 * 2; j++) for (let i = Math.floor(x0 * 2); i <= x1 * 2; i++) if (road[j * m.w * 2 + i] && bodyDist(b, (i + 0.5) / 2, (j + 0.5) / 2) < HERO + 0.1) return false; return true;
  });
}
/** Vor der Tür im Inneren: Der Ort dahinter ist nur durch sie zu betreten */
const doors = (m: LevelMap) => m.interactables.filter((i) => i.kind === 'ice_door' && i.data.exit).map((i) => ({ x: i.x + exact.sin(i.rot) * 2, z: i.z + exact.cos(i.rot) * 2 }));
/** Felder, die abgeschnitten wurden; der tote Winkel zwischen Staffelei und Wand zählt nicht, wer dort landet, wird befreit (world/rescue) */
function pockets(before: Uint8Array, seen: Uint8Array, mask: Uint8Array, W: number): number[] {
  const out: number[] = [], done = new Uint8Array(before.length), lost = (i: number) => !done[i] && !!before[i] && !seen[i] && !mask[i];
  for (let s = 0; s < before.length; s++) { if (!lost(s)) continue; const part = [s]; done[s] = 1; for (let k = 0; k < part.length; k++) for (const d of [1, -1, W, -W]) { const j = part[k]! + d; if (lost(j)) { done[j] = 1; part.push(j); } } if (part.length > NOOK) out.push(...part); }
  return out;
}
/** Fußspur [x, z, x, z …] in Schritten von einem halben Meter */
function trail(pts: number[]): { x: number; z: number }[] {
  const out: { x: number; z: number }[] = []; for (let k = 0; k + 3 < pts.length; k += 2) { const x = pts[k]!, z = pts[k + 1]!, dx = pts[k + 2]! - x, dz = pts[k + 3]! - z, n = Math.max(1, Math.ceil(hypot(dx, dz) * 2)); for (let i = 0; i <= n; i++) out.push({ x: x + (dx * i) / n, z: z + (dz * i) / n }); }
  return out;
}
/** Kürzeste Fußwege von Raummitte zu Raummitte, in Feldern von einem halben Meter: Was darauf stünde, machte aus dem Weg einen Umweg */
function roads(m: LevelMap): Uint8Array {
  const W = m.w * 2, mask = walkMask(m, HERO), on = new Uint8Array(mask.length), prev = new Int32Array(mask.length), queue = new Int32Array(mask.length), mids = new Map<number, number>();
  const mid = (r: LevelMap['rooms'][number]) => { const known = mids.get(r.id); if (known !== undefined) return known; let best = -1, far = 1e9; const x = Math.floor(r.x * 2), z = Math.floor(r.z * 2); for (let j = -14; j <= 14; j++) for (let i = -14; i <= 14; i++) { const k = (z + j) * W + x + i, d = i * i + j * j; if (k >= 0 && k < mask.length && !mask[k] && d < far) { far = d; best = k; } } mids.set(r.id, best); return best; };
  for (const a of m.rooms) {
    const to = new Set(a.links.filter((id) => id > a.id).map((id) => m.rooms.find((r) => r.id === id)).filter((r) => !!r).map((r) => mid(r!)).filter((k) => k >= 0)), from = mid(a); if (!to.size || from < 0) continue;
    let tail = 0; const step = (i: number, n: number) => { if (n >= 0 && n < mask.length && !mask[n] && prev[n]! < 0) { prev[n] = i; queue[tail++] = n; } };
    prev.fill(-1); prev[from] = from; queue[tail++] = from;
    for (let k = 0; k < tail && to.size; k++) { const i = queue[k]!; if (to.delete(i)) for (let c = i; c !== from; c = prev[c]!) on[c] = 1; step(i, i + 1); step(i, i - 1); step(i, i + W); step(i, i - W); }
  }
  return on;
}
