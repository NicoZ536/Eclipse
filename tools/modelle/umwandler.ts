/** Der ganze Weg von der GLB zur Modelldatei. Aufruf: node tools/modelle/umwandeln.mjs angaben/<name>.json */
import { Euler, Vector3, type BufferGeometry } from 'three';
import type { Rig } from '../../src/render/figures/core/rig';
import { occlusionSteps } from '../../src/render/figures/core/occlusion';
import { finishSteps } from '../../src/render/figures/core/tables';
import { wide } from '../../src/render/figures/wide';
import type { Fit } from '../../src/render/imported/fit';
import { decodeModel, type Look, type Panel } from '../../src/render/imported/format';
import { checkSettings, type Mouth, type Axis, type Settings, type Shift, type Vec3 } from './angaben';
import { mixed, noseAt, onMouth, paint, subtle, toLab, type Painted } from './farben';
import { readGlb, SLOTS, type Soup } from './glb';
import { bind, bonesOf, held, loose, looseParts, matches, wholePieces, Solid, type Skinned, type Weights } from './gewichte';
import { poseOf, toRest, type Joint } from './haltung';
import { reshape } from './form';
import { addFringe } from './laubsaum';
import { boxHatching, figureHatching } from './linien';
import { onItsSide } from './namen';
import { boxOf, faceNormals, pointNormals, refine, weld, type Mesh } from './netz';
import { encodeModel } from './schreiben';
import { takeOver, type SkeletonReport } from './uebernahme';
import { strays, withoutLooseTwigs, withoutSplinters } from './splitter';
import { assemble } from './bausteine';
import { sleeve } from './huelse';
import { cropFaces, largestFaces, levelFaces, pieceFaces, windowFaces } from './stueck';
import { bindParts, separate } from './teile';
import { stagesOf, type Stage } from './vereinfachen';
import { templateOf, type Template } from './vorbild';

export interface Report { bytes: number; points: number; /** nah, Spielansicht, fern */ triangles: Vec3; /** Dreiecke der Vorlage */ source: number; colors: string[]; /** dieselben Farben in der Textur, danach suchen `areas` und `skin` */ texture: string[]; bones: string[]; /** nur, wenn die GLB ein Skelett hat und es gilt */ skeleton?: SkeletonReport; /** frei schwebende Stücke einer Figur, als Kästen für `drop` */ strays: [Vec3, Vec3][]; seconds: number }

