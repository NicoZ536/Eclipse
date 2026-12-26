/**
 * Haut der beiden Kater: ein fertiges Netz in Ruhelage (cats_mesh_*.ts) mit Knochengewichten. Gespeichert ist die linke Hälfte, die rechte entsteht als Spiegelbild; die Zeichnung im Fell (cats_coat.ts) ist je Seite verschieden.
 * Aus demselben Netz kommen das Gerüst des Katers (Gelenke, Beinlängen, Schwanzkurve) und die Maße für Augen, Maul und Schnurrhaare.
 */
import type { V3 } from '../core/rig';
import type { Paint, Sculpt, Skin } from '../core/sculpt';
import type { Row } from './cats_rows';
import type { CatPose } from './cats_mood';

export interface CatMesh {
  /** Knochennamen, durch Leerzeichen getrennt; Gelenke in Metern, Beine je linke Seite [Wurzel, Mitte, Gelenk über dem Fuß, Ballen], Schwanz von der Wurzel zur Spitze */ names: string; joints: Record<string, readonly number[]>; front: readonly (readonly number[])[]; back: readonly (readonly number[])[]; tail: readonly (readonly number[])[];
  /** linker Augapfel; Lippenrand von der Mitte zum Mundwinkel; Ohr: innere Ecke, äußere Ecke, Spitze */ eye: { m: readonly number[]; r: number }; lip: readonly (readonly number[])[]; ear: readonly (readonly number[])[];
  /** Ecke des Kastens, Stufe der gerundeten Koordinaten, Punktzahl, Länge der Flächenlisten nah und fern */ lo: readonly number[]; step: number; points: number; near: number; far: number; /** gepackt, siehe `unpacker` */ data: string;
}
/** Was ein Punkt ist */ export const FUR = 0, LID = 1, GUM = 2, MOUTH = 3, EAR = 4;
export interface HalfSkin { n: number; at: Float32Array; normal: Float32Array; mark: Uint8Array; /** je Punkt drei Knochen und Gewichte */ bone: Uint8Array; weight: Uint8Array; near: Uint32Array; far: Uint32Array }

const signed = (z: number) => (z & 1 ? -((z + 1) >> 1) : z >> 1);
/**
 * Zahlen auspacken: ein Bereichskodierer, der für jedes Bit mitlernt, wie wahrscheinlich es ist. Jede Art von Zahl hat ihre eigene Tabelle (`kind`), denn Orte, Knochen und Schritte sind verschieden verteilt.
 * Eine Zahl besteht aus ihrer Stellenzahl und den Stellen unter der höchsten. Damit braucht ein Kater rund 30 statt 104 kB.
 */
function unpacker(data: string): (kind: number) => number {
  const raw = Uint8Array.from(atob(data), (c) => c.charCodeAt(0)), odds = new Uint16Array(KINDS * 512).fill(1024); let at = 0, range = 0xffffffff, code = 0; for (let i = 0; i < 4; i++) code = code * 256 + raw[at++]!;
  const bit = (slot: number): number => {
    const p = odds[slot]!, bound = (range >>> 11) * p, one = code >= bound;
    if (one) { code -= bound; range -= bound; odds[slot] = p - (p >> 4); } else { range = bound; odds[slot] = p + ((2048 - p) >> 4); }
    while (range < 0x1000000) { range *= 256; code = code * 256 + (raw[at++] ?? 0); }
    return one ? 1 : 0;
  };
  return (kind) => {
    const base = kind * 512; let k = 1; for (let i = 0; i < 5; i++) k = 2 * k + bit(base + k);
    const digits = k - 32; if (!digits) return 0; let v = 1; for (let i = digits - 2; i >= 0; i--) v = 2 * v + bit(base + 32 + digits * 16 + i); return v;
  };
}
/** Arten von Zahlen: Schritte und Verweise je Fassung (`NEAR`, `FAR`), Ort je Achse, Art und Knochen, Gewichte bei gleichen und bei anderen Knochen, Punktnummern der Fernfassung */
const NEAR = 0, FAR = 8, PLACE = 16, BONE = 20, OTHER = 24, SAME = 26, POINT = 28, KINDS = 29;
/** Schritt beim Wandern über das Netz: ein neuer Punkt, hier geht es nicht weiter, ein neues Stück beginnt, ein bekannter Punkt, Ende */
const NEW = 0, STOP = 1, START = 2, KNOWN = 3, END = 4;
/**
 * Dreiecke auspacken. Gespeichert ist eine Wanderung von Dreieck zu Dreieck über gemeinsame Kanten: Jeder Schritt nennt nur die dritte Ecke, entweder einen neuen Punkt oder wie weit ein bekannter zurückliegt.
 * `fresh` liest einen neuen Punkt; mitgegeben sind die Kante und die Ecke gegenüber (−1, wo es sie noch nicht gibt), aus denen er sich schätzen lässt.
 */
