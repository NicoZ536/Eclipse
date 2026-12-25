/**
 * Prüfmodelle: vorhandene Modelle so ausgeben, wie ein 3D-Generator sie liefert. Dicht, eine Farbtextur, auf Höhe 1 gebracht, zur Seite gedreht, ohne Skelett und Spieldaten; mit `rig` in der Haltung und mit einem Skelett, wie es Tripo oder Mixamo anlegen.
 * `cast` gießt alles zu einer einzigen geschlossenen Haut zusammen, wie es Generatoren tun; sonst bleiben die Einzelteile.
 */
import * as THREE from 'three';
import { tintColor } from '../../src/render/figures/core/sculpt';
import { encodePng } from './bild';
import { SLOTS, strongest, writeGlb, type Skin, type Soup } from './glb';
import { posed, type Posed, type RigProbe } from './pruefskelett';
import { Solid } from './gewichte';
import { boxOf, pointNormals, refine, weld } from './netz';
import { templateOf } from './vorbild';
import type { Settings, Vec3 } from './angaben';

export interface Probe { settings: Settings; /** Knochen, deren Dreiecke fehlen sollen (Waffe eines Helden) */ leave?: string[]; tint?: string; cast?: boolean; /** Skelett dazu; das Modell blickt dann nach +X */ rig?: RigProbe; /** Gegenstand: wie der Wächter ihn in der Vorschau hält */ wield?: string }

/** Gestell über dem Skelett: Zentimeter und Z nach oben, wie viele Exporteure es anlegen */
const ARMATURE = { rotation: [-Math.SQRT1_2, 0, 0, Math.SQRT1_2] as [number, number, number, number], scale: 0.01 };
/** Dreiecke eines Spielmodells mit den Farben, die man im Spiel sieht */
function soupOf(g: THREE.BufferGeometry, leave: Set<number>, tint: string, pose: Posed | null): Soup {
  const index = g.index!, end = (g.userData.body as number | undefined) ?? (g.userData.stages ? g.drawRange.count : index.count), at = g.getAttribute('position'), color = g.getAttribute('color'), packed = g.getAttribute('aCol'), mat = g.getAttribute('aMat'), skin = g.getAttribute('skinIndex'), weight = g.getAttribute('skinWeight'), to = tintColor(tint);
  const position: number[] = [], tone: number[] = [], joints: number[] = [], shares: number[] = [];
  const main = (v: number) => { let best = 0; for (let k = 1; k < 4; k++) if (weight.getComponent(v, k) > weight.getComponent(v, best)) best = k; return skin.getComponent(v, best); };
  for (let i = 0; i < end; i += 3) {
    const tri = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]; if (skin && leave.has(main(tri[0]!))) continue;
    for (const v of tri) {
      if (pose) { position.push(...pose.position.subarray(v * 3, v * 3 + 3)); for (let k = 0; k < SLOTS; k++) { joints.push(pose.skin[v]![k]?.[0] ?? 0); shares.push(pose.skin[v]![k]?.[1] ?? 0); } }
      else position.push(at.getX(v), at.getY(v), at.getZ(v));
      const c: Vec3 = color ? [color.getX(v), color.getY(v), color.getZ(v)] : [packed.getX(v) ** 2, packed.getY(v) ** 2, packed.getZ(v) ** 2];
      const share = color ? mat.getW(v) : 0, light = (0.3 * c[0] + 0.6 * c[1] + 0.1 * c[2]) * 1.9 + 0.12; tone.push(...[to.r, to.g, to.b].map((q, k) => c[k]! + (q * light - c[k]!) * share));
    }
  }
  const n = position.length / 9; return { position: Float64Array.from(position), uv: new Float32Array(n * 6), tone: Float32Array.from(tone), material: new Uint16Array(n), materials: [], ...(pose ? { skin: { index: Uint16Array.from(joints), weight: Float32Array.from(shares) }, skeleton: pose.skeleton } : {}) };
}