export const AXIS: Record<Axis, Vec3> = { '+x': [1, 0, 0], '-x': [-1, 0, 0], '+y': [0, 1, 0], '-y': [0, -1, 0], '+z': [0, 0, 1], '-z': [0, 0, -1] };
export const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Dreht auf Blick +Z, bringt auf Größe und stellt auf den Boden; `along` (Gelenke) geht jeden Schritt mit */
export function align(P: Float64Array, s: Settings, t: Template, along?: Float64Array): void {
  const z = AXIS[s.facing ?? '+z'], y = AXIS[s.up ?? '+y'], x = cross(y, z); if (!Math.hypot(...x)) throw new Error('`facing` und `up` liegen auf derselben Achse');
  const map = (fn: (p: Vec3) => Vec3) => { for (const L of along ? [P, along] : [P]) for (let i = 0; i < L.length; i += 3) L.set(fn([L[i]!, L[i + 1]!, L[i + 2]!]), i); };
  const dot = (p: Vec3, a: Vec3) => p[0] * a[0] + p[1] * a[1] + p[2] * a[2]; map((p) => [dot(p, x), dot(p, y), dot(p, z)]);
  if (s.band) slimBand(P, s.band);
  (s.rotate ?? []).forEach((deg, axis) => { const c = Math.cos((deg * Math.PI) / 180), n = Math.sin((deg * Math.PI) / 180), a = (axis + 1) % 3, b = (axis + 2) % 3; if (deg) map((p) => { const q = [...p] as Vec3; q[a] = p[a]! * c - p[b]! * n; q[b] = p[a]! * n + p[b]! * c; return q; }); });
  const old = boxOf(t.geometry.getAttribute('position').array), center = s.center ?? (s.kind === 'figure' ? 'feet' : 'box'), figure = t.figure, own = figure ? standing(figure) : [], floor = figure ? hover(own, old.max[1]) : old.min[1];
  if (center !== 'none' || s.height) { const b = boxOf(P), k = (s.height ?? old.max[1] - floor) / (b.max[1] - b.min[1]); map((p) => [p[0] * k, p[1] * k, p[2] * k]); }
  if (center !== 'none') {
    const b = boxOf(P); let from = [(b.min[0] + b.max[0]) / 2, b.min[1], (b.min[2] + b.max[2]) / 2], to = [(old.min[0] + old.max[0]) / 2, floor, (old.min[2] + old.max[2]) / 2];
    if (center === 'feet' && figure) { from = [...feet(P, b.min[1], b.max[1]), 0]; from = [from[0]!, b.min[1], from[1]!]; const f = feet(own, floor, old.max[1]); to = [f[0], floor, f[1]]; }
    map((p) => [p[0] - from[0]! + to[0]!, p[1] - from[1]! + to[1]!, p[2] - from[2]! + to[2]!]);
  }
  if (s.shaft) shaft(P, s.shaft);
  if (s.hold !== undefined) {
    const b = boxOf(P), up = s.hold === true ? 0 : b.min[1] + (b.max[1] - b.min[1]) * s.hold, lo = [Infinity, Infinity], hi = [-Infinity, -Infinity];
    for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i + 1]! - up) < 0.05) [P[i]!, P[i + 2]!].forEach((v, k) => { lo[k] = Math.min(lo[k]!, v); hi[k] = Math.max(hi[k]!, v); });
    if (hi[0]! < lo[0]!) throw new Error('`hold`: Dort ist kein Griff'); map((p) => [p[0] - (lo[0]! + hi[0]!) / 2, p[1] - up, p[2] - (lo[1]! + hi[1]!) / 2]);
  }
  const [ox, oy, oz] = s.offset ?? [0, 0, 0]; map((p) => [p[0] + ox, p[1] + oy, p[2] + oz]);
}
/** Macht den Reif eines Rings schmal; über ein Achtel der Höhe geht er in den Aufsatz über */
function slimBand(P: Float64Array, { to, width }: NonNullable<Settings['band']>) {
  const b = boxOf(P), tall = b.max[1] - b.min[1], top = b.min[1] + tall * to, soft = tall / 8; let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < P.length; i += 3) if (P[i + 1]! < top) { lo = Math.min(lo, P[i]!); hi = Math.max(hi, P[i]!); }
  const mid = (lo + hi) / 2;
  for (let i = 0; i < P.length; i += 3) { const t = Math.min(1, Math.max(0, (top - P[i + 1]!) / soft)), k = 1 + (width - 1) * t * t * (3 - 2 * t); P[i] = mid + (P[i]! - mid) * k; }
}
/** Stellt einen Stab senkrecht und macht seinen Schaft handlich: gemessen in Scheiben, von denen jede um ihre eigene Mitte schmaler wird, sodass Krümmungen bleiben */
function shaft(P: Float64Array, { to, width }: NonNullable<Settings['shaft']>) {
  const SLICES = 24, b = boxOf(P), low = b.min[1], top = low + (b.max[1] - low) * to, high = (top - low) / SLICES;
  const slices = Array.from({ length: SLICES }, () => ({ min: [Infinity, Infinity], max: [-Infinity, -Infinity] }));
  for (let i = 0; i < P.length; i += 3) { const slice = slices[Math.floor((P[i + 1]! - low) / high)]; if (slice) [P[i]!, P[i + 2]!].forEach((v, k) => { slice.min[k] = Math.min(slice.min[k]!, v); slice.max[k] = Math.max(slice.max[k]!, v); }); }
  const seen = slices.flatMap((sl, i) => (sl.max[0]! > sl.min[0]! ? [{ y: low + (i + 0.5) * high, mid: [0, 1].map((k) => (sl.min[k]! + sl.max[k]!) / 2), wide: Math.max(sl.max[0]! - sl.min[0]!, sl.max[1]! - sl.min[1]!) }] : []));
  if (seen.length < 4) throw new Error('`shaft`: Dort ist kein Schaft');
  // Neigung: Ausgleichsgerade durch die Mitten
  const mean = (list: number[]) => list.reduce((sum, v) => sum + v, 0) / list.length, my = mean(seen.map((e) => e.y)), spread = mean(seen.map((e) => (e.y - my) ** 2)), lean = [0, 1].map((k) => mean(seen.map((e) => (e.y - my) * e.mid[k]!)) / spread);
  const wide = seen.map((e) => e.wide).sort((a, c) => a - c)[seen.length >> 1]!, scale = Math.min(1, width / wide);
  const middle = (y: number, k: number) => { let i = seen.findIndex((e) => e.y > y); if (i < 0) i = seen.length; const a = seen[Math.max(0, i - 1)]!, c = seen[Math.min(seen.length - 1, i)]!, t = c.y > a.y ? (y - a.y) / (c.y - a.y) : 0; return a.mid[k]! + (c.mid[k]! - a.mid[k]!) * t; };
  for (let i = 0; i < P.length; i += 3) {
    const y = P[i + 1]!, t = Math.min(1, Math.max(0, (top - y) / (high * 3))), size = 1 + (scale - 1) * t * t * (3 - 2 * t);
    for (const k of [0, 1]) { const at = i + k * 2, mid = middle(y, k); P[at] = mid + (P[at]! - mid) * size - lean[k]! * (y - my); }
  }
}
/** Punkte des bisherigen Modells, auf denen es steht: Bei Zweibeinern zählt nicht, was an Oberkörper, Armen oder Waffe hängt, auch wenn es den Boden berührt. */
function standing({ geometry, rig }: NonNullable<Template['figure']>): ArrayLike<number> {
  const P = geometry.getAttribute('position').array, chest = rig.names.indexOf('chest'), bones = geometry.getAttribute('skinIndex').array, weights = wide(geometry).getAttribute('skinWeight').array;
  if (chest < 0 || !rig.names.includes('armL')) return P;
  const above = rig.names.map((_, i) => { let b = i; while (b >= 0 && b !== chest) b = rig.parent[b]!; return b === chest; }), own: number[] = [];
  for (let v = 0; v < P.length / 3; v++) {
    let main = 0; for (let k = 1; k < 4; k++) if (weights[v * 4 + k]! > weights[v * 4 + main]!) main = k;
    if (!above[bones[v * 4 + main]!]) own.push(P[v * 3]!, P[v * 3 + 1]!, P[v * 3 + 2]!);
  }
  return own;
}
/** Höhe, auf der eine Figur steht: der Boden, bei Fliegern ihr tiefster Punkt in der Luft */
function hover(P: ArrayLike<number>, high: number): number { const low = boxOf(P).min[1]; return low > high * 0.05 ? low : 0; }
/** Mitte des Kastens um alles, was im untersten Zwanzigstel steht */
function feet(P: ArrayLike<number>, low: number, high: number): [number, number] {
  const limit = low + (high - low) * 0.05, near: number[] = []; for (let i = 0; i < P.length; i += 3) if (P[i + 1]! <= limit) near.push(P[i]!, 0, P[i + 2]!);
  const b = boxOf(near); return [(b.min[0] + b.max[0]) / 2, (b.min[2] + b.max[2]) / 2];
}

