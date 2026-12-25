/**
 * Flächenkoordinaten für die Schraffur. Der Stich läuft um Gliedmaßen und Rumpf herum, an Tuch und Haar längs. Das Netz zerfällt dafür in Felder mit eigener Abwicklung:
 * Zylinder um die Achse eines Glieds, ebene Deckel an seinen Enden, bei Tuch ein Zylinder um den Körper, bei starren Teilen und Requisiten drei Ansichten.
 */
import type { Rig } from '../../src/render/figures/core/rig';
import { aroundChart, type Chart as Frame } from '../../src/render/imported/format';
import type { Vec3 } from './angaben';
import { faceNormals, neighbours, type Mesh } from './netz';

/** Linienwinkel je Feldart: 0 = längs, π/2 = quer (material.ts) */
const AROUND = 1.15, CAP = 0.8, CLOTH = 0.1, FLAT = 0.8;
interface Chart extends Frame { angle: number }
export interface Hatching {
  charts: Chart[]; /** Feld je Dreieck */ of: Uint16Array;
  /** Liegt dieses Dreieck auf der Naht, an der ein Zylinder zusammenstößt? Dann zählt sein Winkel von der anderen Seite. */ back(chart: number, corners: Vec3[]): boolean;
}
const dot = (a: readonly number[], b: readonly number[]) => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec3): Vec3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

function finish(charts: Chart[], of: Uint16Array): Hatching {
  return {
    charts, of, back(chart, corners) {
      const c = charts[chart]!; if (!c.r) return false;
      const angles = corners.map((p) => aroundChart(c, ...p)), x = angles.reduce((s, a) => s + Math.cos(a), 0);
      return x < 0 && angles.some((a) => a < 0);
    },
  };
}
const center = ({ P, T }: Mesh, f: number): Vec3 => [0, 1, 2].map((k) => (P[T[f * 3]! * 3 + k]! + P[T[f * 3 + 1]! * 3 + k]! + P[T[f * 3 + 2]! * 3 + k]!) / 3) as Vec3;
/** Einzelne abweichende Dreiecke nehmen das Feld ihrer Nachbarn an, sofern `fits` es erlaubt */
function settle(mesh: Mesh, of: Uint16Array, fits: (f: number, chart: number) => boolean) {
  const near = neighbours(mesh);
  for (let round = 0; round < 3; round++) for (let f = 0; f < of.length; f++) {
    const votes = new Map<number, number>(); let all = 0; for (const e of near[f]!) { votes.set(of[e.to]!, (votes.get(of[e.to]!) ?? 0) + e.length); all += e.length; }
    for (const [c, w] of votes) if (c !== of[f] && w > all * 0.6 && fits(f, c)) { of[f] = c; break; }
  }
}

/** Requisiten und Gegenstände: je Dreieck die Ansicht, in der es am größten erscheint (wie Part.autoUV); y läuft längs */
export function boxHatching(mesh: Mesh): Hatching {
  const N = faceNormals(mesh), of = new Uint16Array(mesh.T.length / 3), o: Vec3 = [0, 0, 0], X: Vec3 = [1, 0, 0], Y: Vec3 = [0, 1, 0], Z: Vec3 = [0, 0, 1];
  const charts: Chart[] = [{ o, x: Z, y: Y, z: X, r: 0, angle: FLAT }, { o, x: X, y: Z, z: Y, r: 0, angle: FLAT }, { o, x: X, y: Y, z: Z, r: 0, angle: FLAT }];
  for (let f = 0; f < of.length; f++) { const [x, y, z] = [0, 1, 2].map((k) => Math.abs(N[f * 3 + k]!)) as Vec3; of[f] = x > y && x > z ? 0 : y > z ? 1 : 2; }
  settle(mesh, of, (f, c) => Math.abs(dot(charts[c]!.z, [N[f * 3]!, N[f * 3 + 1]!, N[f * 3 + 2]!])) > 0.45 * Math.hypot(N[f * 3]!, N[f * 3 + 1]!, N[f * 3 + 2]!));
  return finish(charts, of);
}

/** Fasst Knochen, die in der Ruhe in einer Linie liegen und ähnlich dick sind, zu einem Glied zusammen: So läuft der Stich über das Knie hinweg. */
function limbs(rig: Rig, thick: (id: number) => number): Int32Array {
  const of = new Int32Array(rig.names.length), dir = (i: number) => { const t = rig.tail(i); return unit([t[0] - rig.pos[i * 3]!, t[1] - rig.pos[i * 3 + 1]!, t[2] - rig.pos[i * 3 + 2]!]); };
  for (let i = 0; i < of.length; i++) {
    const p = rig.parent[i]!, a = thick(i), b = p >= 0 ? thick(p) : 0;
    of[i] = p >= 0 && !rig.names[i]!.startsWith('x_') && !rig.names[i]!.startsWith('wpn') && dot(dir(i), dir(p)) > 0.93 && (!a || !b || Math.max(a, b) < 1.7 * Math.min(a, b)) ? of[p]! : i;
  }
  return of;
}

