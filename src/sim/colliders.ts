/** Feste Körper der Requisiten: Kreise und Kapseln am Boden, abgeleitet aus dem gezeichneten Modell (data/colliders). */
import type { LevelMap, PropPlacement } from '../contracts/sim';
import { COLLIDERS } from '../data/colliders';

/** Strecke von (x, z) um (dx, dz) mit Halbmesser r; Länge 0 = Kreis */
export interface Body { x: number; z: number; dx: number; dz: number; /** 1 / Länge², 0 beim Kreis */ q: number; r: number; /** hält Geschosse auf */ cover: boolean; prop: PropPlacement }

/** `collide` ist der Platzbedarf beim Aufstellen (0 = durchlässig); wo man wirklich anstößt, sagt die Form des Modells. */
export function bodiesOf(p: PropPlacement): Body[] {
  if (p.collide <= 0) return []; const forms = COLLIDERS[p.kind], cover = p.collide >= 0.35;
  if (!forms) return [{ x: p.x, z: p.z, dx: 0, dz: 0, q: 0, r: p.collide, cover, prop: p }];
  const s = Math.sin(p.rot) * p.scale, c = Math.cos(p.rot) * p.scale, n = forms.length;
  return forms[((p.variant % n) + n) % n]!.map((f) => {
    const dx = f.length > 3 ? (f[3]! - f[0]!) * c + (f[4]! - f[1]!) * s : 0, dz = f.length > 3 ? (f[4]! - f[1]!) * c - (f[3]! - f[0]!) * s : 0, l = dx * dx + dz * dz;
    return { x: p.x + f[0]! * c + f[1]! * s, z: p.z + f[1]! * c - f[0]! * s, dx, dz, q: l > 0 ? 1 / l : 0, r: f[2]! * p.scale, cover, prop: p };
  });
}
/** Lage des nächsten Punkts auf der Achse, 0..1 */
export const bodyAt = (b: Body, x: number, z: number) => { const t = ((x - b.x) * b.dx + (z - b.z) * b.dz) * b.q; return t < 0 ? 0 : t > 1 ? 1 : t; };
/** Abstand eines Punkts zur Oberfläche, innen negativ */
export const bodyDist = (b: Body, x: number, z: number) => { const t = bodyAt(b, x, z), ex = x - b.x - b.dx * t, ez = z - b.z - b.dz * t; return Math.sqrt(ex * ex + ez * ez) - b.r; };

const BUCKET = 4, /** größter Akteur plus Reserve */ REACH = 1.5, NONE: Body[] = [];
/** `cells` ist ein lückenloses Raster ab (ox, oz); außerhalb liegt nichts */
interface Index { all: Body[]; cells: Body[][]; ox: number; oz: number; w: number; h: number }
const index = new WeakMap<LevelMap, Index>();
function indexOf(map: LevelMap): Index {
  const known = index.get(map); if (known) return known; const all: Body[] = [], cells = new Map<number, Body[]>(); let ox = Infinity, oz = Infinity, ex = -Infinity, ez = -Infinity;
  for (const p of map.props) for (const b of bodiesOf(p)) {
    all.push(b); const m = b.r + REACH, x0 = Math.floor((Math.min(b.x, b.x + b.dx) - m) / BUCKET), x1 = Math.floor((Math.max(b.x, b.x + b.dx) + m) / BUCKET), z0 = Math.floor((Math.min(b.z, b.z + b.dz) - m) / BUCKET), z1 = Math.floor((Math.max(b.z, b.z + b.dz) + m) / BUCKET);
    for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) { const k = (cx + 2048) * 4096 + cz + 2048, l = cells.get(k); if (l) l.push(b); else cells.set(k, [b]); }
    ox = Math.min(ox, x0); oz = Math.min(oz, z0); ex = Math.max(ex, x1); ez = Math.max(ez, z1);
  }
  const w = all.length ? ex - ox + 1 : 0, h = all.length ? ez - oz + 1 : 0, i: Index = { all, cells: Array.from({ length: w * h }, () => NONE), ox, oz, w, h };
  for (const [k, l] of cells) i.cells[((k % 4096) - 2048 - oz) * w + Math.floor(k / 4096) - 2048 - ox] = l;
  index.set(map, i); return i;
}
/** Zuletzt gefragte Karte: spart das Nachschlagen, solange dieselbe Welt rechnet */ let recent: LevelMap | null = null, recentIndex: Index | null = null;
/** Alle Körper, die ein Akteur an dieser Stelle berühren kann */
export function bodiesNear(map: LevelMap, x: number, z: number): Body[] {
  if (map !== recent) { recentIndex = indexOf(map); recent = map; }
  const i = recentIndex!, cx = Math.floor(x / BUCKET) - i.ox, cz = Math.floor(z / BUCKET) - i.oz; return cx >= 0 && cz >= 0 && cx < i.w && cz < i.h ? i.cells[cz * i.w + cx]! : NONE;
}
export const allBodies = (map: LevelMap): Body[] => indexOf(map).all;