/** Verdeckung auf Haut: schwächer als auf Stoff, sonst werden die Punkte im Gesicht grob und dunkel */
const SKIN_SHADE = 0.35;
/** Rechnet die Lage des Mundes in Meter um */
function mouthAt(m: Mouth, P: ArrayLike<number>, low: number, high: number): Mouth { const y = low + (high - low) * m.y; return { ...m, y, x: m.x ?? noseAt(P, y) }; }
/** Macht den Oberkörper flacher, siehe `Settings.slim` */
function slim(P: { [i: number]: number; length: number }, o: { above: number; depth: number; wide: number }) {
  const soft = (k: number) => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t); };
  for (let i = 0; i < P.length; i += 3) {
    const share = soft((P[i + 1]! - o.above) / 0.14) * (1 - soft((Math.abs(P[i]!) - o.wide) / 0.08));
    P[i + 2] = P[i + 2]! * (1 + (o.depth - 1) * share);
  }
}
/** Drückt alles oberhalb von `above` und unterhalb von `below` in der Höhe zusammen */
function squash(list: { [i: number]: number; length: number }, { above = Infinity, below = -Infinity, scale }: NonNullable<Settings['squash']>) {
  for (let i = 1; i < list.length; i += 3) {
    const y = list[i]!;
    if (y > above) list[i] = above + (y - above) * scale;
    else if (y < below) list[i] = below + (y - below) * scale;
  }
}
/** Rückt ein Teil: Dreiecke mit der Mitte im Kasten drehen sich um dessen Mitte und verschieben sich danach */
function shift(P: { [i: number]: number; length: number }, { box: [low, high], by = [0, 0, 0], turn = [0, 0, 0] }: Shift) {
  const mid = new Vector3(...low).add(new Vector3(...high)).multiplyScalar(0.5), turned = new Euler(...(turn.map((v) => (v * Math.PI) / 180) as Vec3)), v = new Vector3();
  for (let f = 0; f < P.length; f += 9) {
    if (![0, 1, 2].every((k) => { const c = (P[f + k]! + P[f + 3 + k]! + P[f + 6 + k]!) / 3; return c >= low[k]! && c <= high[k]!; })) continue;
    for (let c = f; c < f + 9; c += 3) { v.set(P[c]!, P[c + 1]!, P[c + 2]!).sub(mid).applyEuler(turned).add(mid); P[c] = v.x + by[0]; P[c + 1] = v.y + by[1]; P[c + 2] = v.z + by[2]; }
  }
}
/** Zieht das Stück um seine Mitte in jede Richtung um ein eigenes Maß */
function stretch(P: { [i: number]: number; length: number }, by: readonly number[]) {
  const { min, max } = boxOf(P as Float32Array);
  for (let i = 0; i < P.length; i++) { const k = i % 3, mid = (min[k]! + max[k]!) / 2; P[i] = mid + (P[i]! - mid) * by[k]!; }
}
/** Dreht Knochen der GLB um die Hochachse und nimmt Kinder und Netz nach ihren Gewichten mit */
export function turnBones(soup: Soup, turns: Record<string, number>, above?: [none: number, full: number]): void {
  const { skeleton, skin } = soup; if (!skeleton || !skin) throw new Error('`skeleton.turn` braucht eine GLB mit Skelett');
  const { names, parent, pos } = skeleton, old = pos.slice(), angle: number[] = [];
  for (const name of Object.keys(turns)) if (!names.includes(name)) throw new Error(`skeleton.turn: Knochen \`${name}\` gibt es nicht`);
  const angleOf = (i: number): number => (angle[i] ??= ((turns[names[i]!] ?? 0) * Math.PI) / 180 + (parent[i]! < 0 ? 0 : angleOf(parent[i]!)));
  /** Punkt mit dem Knochen bewegen: um seine alte Lage drehen, an die neue setzen */
  const carried = (i: number, x: number, y: number, z: number): Vec3 => {
    const c = Math.cos(angleOf(i)), n = Math.sin(angleOf(i)), dx = x - old[i * 3]!, dz = z - old[i * 3 + 2]!;
    return [placed(i)[0] + dx * c + dz * n, placed(i)[1] + y - old[i * 3 + 1]!, placed(i)[2] - dx * n + dz * c];
  };
  const spots: Vec3[] = [], placed = (i: number): Vec3 => (spots[i] ??= parent[i]! < 0 ? [old[i * 3]!, old[i * 3 + 1]!, old[i * 3 + 2]!] : carried(parent[i]!, old[i * 3]!, old[i * 3 + 1]!, old[i * 3 + 2]!));
  for (let i = 0; i < names.length; i++) pos.set(placed(i), i * 3);
  const P = soup.position;
  for (let v = 0; v < P.length / 3; v++) {
    const sum: Vec3 = [0, 0, 0], [x, y, z] = [P[v * 3]!, P[v * 3 + 1]!, P[v * 3 + 2]!]; let total = 0;
    for (let k = 0; k < SLOTS; k++) { const w = skin.weight[v * SLOTS + k]!; if (!w) continue; total += w; carried(skin.index[v * SLOTS + k]!, x, y, z).forEach((q, a) => { sum[a]! += q * w; }); }
    const h = above ? Math.min(1, Math.max(0, (y - above[0]) / (above[1] - above[0]))) : 1, part = h * h * (3 - 2 * h), was = [x, y, z];
    if (total) P.set(sum.map((q, a) => was[a]! + (q / total - was[a]!) * part), v * 3);
  }
}
/** Höchstens so viel breiter oder schmaler wird ein Objekt, damit seine Grundfläche passt */
const WIDER = 1.25;
/** So viel mehr zählt eine Abweichung am Kopf als am Körper: Das Gesicht ist klein, aber dort sieht man hin */
const HEAD_DETAIL = 5;

