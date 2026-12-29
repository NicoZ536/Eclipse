/** Anleger, Bootsplatz und Fahrwasser: gemeinsam für die große Seekarte (./index) und die Bootsstrecken der Aufträge (./launch). */
import { exact } from '../../../../core/exact';
import type { LevelMap, MapRoom, SeaMap } from '../../../../contracts/sim';
import { TAU, dist, hypot } from '../../../../core/math';
import { GROUND, SOLID, type Pt } from '../canvas';

/** Abstand des Boots vom Anleger und Platz, den es dort braucht */ export const BERTH = 3.6, ROOM = 4.4;

/** Hat der Rumpf hier rundum Wasser? */
export const afloat = (map: LevelMap, x: number, z: number) => { for (let cz = Math.floor(z - 1.7); cz <= z + 1.7; cz++) for (let cx = Math.floor(x - 1.7); cx <= x + 1.7; cx++) if (map.fill[cz * map.w + cx] !== SOLID.water && hypot(Math.max(cx, Math.min(x, cx + 1)) - x, Math.max(cz, Math.min(z, cz + 1)) - z) < 1.6) return false; return true; };
/** Die Requisite IST das Ereignis und bleibt stehen. */
export const shown = (map: LevelMap, o: { x: number; z: number }) => map.interactables.some((i) => i.kind === 'event' && hypot(i.x - o.x, i.z - o.z) < 0.3);

/** Bohlen vom ersten Raum bis ans Wasser: Am Anleger kann immer die ganze Gruppe stehen. */
export function jetty(map: LevelMap, l: { x: number; z: number; bx: number; bz: number }, r: MapRoom) {
  const ux = (l.bx - l.x) / BERTH, uz = (l.bz - l.z) / BERTH;
  const d = dist(l.x, l.z, r.x, r.z), n = Math.ceil(d); for (let k = 0; k <= n; k++) { const cx = l.x + ((r.x - l.x) * k) / n, cz = l.z + ((r.z - l.z) * k) / n; if (k > 2 && d - k < r.r * 0.6) break;
    for (let z = Math.floor(cz - 2); z <= cz + 2; z++) for (let x = Math.floor(cx - 2); x <= cx + 2; x++) { const i = z * map.w + x; if (map.solid[i] && hypot(x + 0.5 - cx, z + 0.5 - cz) < 1.8 && (x + 0.5 - l.x) * ux + (z + 0.5 - l.z) * uz < 0.8) { map.solid[i] = 0; map.fill[i] = SOLID.none; map.ground[i] = GROUND.wood; } } }
  map.props = map.props.filter((o) => o.collide <= 0 || shown(map, o) || hypot(o.x - l.x, o.z - l.z) > o.collide + 1.5);
}

/** Prüft auf grobem Raster, ob ein Boot mit Abstand zu allem jeden Anleger erreicht. */
export function fairway(map: LevelMap, L: SeaMap['landings']) {
  const S = 2, W = Math.floor(map.w / S), H = Math.floor(map.h / S), base = new Uint8Array(W * H), ROOM = 3.7; const wet = (x: number, z: number) => x > 1 && z > 1 && x < map.w - 1 && z < map.h - 1 && map.solid[Math.floor(z) * map.w + Math.floor(x)] === 1 && map.fill[Math.floor(z) * map.w + Math.floor(x)] === SOLID.water;
  for (let z = 1; z < H - 1; z++) for (let x = 1; x < W - 1; x++) { let ok = 1; for (let k = 0; k < 12 && ok; k++) for (const d of [ROOM * 0.5, ROOM]) if (!wet(x * S + exact.sin((k / 12) * TAU) * d, z * S + exact.cos((k / 12) * TAU) * d)) ok = 0; base[z * W + x] = ok || L.some((l) => dist(l.bx, l.bz, x * S, z * S) < 6 && wet(x * S, z * S)) ? 1 : 0; }
  return (stones: (Pt & { r: number })[]): boolean => {
    const free = base.slice(); for (const s of stones) { const R = ROOM + s.r; for (let z = Math.floor((s.z - R) / S); z <= (s.z + R) / S; z++) for (let x = Math.floor((s.x - R) / S); x <= (s.x + R) / S; x++) if (dist(x * S, z * S, s.x, s.z) < R) free[z * W + x] = 0; }
    const at = (l: { bx: number; bz: number }) => Math.round(l.bz / S) * W + Math.round(l.bx / S), q = [at(L[0]!)]; free[q[0]!] = 2; for (let k = 0; k < q.length; k++) for (const d of [1, -1, W, -W]) if (free[q[k]! + d] === 1) { free[q[k]! + d] = 2; q.push(q[k]! + d); } return L.every((l) => free[at(l)] === 2);
  };
}