function unfold(next: (kind: number) => number, base: number, count: number, fresh: (u: number, v: number, opposite: number) => number): Uint32Array {
  const faces = new Uint32Array(count), seen: number[] = [], walked = new Set<number>(), stack: number[] = [], edge = (u: number, v: number) => u * 65536 + v; let size = 0, step = NEW;
  const read = () => (step = next(base + step)), face = (a: number, b: number, c: number) => { faces[size++] = a; faces[size++] = b; faces[size++] = c; walked.add(edge(a, b)).add(edge(b, c)).add(edge(c, a)); };
  const corner = (u: number, v: number, opposite: number): number => {
    read(); if (step === STOP) return -1; if (step === KNOWN) return seen[seen.length - next(base + 5)]!;
    if (step !== NEW) throw new Error('Katernetz beschädigt'); const p = fresh(u, v, opposite); seen.push(p); return p;
  };
  while (read() === START && size < count) {
    const a = corner(-1, -1, -1), b = corner(-1, a, -1), c = corner(a, b, -1); face(a, b, c); stack.push(b, a, c, c, b, a, a, c, b);
    while (stack.length) {
      const opposite = stack.pop()!, v = stack.pop()!, u = stack.pop()!; if (walked.has(edge(u, v))) continue;
      const w = corner(u, v, opposite); if (w >= 0) { face(u, v, w); stack.push(w, v, u, u, w, v); }
    }
  }
  if (step !== END || size !== count) throw new Error('Katernetz beschädigt'); return faces;
}

const known = new WeakMap<CatMesh, HalfSkin>();
/** Netz auspacken; das geschieht je Kater einmal */
export function halfSkin(m: CatMesh): HalfSkin {
  const old = known.get(m); if (old) return old;
  const next = unpacker(m.data), n = m.points, at = new Float32Array(n * 3), grid = new Int32Array(n * 3), mark = new Uint8Array(n), bone = new Uint8Array(n * 3), weight = new Uint8Array(n * 3); let count = 0;
  const near = unfold(next, NEAR, m.near, (u, v, opposite) => {
    const i = count++;
    // Ort: Abstand zu der Stelle, an der die vierte Ecke eines Parallelogramms läge
    for (let k = 0; k < 3; k++) { const guess = v < 0 ? 0 : opposite < 0 ? grid[v * 3 + k]! : grid[u * 3 + k]! + grid[v * 3 + k]! - grid[opposite * 3 + k]!, g = guess + signed(next(PLACE + k)); grid[i * 3 + k] = g; at[i * 3 + k] = m.lo[k]! + g * m.step; }
    // Art und Knochen: 0 = wie beim Nachbarn; Gewichte als Unterschied zu ihm
    const kind = next(BONE); mark[i] = kind ? kind - 1 : mark[v]!; let same = true;
    for (let k = 0; k < 3; k++) { const b = next(BONE + 1 + k); if (b) same = false; bone[i * 3 + k] = b ? b - 1 : bone[v * 3 + k]!; }
    for (let k = 0; k < 2; k++) weight[i * 3 + k] = (v < 0 ? 0 : weight[v * 3 + k]!) + signed(next((same ? SAME : OTHER) + k));
    weight[i * 3 + 2] = Math.max(0, 255 - weight[i * 3]! - weight[i * 3 + 1]!); return i;
  });
  const far = unfold(next, FAR, m.far, (_u, v) => Math.max(0, v) + signed(next(POINT))); if (count !== n) throw new Error('Katernetz beschädigt');
  const out: HalfSkin = { n, at, normal: normals(at, near, n), mark, bone, weight, near, far }; known.set(m, out); return out;
}
function normals(at: Float32Array, faces: Uint32Array, n: number): Float32Array {
  const out = new Float32Array(n * 3);
  for (let t = 0; t < faces.length; t += 3) {
    const a = faces[t]! * 3, b = faces[t + 1]! * 3, c = faces[t + 2]! * 3, ux = at[b]! - at[a]!, uy = at[b + 1]! - at[a + 1]!, uz = at[b + 2]! - at[a + 2]!, vx = at[c]! - at[a]!, vy = at[c + 1]! - at[a + 1]!, vz = at[c + 2]! - at[a + 2]!, x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const i of [a, b, c]) { out[i] = out[i]! + x; out[i + 1] = out[i + 1]! + y; out[i + 2] = out[i + 2]! + z; }
  }
  for (let i = 0; i < n * 3; i += 3) { if (at[i] === 0) out[i] = 0; /* auf der Naht zeigt sie weder nach links noch nach rechts */ const l = Math.hypot(out[i]!, out[i + 1]!, out[i + 2]!) || 1; out[i] = out[i]! / l; out[i + 1] = out[i + 1]! / l; out[i + 2] = out[i + 2]! / l; }
  return out;
}