export async function convert(glb: Uint8Array, settings: Settings, /** weitere Vorlagen für `build` */ others: Record<string, Uint8Array> = {}): Promise<{ file: Uint8Array; report: Report }> {
  const started = performance.now(), s = checkSettings(settings), template = await templateOf(s);
  let soup: Soup = await readGlb(glb); const source = soup.material.length;
  if (s.crop) soup = pickFaces(soup, Uint32Array.from(cropFaces(soup.position, s.crop)));
  if (s.row) soup = pickFaces(soup, Uint32Array.from(levelFaces(soup.position, s.row, s.facing, s.up)));
  if (s.piece) soup = pickFaces(soup, Uint32Array.from(pieceFaces(soup.position, s.piece, s.facing, s.up)));
  if (s.level) soup = pickFaces(soup, Uint32Array.from(levelFaces(soup.position, s.level, s.facing, s.up)));
  if (s.window) soup = pickFaces(soup, Uint32Array.from(windowFaces(soup.position, s.window, s.facing, s.up)));
  if (s.build) soup = await assemble(soup, s, others); else align(soup.position, s, template, soup.skeleton?.pos);
  if (s.skeleton?.turn) turnBones(soup, s.skeleton.turn, s.skeleton.turnAbove);
  if (s.drop) soup = trimmed(soup, s.drop);
  for (const move of s.shift ?? []) shift(soup.position, move);
  if (s.least) soup = pickFaces(soup, Uint32Array.from(largestFaces(soup.position, s.least)));
  if (s.squash) for (const list of [soup.position, soup.skeleton?.pos ?? []]) squash(list, s.squash);
  if (s.twin !== undefined) soup = twinned(soup, s.twin);
  if (s.stretch) stretch(soup.position, s.stretch);
  else if (s.kind === 'prop' && !s.build) { // Die Stoßkörper der Karte bleiben: Die Grundfläche richtet sich, soweit es die Form verträgt, nach dem bisherigen Modell
    const had = boxOf(template.geometry.getAttribute('position').array), has = boxOf(soup.position), by = (k: number) => Math.min(WIDER, Math.max(1 / WIDER, (had.max[k]! - had.min[k]!) / (has.max[k]! - has.min[k]!)));
    stretch(soup.position, [by(0), 1, by(2)]);
  }
  if (s.sleeve) soup = pickFaces(soup, sleeve(soup.position, s.sleeve));
  for (const g of s.grow ?? []) enlarge(soup.position, g);
  if (s.panel) soup = tabled(soup, s.panel);
  if (s.slim) slim(soup.position, s.slim);
  // Farbkanten der Textur brauchen Punkte: Große Dreiecke mit mehreren Farben werden geteilt
  const { min, max } = boxOf(soup.position), tall = Math.max(...max.map((v, k) => v - min[k]!)); soup = refine(soup, mixed, tall * 0.012);
  const joint = template.figure?.rig.names.indexOf('head') ?? -1, upright = joint >= 0 && template.figure!.rig.names.includes('armL'), faceFrom = upright ? template.figure!.rig.pos[joint * 3 + 1]! : Infinity;
  // Mund und Lidstriche sind nur wenige Millimeter breit
  if (upright && s.skin) soup = refine(soup, (q, f) => q.position[f * 9 + 1]! > faceFrom && subtle(q, f), tall * 0.0018, 3);
  if (s.mouth) { const m = s.mouth = mouthAt(s.mouth, soup.position, min[1]!, max[1]!), touches = (q: Soup, f: number) => [0, 1, 2].some((c) => onMouth(m, q.position[f * 9 + c * 3]!, q.position[f * 9 + c * 3 + 1]!, 0.008)); soup = refine(soup, touches, (m.height ?? 0.009) * 0.35, 4); }
  const { keep, ...mesh } = weld(soup.position, tall * 2e-5), kept: Soup = pickFaces(soup, keep);
  const painted = paint(kept, mesh, s, faceFrom), partOf = s.parts && template.figure ? separate(mesh, s.parts, template.figure.rig, painted) : null, laid = mesh.P.slice(); let figure = template.figure, skeleton: SkeletonReport | undefined, fit: Fit | null = null;
  // Figuren an das vorhandene Skelett binden und in dessen Ruhehaltung bringen
  let bound: (Weights & { solid?: Solid }) | null = null, thick = new Map<number, number>();
  if (figure) {
    const g = template.geometry, old = { position: g.getAttribute('position').array, index: ownSides(g, figure.rig), weight: wide(g).getAttribute('skinWeight').array, count: g.getAttribute('position').count, faces: g.index!.array.slice(0, g.userData.body as number) };
    const cell = Math.max(0.018, tall / 120), bones = bonesOf(figure.rig, old, [...template.own, ...(s.without ?? [])], figure.tip); thick = new Map(bones.map((b) => [b.id, b.r]));
    const { rig } = figure, partsAt = (joints: readonly Joint[] | null) => looseParts(mesh, posedOld(old, joints), rig.names), partsWhole = (joints: readonly Joint[] | null) => wholePieces(mesh, partsAt(joints));
    if (kept.skeleton && s.skeleton?.use !== false) {
      const taken = takeOver(mesh, kept, s, template, old, bones, (joints) => boneRules(mesh, painted, s, bones, partsWhole(joints)), cell);
      ({ bound, report: skeleton } = taken); fit = taken.fitted.fit; figure = { ...figure, rig: taken.rig };
    } else {
      const pose = poseOf(rig, s.pose), posed = pose.joints ? bones.map((b) => { const j = pose.joints![b.id]!, end = b.b.map((v, k) => v - rig.pos[b.id * 3 + k]!); return { ...b, a: j.posed.toArray() as Vec3, b: j.posed.clone().add(j.rest.clone().fromArray(end).applyQuaternion(j.turn)).toArray() as Vec3 }; }) : bones;
      bound = bind(mesh, rig, posed, boneRules(mesh, painted, s, bones, partsAt(pose.joints)).allowed, cell); toRest(mesh.P, bound, pose.joints);
      if (partOf) bindParts(mesh, bound, partOf, s.parts!, rig);
    }
  }
  if (figure && bound && figure.rig.kind !== 'quad' && !partOf) unstick(mesh, painted, bound, figure.rig);
  if (s.shape) { if (!figure || !bound) throw new Error('`shape` gibt es nur für Figuren'); reshape(mesh.P, bound, figure.rig, fit, s.shape); }
  const glows = (l: number) => (painted.looks[l]!.glow ?? 0) > 0, dense: Stage = { T: mesh.T, label: painted.label }, size = Math.max(...boxOf(mesh.P).max.map((v, k) => v - boxOf(mesh.P).min[k]!));
  // Kopf und Gesicht vertragen weniger Vereinfachung als der übrige Körper
  const head = figure && bound ? new Set(figure.rig.names.flatMap((n, i) => (n === 'head' || n === 'k_head' ? [i] : []))) : null, weights = bound, fine = (v: number) => (head && weights && head.has(weights.index[v * 4]!) ? HEAD_DETAIL : 0);
  const legs = figure && bound && figure.rig.kind !== 'quad' ? ['legL', 'shinL', 'legR', 'shinR'].flatMap((b) => (figure!.rig.has(b) ? [figure!.rig.id(b)] : [])) : [];
  const bend = { width: legs.length, of: (v: number) => legs.map((b) => [0, 1, 2, 3].reduce((sum, k) => sum + (weights!.index[v * 4 + k] === b ? weights!.weight[v * 4 + k]! : 0), 0)) };
  let stages = await stagesOf(mesh, dense, painted.looks.map((l) => toLab(l.c)), { triangles: s.triangles ?? template.triangles, exact: size * 0.0006, least: template.least, ...(s.kind === 'prop' ? { calm: [size * size * 0.001, size * size * 0.012] as [number, number] } : {}) }, glows, { fine, bend, kept: (l) => !!s.areas?.[painted.looks[l]!.area]?.keep });
  if (figure) stages = [withoutSplinters(mesh, dense, stages[0]), withoutSplinters(mesh, dense, stages[1]), withoutSplinters(mesh, dense, stages[2])];
  const solid = bound?.solid && !s.pose && !s.shape ? bound.solid : new Solid(mesh, Math.max(figure ? 0.018 : 0.006, size / 120));
  // Bäume: Restfarben ohne Stoff zählen mit, wenn das Stück überwiegend aus Holz, Rinde oder Laub besteht
  const grown = (l: number) => /^(bark|wood|leaf)/.test(painted.looks[l]!.stuff ?? ''), tree = s.kind === 'prop' && stages[0].label.filter(grown).length > stages[0].label.length / 2;
  if (tree) { const woody = (l: number) => grown(l) || (!painted.looks[l]!.stuff && !glows(l)); stages = [withoutLooseTwigs(mesh, stages[0], woody), withoutLooseTwigs(mesh, stages[1], woody), withoutLooseTwigs(mesh, stages[2], woody)]; }
  if (s.fringe) { const leafed = addFringe(mesh, stages, (l) => /^leaf/.test(painted.looks[l]!.stuff ?? ''), s.fringe); mesh.P = leafed.mesh.P; stages = leafed.stages; }
  const plain = finishMesh(mesh, stages, painted.looks, s, figure ? { ...template, figure } : template, weights, solid, thick, fit), file = encodeModel(plain);
  const used = plain.head.bones ?? [], count = (l: Uint32Array) => l.length / 3;
  return { file, report: { bytes: file.length, points: decodeModel(file.slice().buffer).n, triangles: [count(plain.near), count(plain.mid), count(plain.far)], source, colors: painted.looks.map((l) => hex(l.c)), texture: painted.texture.map(hex), bones: used, ...(skeleton ? { skeleton } : {}), strays: figure ? strays(mesh, stages[0], laid) : [], seconds: (performance.now() - started) / 1000 } };
}
const hex = (c: readonly number[]) => '#' + c.map((x) => Math.round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055)).toString(16).padStart(2, '0')).join('');
/** Nur die Dreiecke `keep` der Vorlage */
export function pickFaces(s: Soup, keep: Uint32Array): Soup {
  return { ...s, position: pickCorners(s.position, keep, 3), uv: pickCorners(s.uv, keep, 2), tone: pickCorners(s.tone, keep, 3), material: Uint16Array.from(keep, (f) => s.material[f]!), ...(s.skin ? { skin: { index: pickCorners(s.skin.index, keep, SLOTS), weight: pickCorners(s.skin.weight, keep, SLOTS) } } : {}) };
}
/**
 * In der Vorlage klebt manchmal eine Hand am Rock oder am Gürtel. Bewegt sich der Arm, zögen sich dort lange Fäden: Flächen, die an Unterarm und Becken zugleich hängen, fallen weg.
 */
