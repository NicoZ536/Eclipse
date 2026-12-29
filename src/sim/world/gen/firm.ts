/**
 * Letzter Schritt des Kartenbaus: Was fest aussieht, hält auch auf. Szenen stellen Holzstapel, Säcke, Boote, Staffeleien, Treppen und Tafeln ohne Körper auf, damit sie keinem Weg im Platz sind;
 * hier bekommen sie einen, wo niemandem dadurch etwas versperrt wird. Die Karte selbst ändert sich nicht: kein Würfeln, kein Rücken. Mit `soft` Gekennzeichnetes bleibt Bild.
 */
import { exact } from '../../../core/exact';
import type { PropKind } from '../../../contracts/ids';
import type { LevelMap, PropPlacement } from '../../../contracts/sim';
import { hypot } from '../../../core/math';
import { COLLIDERS } from '../../../data/colliders';
import { bodiesOf, bodyDist } from '../../colliders';
import { COLLIDE } from './canvas';
import { flood, reached, walkMask } from './walk';

/** Platzbedarf der Arten, die Szenen von Hand aufstellen und darum in COLLIDE fehlen; auch Maß für Deckung */
const OWN: Partial<Record<PropKind, number>> = { woodpile: 0.8, sacks: 0.7, blocks: 0.7, boat: 0.8, easel: 0.35, feast: 0.8, stairs: 1 };
/** Liegt so flach, dass man erst ab dieser Größe daran anstößt */
const FLAT: Partial<Record<PropKind, number>> = { rock: 0.7, rubble: 1.1, log: 0.9, stump: 0.6, coral: 0.8, coffin: 0.8, shells: 9, snow_drift: 9, sand_drift: 9, gravestone: 0.6, driftwood: 0.9, dug_earth: 0.8 };
const HERO = 0.55, /** so viel Luft bleibt vor allem, was man benutzt */ HAND = 0.75, /** und am Startplatz */ START = 3, /** Winkel bis zu dieser Zahl halber Meterfelder */ NOOK = 32;

export function firm(m: LevelMap): LevelMap {
  const solid = (p: PropPlacement) => !!m.solid[Math.floor(p.z) * m.w + Math.floor(p.x)], size = (p: PropPlacement) => (p.collide > 0 || p.soft || p.hidden || p.scale < (FLAT[p.kind] ?? 0) || solid(p) ? 0 : (OWN[p.kind] ?? (COLLIDERS[p.kind] || p.kind in COLLIDE ? COLLIDE[p.kind] ?? 0 : 0)) * p.scale);
  const things = m.interactables, tracks = things.flatMap((i) => (i.data.track ? [i.data.track as { ax: number; az: number; bx: number; bz: number }] : []));
  /** Was jemand anfasst; Spuren am Boden, Zerbrechliches und Treibgut dürfen neben Säcken liegen */ const used = things.filter((i) => !(i.kind === 'beat' && i.data.pts) && i.kind !== 'breakable' && i.kind !== 'flotsam' && i.kind !== 'boat');
  const onTrack = (x: number, z: number) => tracks.some((t) => { const dx = t.bx - t.ax, dz = t.bz - t.az, u = Math.min(1, Math.max(0, ((x - t.ax) * dx + (z - t.az) * dz) / (dx * dx + dz * dz || 1))); return hypot(x - t.ax - dx * u, z - t.az - dz * u) < 2.4; });
  const fits = (p: PropPlacement) => { const own = bodiesOf(p); return own.length > 0 && !onTrack(p.x, p.z) && own.every((b) => bodyDist(b, m.spawn.x, m.spawn.z) > START && used.every((i) => bodyDist(b, i.x, i.z) > HAND)); };
  const next = new Map<number, PropPlacement>(); m.props.forEach((p, n) => { const collide = size(p); if (collide <= 0) return; const q = { ...p, collide }; if (fits(q)) next.set(n, q); }); if (!next.size) return m;
  const build = () => ({ ...m, props: m.props.map((p, n) => next.get(n) ?? p) });
  // Was man vorher erreichte, bleibt erreichbar: Schneidet ein Stück mehr als einen Winkel ab oder versperrt es ein Ding, verliert es seinen Körper wieder
  const walked = (o: LevelMap) => { const mask = walkMask(o, HERO), seen = flood(mask, m.w, m.spawn.x, m.spawn.z); for (const at of [...(m.sea?.landings ?? []), ...doors(m)]) flood(mask, m.w, at.x, at.z).forEach((v, i) => { if (v) seen[i] = 1; }); return { mask, seen }; };
  const before = walked(m).seen, W = m.w * 2, near = (seen: Uint8Array, i: { x: number; z: number; radius: number }) => reached(seen, m.w, i.x, i.z, i.radius + 0.7), goals = used.filter((i) => near(before, i));
  for (let round = 0; next.size; round++) {
    const { mask, seen } = walked(build()), cut = pockets(before, seen, mask, W);
    for (const i of goals) if (!near(seen, i)) cut.push(Math.floor(i.z * 2) * W + Math.floor(i.x * 2)); if (!cut.length) break;
    const reach = 1.2 + round * 0.8; let gone = 0; for (const [n, p] of next) { const own = bodiesOf(p); if (cut.some((i) => { const x = ((i % W) + 0.5) / 2, z = (Math.floor(i / W) + 0.5) / 2; return Math.abs(x - p.x) < 8 && Math.abs(z - p.z) < 8 && own.some((b) => bodyDist(b, x, z) < reach); })) { next.delete(n); gone++; } }
    if (!gone && round > 5) return m;
  }
  return next.size ? build() : m;
}
/** Vor der Tür im Inneren: Der Ort dahinter ist nur durch sie zu betreten */
const doors = (m: LevelMap) => m.interactables.filter((i) => i.kind === 'ice_door' && i.data.exit).map((i) => ({ x: i.x + exact.sin(i.rot) * 2, z: i.z + exact.cos(i.rot) * 2 }));
/** Felder, die abgeschnitten wurden; der tote Winkel zwischen Staffelei und Wand zählt nicht, wer dort landet, wird befreit (world/rescue) */
function pockets(before: Uint8Array, seen: Uint8Array, mask: Uint8Array, W: number): number[] {
  const out: number[] = [], done = new Uint8Array(before.length), lost = (i: number) => !done[i] && !!before[i] && !seen[i] && !mask[i];
  for (let s = 0; s < before.length; s++) { if (!lost(s)) continue; const part = [s]; done[s] = 1; for (let k = 0; k < part.length; k++) for (const d of [1, -1, W, -W]) { const j = part[k]! + d; if (lost(j)) { done[j] = 1; part.push(j); } } if (part.length > NOOK) out.push(...part); }
  return out;
}