const far = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export interface CatLeg { root: V3; mid: V3; ankle: V3; ball: V3; /** Längen der drei Glieder */ u: number; m: number; f: number }
/** Gerüst eines Katers in Ruhelage (stehend), Meter eines wirklichen Katers; Beine je linke Seite */
export interface CatFrame {
  hips: V3; loin: V3; spine: V3; chest: V3; neck: V3; neck2: V3; head: V3; jaw: V3; blade: V3; /** weicher Bauch, schwingt nach */ belly: V3; front: CatLeg; back: CatLeg;
  /** Schwanz: Gelenke in Ruhelage, mittlere Länge eines Glieds, Halbmesser an jedem Gelenk */ tail: { at: V3[]; len: number; radius: number[] };
  /** linkes Auge: Mitte, Halbmesser, Drehung der Lidspalte nach außen und wie weit die Augäpfel dagegen nach innen stehen, damit beide geradeaus sehen und keiner schielt */ eye: { at: V3; r: number; out: number; verge: number };
  /** Größe des Kopfes gegen das Maß, in dem Putzen und Kratzen beschrieben sind */ reach: number; /** Haltungen (cats_rows.ts) und ihre ausgerechneten Zeilen */ poses: Record<CatPose, Row>; made: Map<string, Float64Array>;
}
/** so viele Glieder hat der Schwanz */ export const TAIL = 12;
/** `splay`: so weit stehen die Pupillen geradeaus nach außen, rad */
export function frameOf(m: CatMesh, poses: Record<CatPose, Row>, splay: number): CatFrame {
  const v = (a: readonly number[]): V3 => [a[0]!, a[1]!, a[2]!], j = (n: string) => v(m.joints[n]!), leg = (l: readonly (readonly number[])[]): CatLeg => { const [root, mid, ankle, ball] = l.map(v) as [V3, V3, V3, V3]; return { root, mid, ankle, ball, u: far(root, mid), m: far(mid, ankle), f: far(ankle, ball) }; };
  const at = m.tail.map(v), s = halfSkin(m), first = m.names.split(' ').indexOf('x_tail0'), sum = new Float64Array(TAIL + 1), count = new Float64Array(TAIL + 1); let len = 0; for (let i = 0; i < TAIL; i++) len += far(at[i]!, at[i + 1]!) / TAIL;
  // Dicke des Schwanzes: mittlerer Abstand der Haut von der Kurve durch seine Gelenke
  for (let i = 0; i < s.n; i++) if (s.bone[i * 3]! >= first && s.bone[i * 3]! < first + TAIL) { const p: V3 = [s.at[i * 3]!, s.at[i * 3 + 1]!, s.at[i * 3 + 2]!]; let best = 1, k = 0; at.forEach((q, a) => { const d = far(p, q); if (d < best) { best = d; k = a; } }); sum[k] = sum[k]! + best; count[k] = count[k]! + 1; }
  const radius = at.map((_, i) => (count[i]! > 3 ? sum[i]! / count[i]! : 0.012)); radius[0] = radius[1] = radius[2]!;
  let ox = 0, oz = 0; for (let i = 0; i < s.n; i++) if (s.mark[i] === LID) { ox += s.at[i * 3]! - m.eye.m[0]!; oz += s.at[i * 3 + 2]! - m.eye.m[2]!; }
  return { hips: j('hips'), loin: j('x_loin'), spine: j('spine'), chest: j('chest'), neck: j('neck'), neck2: j('neck2'), head: j('head'), jaw: j('jaw'), blade: j('x_bladeL'), belly: j('x_belly'), front: leg(m.front), back: leg(m.back), tail: { at, len, radius }, eye: { at: v(m.eye.m), r: m.eye.r, out: Math.atan2(ox, oz), verge: Math.atan2(ox, oz) - splay }, reach: (m.lip[0]![2]! - m.joints.head![2]!) / 0.0712, poses, made: new Map() };
}