export function unstick(mesh: Mesh, painted: Pick<Painted, 'label'>, w: Weights, rig: Rig): void {
  const set = (...names: string[]) => new Set(names.filter((n) => rig.has(n)).map((n) => rig.id(n))), low = set('hips', 'legL', 'legR', 'shinL', 'shinR'), arms = [set('foreL', 'handL'), set('foreR', 'handR')];
  const share = (f: number, bones: Set<number>) => { let sum = 0; for (let c = 0; c < 3; c++) for (let k = 0; k < 4; k++) { const at = mesh.T[f * 3 + c]! * 4 + k; if (bones.has(w.index[at]!)) sum += w.weight[at]!; } return sum / 3; };
  const { T } = mesh, { label } = painted, faces = Uint32Array.from(label.keys()).filter((f) => !(share(f, low) > 0.2 && arms.some((arm) => share(f, arm) > 0.2)));
  if (faces.length === label.length) return;
  mesh.T = Uint32Array.from({ length: faces.length * 3 }, (_, i) => T[faces[(i / 3) | 0]! * 3 + (i % 3)]!);
  painted.label = Uint16Array.from(faces, (f) => label[f]!);
}
/** Vorlage ohne die Dreiecke, deren Mitte in einem der Kästen liegt */
export function trimmed(s: Soup, boxes: readonly [Vec3, Vec3][]): Soup {
  const middle = (f: number, k: number) => (s.position[f * 9 + k]! + s.position[f * 9 + 3 + k]! + s.position[f * 9 + 6 + k]!) / 3;
  const inside = (f: number) => boxes.some(([low, high]) => [0, 1, 2].every((k) => middle(f, k) >= low[k]! && middle(f, k) <= high[k]!));
  return pickFaces(s, Uint32Array.from(s.material.keys()).filter((f) => !inside(f)));
}
/** Vergrößert die Punkte in einem Kasten um einen festen Punkt */
function enlarge(P: Float64Array, { box: [low, high], scale, at }: NonNullable<Settings['grow']>[number]) {
  const by = typeof scale === 'number' ? [scale, scale, scale] : scale;
  for (let i = 0; i < P.length; i += 3) if ([0, 1, 2].every((k) => P[i + k]! >= low[k]! && P[i + k]! <= high[k]!)) for (let k = 0; k < 3; k++) P[i + k] = at[k]! + (P[i + k]! - at[k]!) * by[k]!;
}
/** So weit (m) endet der Stein hinter der Schautafel */
const TABLE = 0.004, /** und so weit (m) ringsum glättet sie ihn */ RIM = 0.16;
/** Platz für die Schautafel, die das Spiel vorn und hinten einsetzt: Was in ihrem Feld liegt, fällt weg oder weicht hinter sie */
function tabled(s: Soup, { x, y, z, slope }: Panel): Soup {
  const P = s.position, plane = (h: number) => z - slope * h, inside = (i: number) => P[i]! > x[0] && P[i]! < x[1] && P[i + 1]! > y[0] && P[i + 1]! < y[1] && Math.abs(P[i + 2]!) > plane(P[i + 1]!) * 0.4;
  const kept = Uint32Array.from(s.material.keys()).filter((f) => ![0, 3, 6].every((c) => inside(f * 9 + c)));
  // Rund um das Feld steht nichts über: Reste erzeugter Zeichen ragten sonst als Dornen heraus
  const near = (i: number) => P[i]! > x[0] - RIM && P[i]! < x[1] + RIM && P[i + 1]! > y[0] - RIM && P[i + 1]! < y[1] + RIM;
  for (let i = 0; i < P.length; i += 3) if (near(i)) { const most = plane(P[i + 1]!) - TABLE; if (inside(i) || Math.abs(P[i + 2]!) > most) P[i + 2] = Math.sign(P[i + 2]!) * most; }
  return pickFaces(s, kept);
}
/** Vorderseite (z über `depth`), an der Ebene glatt abgeschnitten, und ihr Spiegelbild dahinter; die Schnittebene kommt auf die Null */
function twinned(s: Soup, depth: number): Soup {
  type Corner = number[]; // Lage, Bildlage, Farbfaktor
  const corner = (i: number): Corner => [...s.position.subarray(i * 3, i * 3 + 3), ...s.uv.subarray(i * 2, i * 2 + 2), ...s.tone.subarray(i * 3, i * 3 + 3)];
  const before = (a: Corner, b: Corner) => a[0]! - b[0]! || a[1]! - b[1]! || a[2]! - b[2]!;
  // Beide Nachbarn einer Kante rechnen von derselben Seite aus und treffen sich im selben Punkt
  const cut = (a: Corner, b: Corner): Corner => { const [p, q] = before(a, b) < 0 ? [a, b] : [b, a], t = (depth - p[2]!) / (q[2]! - p[2]!), out = p.map((v, k) => v + (q[k]! - v) * t); out[2] = depth; return out; };
  const position: number[] = [], uv: number[] = [], tone: number[] = [], material: number[] = [];
  const put = (c: Corner, z: number) => { position.push(c[0]!, c[1]!, z); uv.push(c[3]!, c[4]!); tone.push(c[5]!, c[6]!, c[7]!); };
  for (let f = 0; f < s.material.length; f++) {
    const tri = [corner(f * 3), corner(f * 3 + 1), corner(f * 3 + 2)], shape: Corner[] = [];
    tri.forEach((a, k) => { const b = tri[(k + 1) % 3]!, inA = a[2]! > depth, inB = b[2]! > depth; if (inA) shape.push(a); if (inA !== inB) shape.push(cut(a, b)); });
    for (let k = 1; k + 1 < shape.length; k++) {
      const [a, b, c] = [shape[0]!, shape[k]!, shape[k + 1]!];
      for (const q of [a, b, c]) put(q, q[2]! - depth);
      for (const q of [a, c, b]) put(q, depth - q[2]!); // andersherum, damit auch das Spiegelbild nach außen zeigt
      material.push(s.material[f]!, s.material[f]!);
    }
  }
  return { ...s, position: Float64Array.from(position), uv: Float32Array.from(uv), tone: Float32Array.from(tone), material: Uint16Array.from(material) };
}
/** Werte je Ecke der Dreiecke `keep` */
function pickCorners<T extends Float64Array | Float32Array | Uint16Array>(list: T, keep: Uint32Array, size: number): T {
  const step = size * 3, out = new (list.constructor as new (n: number) => T)(keep.length * step); keep.forEach((f, i) => out.set(list.subarray(f * step, (f + 1) * step), i * step)); return out;
}
/** Knochen des bisherigen Modells, Beine auf ihrer eigenen Seite */
function ownSides(g: BufferGeometry, rig: Rig): ArrayLike<number> {
  const index = g.getAttribute('skinIndex').array, at = g.getAttribute('position'); if (rig.kind !== 'quad') return index;
  return Uint8Array.from(index, (b, i) => rig.id(onItsSide(rig.names[b]!, at.getX((i / 4) | 0))));
}
/** Punkte des bisherigen Modells in der Haltung der GLB, jeder mit seinem Hauptknochen bewegt */
function posedOld(old: Skinned, joints: readonly Joint[] | null): Skinned {
  if (!joints) return old;
  const position = new Float64Array(old.count * 3), v = new Vector3();
  for (let i = 0; i < old.count; i++) { const j = joints[old.index[i * 4]!]!; v.fromArray(old.position, i * 3).sub(j.old ?? j.rest).multiplyScalar(j.size ?? 1); v.addScaledVector(j.along, v.dot(j.along) * ((j.grow ?? 1) - 1)).applyQuaternion(j.turn).add(j.posed).toArray(position, i * 3); }
  return { ...old, position };
}
/** Knochen, an die ein Punkt laut Angaben darf: Es zählt der Bereich eines anliegenden Dreiecks */
function boneRules(mesh: Mesh, p: ReturnType<typeof paint>, s: Settings, bones: { id: number; name: string }[], parts: Int32Array): { allowed: (v: number) => readonly number[] | null; /** verlangt ein Bereich diese Knochen? */ asked: (v: number) => boolean } {
  const lists = (s.areas ?? []).map((a, i) => { if (!a.bones) return null; const l = bones.filter((b) => a.bones!.some((q) => matches(q, b.name))).map((b) => b.id); if (!l.length) throw new Error(`Bereich ${i + 1}: Knochen ${a.bones.join(', ')} gibt es nicht`); return l; });
  const of = new Int32Array(mesh.P.length / 3).fill(-1); mesh.T.forEach((v, i) => { const a = p.looks[p.label[(i / 3) | 0]!]!.area; if (a >= 0 && lists[a]) of[v] = a; });
  // Waffen und bewegte Teile greifen nur, wo das bisherige Modell sie hat oder ein Bereich sie nennt
  const firm = bones.filter((b) => !loose(b.name) && !held(b.name)).map((b) => b.id), single = new Map(bones.map((b) => [b.id, [b.id]]));
  return { allowed: (v) => (of[v]! >= 0 ? lists[of[v]!]! : single.get(parts[v]!) ?? firm), asked: (v) => of[v]! >= 0 };
}