/** Gießt das Modell zu einer Haut: Würfelgitter füllen, glätten, Oberfläche ziehen, Farben vom nächsten Dreieck der Vorlage */
function castSoup(s: Soup, cell: number): Soup {
  const { keep, ...mesh } = weld(s.position, 1e-5), solid = new Solid(mesh, cell), { nx, ny, nz } = solid;
  let field = Float32Array.from(solid.full, (f) => (f ? 1 : 0));
  for (const step of [1, nx, nx * ny]) { const next = field.slice(); for (let q = step; q < field.length - step; q++) next[q] = (field[q - step]! + 2 * field[q]! + field[q + step]!) / 4; field = next; }
  const LEVEL = 0.42, at = new Map<number, number>(), P: number[] = [], T: number[] = [], corners = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const q = (k * ny + j) * nx + i, v = corners.map((c) => field[q + c]! - LEVEL); if (v.every((x) => x > 0) || v.every((x) => x <= 0)) continue;
    const sum = [0, 0, 0]; let hits = 0;
    for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) { const b = a | bit; if (b === a || v[a]! > 0 === v[b]! > 0) continue; const t = v[a]! / (v[a]! - v[b]!); hits++; for (let axis = 0; axis < 3; axis++) sum[axis]! += ((a >> axis) & 1) + (bit === 1 << axis ? t : 0); }
    at.set(q, P.length / 3); [i, j, k].forEach((o, axis) => P.push(solid.origin[axis]! + (o + 0.5 + sum[axis]! / hits) * cell));
  }
  const steps = [1, nx, nx * ny];
  for (const q of at.keys()) for (let axis = 0; axis < 3; axis++) {
    const u = steps[(axis + 1) % 3]!, w = steps[(axis + 2) % 3]!, a = field[q]! > LEVEL, b = field[q + steps[axis]!]! > LEVEL; if (a === b) continue;
    const quad = [q, q - u, q - u - w, q - w].map((c) => at.get(c)); if (quad.some((c) => c === undefined)) continue; const [c0, c1, c2, c3] = quad as number[]; if (a) T.push(c0!, c1!, c2!, c0!, c2!, c3!); else T.push(c0!, c2!, c1!, c0!, c3!, c2!);
  }
  // Farbe vom nächsten Punkt der Vorlage, bei Gleichstand von dem, der weiter außen liegt
  const grid = new Map<string, number[]>(), size = cell * 3, slot = (v: number) => Math.floor(v / size), cellOf = (i: number, j: number, k: number) => `${i},${j},${k}`, N = pointNormals(mesh);
  keep.forEach((f, i) => { for (let e = 0; e < 3; e++) { const v = mesh.T[i * 3 + e]! * 3, key = cellOf(slot(mesh.P[v]!), slot(mesh.P[v + 1]!), slot(mesh.P[v + 2]!)), l = grid.get(key), c = f * 3 + e; if (l) l.push(c, v); else grid.set(key, [c, v]); } });
  const cast = { P: Float64Array.from(P), T: Uint32Array.from(T) }, CN = pointNormals(cast), colorAt = (v: number): number => {
    const x = P[v * 3]!, y = P[v * 3 + 1]!, z = P[v * 3 + 2]!; let best = 0, low = Infinity;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) for (const l = grid.get(cellOf(slot(x) + i, slot(y) + j, slot(z) + k)) ?? [], e = { i: 0 }; e.i < l.length; e.i += 2) {
      const c = l[e.i]!, m = l[e.i + 1]!, dx = mesh.P[m]! - x, dy = mesh.P[m + 1]! - y, dz = mesh.P[m + 2]! - z, facing = N[m]! * CN[v * 3]! + N[m + 1]! * CN[v * 3 + 1]! + N[m + 2]! * CN[v * 3 + 2]!, out = dx * CN[v * 3]! + dy * CN[v * 3 + 1]! + dz * CN[v * 3 + 2]!;
      const d = Math.hypot(dx, dy, dz) + (facing < 0.2 ? size : 0) - out * 0.8; if (d < low) { low = d; best = c; }
    } return best;
  };
  const color = Array.from({ length: P.length / 3 }, (_, v) => colorAt(v)), position = new Float64Array(T.length * 3), tone = new Float32Array(T.length * 3);
  T.forEach((v, i) => { for (let k = 0; k < 3; k++) { position[i * 3 + k] = P[v * 3 + k]!; tone[i * 3 + k] = s.tone[color[v]! * 3 + k]!; } });
  return { position, tone, uv: new Float32Array(T.length * 2), material: new Uint16Array(T.length / 3), materials: [], ...(s.skin ? { skin: castSkin(cast, s.skin, color), skeleton: s.skeleton! } : {}) };
}

/** Gewichte der gegossenen Haut: vom nächsten Punkt der Vorlage, danach über die Kanten geglättet wie beim Generator */
function castSkin({ P, T }: { P: Float64Array; T: Uint32Array }, from: Skin, source: number[]): Skin {
  let list = source.map((c) => Array.from({ length: SLOTS }, (_, k): [number, number] => [from.index[c * SLOTS + k]!, from.weight[c * SLOTS + k]!]).filter(([, w]) => w > 0)); const near: number[][] = Array.from({ length: P.length / 3 }, () => []);
  for (let i = 0; i < T.length; i++) near[T[i]!]!.push(T[i % 3 === 2 ? i - 2 : i + 1]!);
  for (let round = 0; round < 6; round++) list = list.map((own, v) => { const all = [...own.map(([b, w]): [number, number] => [b, w * 2]), ...near[v]!.flatMap((u) => list[u]!)], best = strongest(all), sum = best.reduce((s, [, w]) => s + w, 0) || 1; return best.map(([b, w]): [number, number] => [b, w / sum]); });
  const index = new Uint16Array(T.length * SLOTS), weight = new Float32Array(T.length * SLOTS); T.forEach((v, c) => list[v]!.forEach(([b, w], k) => { index[c * SLOTS + k] = b; weight[c * SLOTS + k] = w; })); return { index, weight };
}