/** Fläche des Gesichts in Blickrichtung: z an der Stelle (x, y), x auf der linken Seite */
export function faceAt(m: CatMesh, x: number, y: number): number {
  const s = halfSkin(m), { at, near, mark } = s; let best = m.joints.head![2]!;
  for (let t = 0; t < near.length; t += 3) {
    const i = near[t]!, a = i * 3, b = near[t + 1]! * 3, c = near[t + 2]! * 3; if (mark[i] !== FUR || at[a + 2]! < best - 0.02) continue;
    const x0 = at[a]!, y0 = at[a + 1]!, ux = at[b]! - x0, uy = at[b + 1]! - y0, vx = at[c]! - x0, vy = at[c + 1]! - y0, d = ux * vy - uy * vx; if (d < 1e-12) continue;
    const p = ((x - x0) * vy - (y - y0) * vx) / d, q = (ux * (y - y0) - uy * (x - x0)) / d; if (p < -0.001 || q < -0.001 || p + q > 1.002) continue;
    best = Math.max(best, at[a + 2]! + p * (at[b + 2]! - at[a + 2]!) + q * (at[c + 2]! - at[a + 2]!));
  }
  return best;
}

export interface SkinPoint { p: V3; normal: V3; mark: number }
/** Haut zeichnen: `paint` färbt jeden Punkt, `strand` gibt den Haarstrich [längs, quer, Höhe] */
export function* drawHide(s: Sculpt, m: CatMesh, near: boolean, paint: (q: SkinPoint) => Paint, strand: (p: V3) => V3): Generator<void, void, void> {
  const h = halfSkin(m), names = m.names.split(' '), other = names.map((n) => n.replace(/^(front|back)L/, '$1R').replace(/^(x_\w+)L$/, '$1R')), faces = near ? h.near : h.far, used = new Uint8Array(h.n); for (const i of faces) used[i] = 1;
  const table: (string | number)[][] = [], /* die Gewichte stehen fest; u ist die laufende Nummer des Punkts */ skin: Skin = (_x, _y, _z, u) => table[Math.round(u)]!, part = s.begin({ skin, crease: 180 }), id = [new Int32Array(h.n), new Int32Array(h.n)];
  for (const side of [0, 1] as const) {
    for (let i = 0; i < h.n; i++) {
      if (!used[i]) continue; const seam = h.at[i * 3] === 0; if (side && seam) { id[1]![i] = id[0]![i]!; continue; }
      const f = side ? -1 : 1, p: V3 = [f * h.at[i * 3]!, h.at[i * 3 + 1]!, h.at[i * 3 + 2]!], normal: V3 = [f * h.normal[i * 3]!, h.normal[i * 3 + 1]!, h.normal[i * 3 + 2]!], bones: (string | number)[] = [];
      for (let k = 0; k < 3; k++) { const w = h.weight[i * 3 + k]! / 255, b = h.bone[i * 3 + k]!, l = names[b]!, r = other[b]!; if (w < 0.004) continue; if (seam && l !== r) bones.push(l, w / 2, r, w / 2); else bones.push(side ? r : l, w); }
      id[side]![i] = s.vert(p, paint({ p, normal, mark: h.mark[i]! }), skin, table.push(bones) - 1, 0, 1, strand(p)); if (i % 700 === 699) yield;
    }
    for (let t = 0; t < faces.length; t += 3) { const a = id[side]![faces[t]!]!, b = id[side]![faces[t + 1]!]!, c = id[side]![faces[t + 2]!]!; if (side) s.tri(a, c, b); else s.tri(a, b, c); }
    yield;
  }
  s.end(part);
}