/** Richtungen, die sich um weniger als 30° unterscheiden, teilen sich einen Punkt */
const SAME = Math.cos((30 * Math.PI) / 180);
/** Setzt die Punkte zusammen: getrennt, wo Farbe, Feld der Schraffur oder eine Kante wechselt */
function finishMesh(mesh: Mesh, [near, mid, far]: [Stage, Stage, Stage], looks: Painted['looks'], s: Settings, t: Template, w: Weights | null, solid: Solid, thick: Map<number, number>, fit: Fit | null) {
  const figure = t.figure, body: Mesh = { P: mesh.P, T: near.T }, N = faceNormals(body), hatching = figure && w ? figureHatching(body, figure.rig, Int32Array.from({ length: mesh.P.length / 3 }, (_, v) => w.index[v * 4]!), (id) => thick.get(id) ?? 0) : boxHatching(body);
  const crease = Math.cos(((s.crease ?? (figure ? 55 : 40)) * Math.PI) / 180), around: number[][] = Array.from({ length: mesh.P.length / 3 }, () => []); near.T.forEach((v, i) => around[v]!.push((i / 3) | 0));
  /** Richtung an einer Ecke: alle Flächen dieses Punkts, die nicht zu stark abknicken */
  const cornerNormal = (v: number, n: Vec3, faces: number[]): Vec3 => { const l = Math.hypot(...n) || 1, sum: Vec3 = [0, 0, 0]; for (const f of faces) { const m: Vec3 = [N[f * 3]!, N[f * 3 + 1]!, N[f * 3 + 2]!], k = Math.hypot(...m); if (k && (m[0] * n[0] + m[1] * n[1] + m[2] * n[2]) / (k * l) >= crease) for (let e = 0; e < 3; e++) sum[e]! += m[e]!; } const q = Math.hypot(...sum); return (q ? sum.map((e) => e / q) : n.map((e) => e / l)) as Vec3; };
  const position: number[] = [], normal: number[] = [], look: number[] = [], point: number[] = [], shared = new Map<number, number[]>(), styles: Look[] = [], skins = new Set<number>(), styleOf = new Map<string, number>();
  const style = (label: number, chart: number, back: boolean) => { const { area: _, bare, ...l } = looks[label]!, full: Look = { ...l, chart, ...(back ? { back } : {}), ...(s.kind === 'prop' ? {} : { angle: l.angle ?? hatching.charts[chart]!.angle }) }, key = JSON.stringify(full); let i = styleOf.get(key); if (i === undefined) { styleOf.set(key, (i = styles.length)); styles.push(full); if (bare) skins.add(i); } return i; };
  const place = (v: number): Vec3 => [mesh.P[v * 3]!, mesh.P[v * 3 + 1]!, mesh.P[v * 3 + 2]!];
  const add = (v: number, st: number, n: Vec3) => {
    const key = v * 65536 + st, l = shared.get(key) ?? [];
    for (const i of l) if (normal[i * 3]! * n[0] + normal[i * 3 + 1]! * n[1] + normal[i * 3 + 2]! * n[2] > SAME) return i;
    const i = point.length; point.push(v); position.push(...place(v)); normal.push(...n); look.push(st); shared.set(key, [...l, i]);
    return i;
  };
  /** Felder, die ein Punkt in dieser Farbe an der nahen Stufe hat */
  const chartsAt = new Map<number, Set<number>>(), nearList = new Uint32Array(near.T.length);
  for (let f = 0; f < near.T.length / 3; f++) {
    const tri = [near.T[f * 3]!, near.T[f * 3 + 1]!, near.T[f * 3 + 2]!], chart = hatching.of[f]!, st = style(near.label[f]!, chart, hatching.back(chart, tri.map(place))), n: Vec3 = [N[f * 3]!, N[f * 3 + 1]!, N[f * 3 + 2]!];
    tri.forEach((v, e) => {
      nearList[f * 3 + e] = add(v, st, cornerNormal(v, n, around[v]!));
      const key = v * 65536 + near.label[f]!, l = chartsAt.get(key); if (l) l.add(chart); else chartsAt.set(key, new Set([chart]));
    });
  }
  /** Gröbere Stufen nehmen die Punkte der nahen, wo Farbe und Feld passen, und davon den mit der ähnlichsten Richtung */
  const coarse = (g: Stage) => {
    const m: Mesh = { P: mesh.P, T: g.T }, M = faceNormals(m), out = new Uint32Array(g.T.length), PN = pointNormals(m, M);
    for (let f = 0; f < g.T.length / 3; f++) {
      const tri = [g.T[f * 3]!, g.T[f * 3 + 1]!, g.T[f * 3 + 2]!], label = g.label[f]!, votes = new Map<number, number>();
      for (const v of tri) for (const c of chartsAt.get(v * 65536 + label) ?? []) votes.set(c, (votes.get(c) ?? 0) + 1);
      const chart = [...votes].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] ?? 0, st = style(label, chart, hatching.back(chart, tri.map(place))), n: Vec3 = [M[f * 3]!, M[f * 3 + 1]!, M[f * 3 + 2]!], l = Math.hypot(...n) || 1;
      tri.forEach((v, e) => {
        let best = -1, high = 0.1; for (const i of shared.get(v * 65536 + st) ?? []) { const d = (normal[i * 3]! * n[0] + normal[i * 3 + 1]! * n[1] + normal[i * 3 + 2]! * n[2]) / l; if (d > high) { high = d; best = i; } }
        if (best < 0) { const p: Vec3 = [PN[v * 3]!, PN[v * 3 + 1]!, PN[v * 3 + 2]!], ok = (p[0] * n[0] + p[1] * n[1] + p[2] * n[2]) / l > 0.35; best = add(v, st, ok ? p : (n.map((x) => x / l) as Vec3)); }
        out[f * 3 + e] = best;
      });
    }
    return out;
  };
  const midList = coarse(mid), farList = coarse(far), count = point.length; 
  const P = Float64Array.from(position), Nf = Float32Array.from(normal), PN = pointNormals(body), radius = Float64Array.from({ length: count }, (_, i) => { const v = point[i]!; return solid.radius(place(v), [PN[v * 3]!, PN[v * 3 + 1]!, PN[v * 3 + 2]!]); });
  // Verdeckung wie beim Backen der Baukasten-Modelle
  const shade = new Float32Array(count).fill(1), on = Uint8Array.from({ length: count }, (_, i) => (styles[look[i]!]!.glow ? 0 : 1)), amount = figure ? 0.85 : s.kind === 'prop' ? 0.6 : 0;
  if (amount) finishSteps(occlusionSteps(P, Int32Array.from(nearList), Float32Array.from(position), Nf, on, 0.4, 1, shade));
  const lum = (c: readonly number[]) => 0.3 * c[0]! + 0.6 * c[1]! + 0.1 * c[2]!, tone = Float64Array.from({ length: count }, (_, i) => (1 - (skins.has(look[i]!) ? SKIN_SHADE : amount) * (1 - shade[i]!)) * (s.kind === 'prop' ? 0.84 + Math.min(0.3, Math.sqrt(lum(styles[look[i]!]!.c)) * 0.36) : 1));
  // Je Ort eine Helligkeit: die seiner hellsten Seite, sonst dunkelte die Unterseite einer Platte deren Oberseite ab
  const lightest = new Map<number, number>(); point.forEach((v, i) => lightest.set(v, Math.max(lightest.get(v) ?? 0, tone[i]!))); point.forEach((v, i) => { tone[i] = lightest.get(v)!; });
  const ids = w ? [...new Set(point.flatMap((v) => [0, 1, 2, 3].filter((k) => w.weight[v * 4 + k]! > 0).map((k) => w.index[v * 4 + k]!)))].sort((a, b) => a - b) : [], slot = new Map(ids.map((id, i) => [id, i]));
  return {
    head: { kind: s.kind, looks: styles, crease: Math.round(crease * 1e4) / 1e4, charts: hatching.charts, ...(figure ? { bones: ids.map((id) => figure.rig.names[id]!), rest: ids.flatMap((id) => [0, 1, 2].map((k) => figure.rig.pos[id * 3 + k]!)) } : {}), ...(fit ? { fit } : {}), ...(s.flames ? { flames: s.flames } : {}), ...(s.keep ? { keep: s.keep } : {}), ...(s.light ? { light: s.light } : {}), ...(s.snow ? { snow: s.snow } : {}), ...(s.live ? { live: s.live } : {}), ...(s.motions ? { motions: s.motions } : {}), ...(s.panel ? { panel: s.panel } : {}) },
    place: point, position: P, look: Uint16Array.from(look), shade: tone, thick: radius, near: nearList, mid: midList, far: farList,
    ...(w ? { skinIndex: Uint8Array.from(point.flatMap((v) => [0, 1, 2, 3].map((k) => slot.get(w.index[v * 4 + k]!) ?? 0))), skinWeight: Float32Array.from(point.flatMap((v) => [0, 1, 2, 3].map((k) => w.weight[v * 4 + k]!))) } : {}),
  };
}