/** Backt die Eckfarben in eine Textur: je zwei Dreiecke ein Feld */
function bake(s: Soup, width = 2048): { uv: Float32Array; png: Uint8Array } {
  const n = s.material.length, across = Math.ceil(Math.sqrt(n / 2)), cell = Math.floor(width / across), data = new Uint8Array(width * width * 4).fill(255), uv = new Float32Array(n * 6); if (cell < 6) throw new Error('zu viele Dreiecke für die Textur');
  const srgb = (x: number) => Math.round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * Math.min(1, x) ** (1 / 2.4) - 0.055));
  for (let f = 0; f < n; f++) {
    const slot = f >> 1, x0 = (slot % across) * cell, y0 = Math.floor(slot / across) * cell, second = f % 2, a = 1.2, b = cell - 3.4, at = second ? [[cell - a, cell - a], [cell - a - b, cell - a], [cell - a, cell - a - b]] : [[a, a], [a + b, a], [a, a + b]];
    at.forEach(([u, v], e) => { uv[(f * 3 + e) * 2] = (x0 + u!) / width; uv[(f * 3 + e) * 2 + 1] = (y0 + v!) / width; });
    for (let y = 0; y < cell; y++) for (let x = 0; x < cell; x++) {
      if ((x + y >= cell) !== !!second) continue;
      const u = Math.min(1, Math.max(0, second ? (cell - a - x - 0.5) / b : (x + 0.5 - a) / b)), v = Math.min(1, Math.max(0, second ? (cell - a - y - 0.5) / b : (y + 0.5 - a) / b)), w = Math.max(0, 1 - u - v), o = ((y0 + y) * width + x0 + x) * 4;
      for (let k = 0; k < 3; k++) data[o + k] = srgb((w * s.tone[f * 9 + k]! + u * s.tone[f * 9 + 3 + k]! + v * s.tone[f * 9 + 6 + k]!) / (w + u + v));
    }
  }
  return { uv, png: encodePng({ width, height: width, data }) };
}

/** Prüfmodell als GLB: Blick −X (mit Skelett +X wie bei Tripo), Höhe 1, Mitte im Ursprung */
export async function exportProbe(p: Probe): Promise<Uint8Array> {
  const t = await templateOf(p.settings), rig = t.figure?.rig, leave = new Set((p.leave ?? []).map((n) => rig!.id(n)));
  const pose = p.rig ? posed(t.figure!, t.geometry, p.rig) : null; let s = soupOf(t.geometry, leave, p.tint ?? '#5a3fa0', pose); const { min, max } = boxOf(s.position), tall = Math.max(...max.map((v, k) => v - min[k]!));
  s = p.cast ? castSoup(refine(s, () => true, tall / 160, 7, 250_000), tall / 160) : refine(s, () => true, tall / 55, 5, 70_000);
  const { uv, png } = bake(s, s.material.length > 45_000 ? 4096 : 2048), box = boxOf(s.position), k = 1 / (box.max[1] - box.min[1]), mid = box.min.map((v, i) => (v + box.max[i]!) / 2), position = new Float32Array(s.position.length);
  for (let i = 0; i < position.length; i += 3) { const [x, y, z] = [0, 1, 2].map((a) => (s.position[i + a]! - mid[a]!) * k) as Vec3; position.set(pose ? [z, y, -x] : [-z, y, x], i); }
  const { keep: _, ...mesh } = weld(Float64Array.from(position), 1e-6), normals = pointNormals(mesh), normal = new Float32Array(position.length), spot = new Map<string, number>();
  for (let v = 0; v < mesh.P.length / 3; v++) spot.set([0, 1, 2].map((a) => Math.round(mesh.P[v * 3 + a]! * 1e6)).join(), v);
  for (let i = 0; i < position.length / 3; i++) { const v = spot.get([0, 1, 2].map((a) => Math.round(position[i * 3 + a]! * 1e6)).join()) ?? 0; for (let a = 0; a < 3; a++) normal[i * 3 + a] = normals[v * 3 + a]!; }
  const rigging = pose && s.skin ? { skin: s.skin, armature: ARMATURE, skeleton: { ...pose.skeleton, pos: Float64Array.from({ length: pose.skeleton.pos.length }, (_, i) => { const b = i - (i % 3), [x, y, z] = [0, 1, 2].map((a) => (pose.skeleton.pos[b + a]! - mid[a]!) * k) as Vec3; return [z, y, -x][i % 3]!; }) } } : null;
  return writeGlb({ position, normal, uv, index: Uint32Array.from({ length: position.length / 3 }, (_, i) => i), png, ...(rigging ? { rig: rigging } : {}) });
}