/** Figuren: `bone` = Hauptknochen je Punkt, `thick` = Dicke der Knochen (0 = unbekannt) */
export function figureHatching(mesh: Mesh, rig: Rig, bone: Int32Array, thick: (id: number) => number): Hatching {
  const { P, T } = mesh, n = T.length / 3, N = faceNormals(mesh), limb = limbs(rig, thick), charts: Chart[] = [], names = new Map<string, number>(), of = new Uint16Array(n);
  const normal = (f: number) => unit([N[f * 3]!, N[f * 3 + 1]!, N[f * 3 + 2]!]), pos = (i: number): Vec3 => [rig.pos[i * 3]!, rig.pos[i * 3 + 1]!, rig.pos[i * 3 + 2]!], point = (v: number): Vec3 => [P[v * 3]!, P[v * 3 + 1]!, P[v * 3 + 2]!];
  // 1. Glied je Dreieck
  const owner = Int32Array.from({ length: n }, (_, f) => { const [a, b, c] = [bone[T[f * 3]!]!, bone[T[f * 3 + 1]!]!, bone[T[f * 3 + 2]!]!] as const; return a === b || a === c ? a : b === c ? b : a; });
  const cloth = (i: number) => rig.chains.find((c) => i >= c.first && i < c.first + c.count), rigid = (i: number) => /^(x_|wpn)/.test(rig.names[i]!);
  const group = Int32Array.from(owner, (i) => { const c = cloth(i); return c ? 1000 + c.parent : rigid(i) ? 2000 + i : limb[i]!; }), members = new Map<number, number[]>();
  group.forEach((g, f) => { const l = members.get(g); if (l) l.push(f); else members.set(g, [f]); });
  const chart = (key: string, make: () => Chart) => { let i = names.get(key); if (i === undefined) { names.set(key, (i = charts.length)); charts.push(make()); } return i; };
  // 2. Felder je Glied
  for (const [g, faces] of [...members].sort((a, b) => a[0] - b[0])) {
    if (g >= 2000) { rigidCharts(g, faces); continue; }
    const drape = g >= 1000, root = drape ? g - 1000 : g, last = drape ? root : limb.lastIndexOf(g), o = pos(root), end = rig.tail(last);
    const y = drape ? ([0, 1, 0] as Vec3) : unit(minus(end as Vec3, o)), x = unit(cross(Math.abs(y[2]) > 0.8 ? [0, 1, 0] : [0, 0, 1], y)), z = cross(x, y);
    let sum = 0, all = 0; for (const f of faces) { const q = minus(center(mesh, f), o), v = dot(q, y); sum += Math.hypot(q[0] - y[0] * v, q[1] - y[1] * v, q[2] - y[2] * v); all++; }
    const r = Math.max(0.01, sum / all);
    for (const f of faces) of[f] = !drape && Math.abs(dot(normal(f), y)) > 0.8 ? chart(`${g}cap`, () => ({ o, x, y: z, z: y, r: 0, angle: CAP })) : chart(`${g}`, () => ({ o, x, y, z, r, angle: drape ? CLOTH : AROUND }));
  }
  settle(mesh, of, (f, c) => !charts[c]!.r ? Math.abs(dot(normal(f), charts[c]!.z)) > 0.6 : Math.abs(dot(normal(f), charts[c]!.y)) < 0.9);
  return finish(charts, of);

  /** Starres Teil: drei Ansichten entlang seiner Hauptachsen */
  function rigidCharts(g: number, faces: number[]) {
    const mid: Vec3 = [0, 0, 0], corners = faces.flatMap((f) => [T[f * 3]!, T[f * 3 + 1]!, T[f * 3 + 2]!]); for (const v of corners) for (let k = 0; k < 3; k++) mid[k]! += P[v * 3 + k]! / corners.length;
    const spread = (d: Vec3) => { let s = 0; for (const v of corners) s += dot(minus(point(v), mid), d) ** 2; return s; };
    // längste Achse durch wiederholtes Anwenden der Streuung
    let y: Vec3 = unit([0.3, 1, 0.2]); for (let round = 0; round < 24; round++) { const s: Vec3 = [0, 0, 0]; for (const v of corners) { const q = minus(point(v), mid), d = dot(q, y); for (let k = 0; k < 3; k++) s[k]! += q[k]! * d; } y = unit(s); }
    const side = unit(cross(Math.abs(y[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], y)), up = cross(side, y); let x = side, wide = -1;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI, d = [0, 1, 2].map((k) => side[k]! * Math.cos(a) + up[k]! * Math.sin(a)) as Vec3, s = spread(d); if (s > wide) { wide = s; x = d; } }
    const z = cross(x, y), axes = [x, y, z], frames: [Vec3, Vec3][] = [[z, y], [x, z], [x, y]];
    for (const f of faces) { const m = normal(f), k = axes.map((a) => Math.abs(dot(m, a))).reduce((b, v, i, l) => (v > l[b]! ? i : b), 0); of[f] = chart(`${g}/${k}`, () => ({ o: mid, x: frames[k]![0], y: frames[k]![1], z: axes[k]!, r: 0, angle: FLAT })); }
  }
}
