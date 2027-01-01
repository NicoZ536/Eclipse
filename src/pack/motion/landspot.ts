/**
 * Räume eigener Gebiete als Drehort. Ein Film nennt sie wie eine leere Bühne (`film: 'stage'`) mit der Kennung `x_moor.2`: Gebiet und Raum.
 * Hier steht nur die Rechnung (Karte, freie Fläche, Blickrichtung); das Bild baut ./landset.
 */
import type { LevelMap, MapRoom, MapSpec } from '../../contracts/sim';
import { LANDS, type Land } from '../../data/lands';
import { canMake, makeLevel } from '../../sim/world/maker';
import { LAND_MAP, readLandCut } from '../shape/cutscenes';

/** Je Gebiet die zuletzt gebrauchten Karten. Ein gezeichnetes hat nur eine. */
const maps = new WeakMap<Land, Map<number, LevelMap>>(), KEEP = 4;
export function landOf(cut: string): { land: Land; room: number; map: number } | null { const m = readLandCut(cut), land = m && LANDS.get(m.region); return land ? { land, room: m.room, map: m.map } : null; }
const specOf = (land: Land, map: number): MapSpec => ({ regionId: land.id, seed: land.hand ? LAND_MAP : map, difficulty: 'wanderer', buildings: { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 } });
/** Kann die Karte jetzt entstehen? Im ausgelieferten Spiel baut sonst der Helfer alle Karten, die Seite hat den Kartenbau nicht dabei: `fetch` holt ihn. */
export const landReady = (land: Land, map: number | undefined, fetch: (spec: MapSpec) => void): boolean => { const seed = land.hand ? LAND_MAP : map ?? LAND_MAP, s = specOf(land, seed); if (maps.get(land)?.has(seed) || canMake(s)) return true; fetch(s); return false; };
export function landMap(land: Land, map = LAND_MAP): LevelMap {
  const seed = land.hand ? LAND_MAP : map, had = maps.get(land) ?? new Map<number, LevelMap>(); maps.set(land, had); let m = had.get(seed); if (!m) { if (had.size >= KEEP) had.delete(had.keys().next().value!); had.set(seed, (m = makeLevel(specOf(land, seed)))); } return m;
}
/** Platz im Raum: Mitte auf der Karte, Richtung zur Kamera dort (Grad, 0 = +z; im Film wird sie zu +z gedreht), freie Fläche nach den Seiten und nach hinten, freier Weg der Kamera (m) */
export interface LandSpot { room: MapRoom; x: number; z: number; turn: number; wide: number; deep: number; cam: number }
const free = (m: LevelMap, x: number, z: number) => { const i = Math.floor(x), j = Math.floor(z); return i >= 0 && j >= 0 && i < m.w && j < m.h && !m.solid[j * m.w + i]; };
/** Freier Weg von einer Stelle in eine Richtung (m), höchstens `most` */
const run = (m: LevelMap, x: number, z: number, t: number, most: number) => { let d = 0; while (d < most && free(m, x + Math.sin(t) * (d + 0.25), z + Math.cos(t) * (d + 0.25))) d += 0.25; return d; };
export function landSpot(m: LevelMap, id: number): LandSpot | null {
  const room = m.rooms.find((r) => r.id === id); if (!room) return null;
  /* Die freieste Stelle nahe der Mitte: Dort kann ein Loch, ein Fels oder Wasser sein */ let at = { x: room.x, z: room.z }, best = -1;
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const x = room.x + i * 0.8, z = room.z + j * 0.8; if (!free(m, x, z)) continue; let near = 6; for (let k = 0; k < 8; k++) near = Math.min(near, run(m, x, z, (k / 8) * Math.PI * 2, 6)); const v = near - Math.hypot(i, j) * 0.25; if (v > best) { best = v; at = { x, z }; } }
  if (best < 0) return null; let turn = 0, cam = -1; for (let k = 0; k < 24; k++) { const t = (k / 24) * Math.PI * 2, d = Math.min(run(m, at.x, at.z, t, 9), run(m, at.x, at.z, t - 0.25, 9) + 1, run(m, at.x, at.z, t + 0.25, 9) + 1); if (d > cam + 0.01) { cam = d; turn = k * 15; } }
  const a = (turn / 180) * Math.PI, side = Math.min(run(m, at.x, at.z, a + Math.PI / 2, 5), run(m, at.x, at.z, a - Math.PI / 2, 5)), back = run(m, at.x, at.z, a + Math.PI, 5), cut = (v: number, lo: number, hi: number) => Math.round(Math.min(hi, Math.max(lo, v)) * 10) / 10;
  return { room, x: at.x, z: at.z, turn, wide: cut(side - 0.6, 1.2, 4), deep: cut(back - 0.8, 0.6, 3), cam: cut(cam - 0.4, 2.5, 8) };
}
