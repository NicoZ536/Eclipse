/**
 * Fellzeichnung der beiden Kater, Punkt für Punkt in der Ruhelage: 0 = Fellfarbe, 1 = Weiß. Beide Zeichnungen sind nicht spiegelbildlich, das macht die zwei aus.
 * +x ist die linke Seite des Tiers (im Bild rechts, wenn es einen ansieht), Punkte in Metern. Ein Rand läuft über einige Netzpunkte weich aus; die Grafikkarte findet darin die scharfe Kante (figPelt in core/material.ts).
 */
import { noise3 } from '../core/sculpt';

export type Coat = (x: number, y: number, z: number) => number;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** 0 bis 1 über die Breite `e` um den Rand, innen positiv */ const edge = (d: number, e = 0.007) => clamp01(d / e + 0.5);
/** Haarige Kante: Der Rand springt in Büscheln vor und zurück, m */
const jag = (x: number, y: number, z: number, k: number) => ((noise3(x * 95 + 3, y * 60, z * 95) - 0.5) * 1.3 + (noise3(x * 230 + 7, y * 130, z * 230) - 0.5) * 0.7) * k;
/** Stützstellen [a, b] nach a geordnet */
function along(k: readonly (readonly [number, number])[], a: number): number { if (a <= k[0]![0]) return k[0]![1]; for (let i = 1; i < k.length; i++) { const p = k[i - 1]!, q = k[i]!; if (a <= q[0]) return p[1] + ((q[1] - p[1]) * (a - p[0])) / (q[0] - p[0]); } return k[k.length - 1]![1]; }
/** Abstand zum Rand eines Ellipsoids, innen positiv, m */
const blob = (x: number, y: number, z: number, c: readonly [number, number, number], r: readonly [number, number, number]) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2]; return (1 - Math.hypot(a, b, d)) * Math.min(...r); };

// ---------------------------------------------------------------- Kuschel
/** Vereinigung zweier Flächen mit ausgerundeter Kehle über die Breite `k` */
const join = (a: number, b: number, k: number) => { const h = clamp01(0.5 + (0.5 * (a - b)) / k); return b + (a - b) * h + k * h * (1 - h); };
/** Abstand zum Rand eines Keils in der Seitenansicht: von (z0, y0) mit halber Breite `w` spitz nach (z1, y1), innen positiv, m */
function wedge(z: number, y: number, z0: number, y0: number, w: number, z1: number, y1: number): number { const dz = z1 - z0, dy = y1 - y0, l = Math.hypot(dz, dy), t = ((z - z0) * dz + (y - y0) * dy) / (l * l), off = Math.abs((z - z0) * dy - (y - y0) * dz) / l; return Math.min(w * (1 - Math.max(0, t)) - off, (t + 0.35) * l, (1 - t) * l); }
/** Halbe Breite des Latzes nach der Höhe: oben unter dem Kiefer breit, zur Brust hin spitz */
const BIB = [[0.168, 0], [0.18, 0.009], [0.2, 0.0185], [0.22, 0.026], [0.24, 0.031], [0.262, 0.034], [0.29, 0.036]] as const;
/** Schwarzes Gesicht; weiß ist nur das linke Schnurrkissen. Dazu der Latz, der links hinter der Wange spitz hochzieht, ein kleiner Fleck tiefer auf der Brust und die Pfoten */
export const kuschelCoat: Coat = (x, y, z) => {
  const j = jag(x, y, z, 0.0026), leg = y < 0.12;
  if (leg) return z > 0.08 ? edge(0.03 - y + j * 1.4) : z < 0.02 && z > -0.14 && Math.abs(x) > 0.012 ? edge(0.056 - y + j * 2) : 0;
  const pad = Math.min(blob(x, y, z, [0.0128, 0.2985, 0.2475], [0.0145, 0.0106, 0.0185]), x - 0.0028);
  const front = z - along([[0.16, 0.1], [0.2, 0.128], [0.24, 0.142], [0.262, 0.15], [0.29, 0.16]], y), under = along([[0.12, 0.262], [0.17, 0.262], [0.19, 0.27], [0.22, 0.274], [0.24, 0.274]], z) - y, bib = Math.min(along(BIB, y) - Math.abs(x + 0.001), front, under);
  const cheek = Math.abs(x) < 0.012 ? -0.01 : x > 0 ? wedge(z, y, 0.184, 0.258, 0.019, 0.168, 0.316) : wedge(z, y, 0.184, 0.254, 0.016, 0.176, 0.29);
  const spot = blob(x, y, z, [0.002, 0.152, 0.14], [0.009, 0.0072, 0.03]);
  return Math.max(edge(pad + j * 0.35, 0.0045), edge(join(bib, cheek, 0.008) + j), edge(spot + j * 1.4));
};

// ---------------------------------------------------------------- Gizmo
type Outline = readonly (readonly [number, number])[];
/** Abstand zum Rand eines Umrisses, innen positiv */
function within(o: Outline, u: number, v: number): number {
  let near = Infinity, inside = false;
  for (let i = 0, j = o.length - 1; i < o.length; j = i++) {
    const [ax, ay] = o[j]!, [bx, by] = o[i]!, dx = bx - ax, dy = by - ay, t = clamp01(((u - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy || 1)); near = Math.min(near, Math.hypot(u - ax - dx * t, v - ay - dy * t));
    if (ay > v !== by > v && u < ax + (dx * (v - ay)) / dy) inside = !inside;
  }
  return inside ? near : -near;
}
/** Maß der Gesichtskarte: Augenabstand und Augenhöhe, m */ const GAUGE = 0.045, EYES = 0.2935;
/** Gesichtskarte in Augenabständen von der Mitte zwischen den Augen: zur Seite (um die Wange herum weitergezählt) und nach oben */
function chart(x: number, y: number, z: number): [number, number] { return [(x + Math.sign(x) * 0.8 * Math.max(0, 0.2 - z)) / GAUGE, (y - EYES) / GAUGE]; }
/** Büschel, die von der Nase weg strahlen */
const wisp = (u: number, v: number, k: number) => { const a = Math.atan2(v, u), r = Math.hypot(u, v); return (noise3(a * 16 + 5, r * 5, 3) - 0.5) * k + (noise3(a * 41, r * 9, 8) - 0.5) * k * 0.5; };
/**
 * Dunkle Maske, an den Augen ausgemessen. Rechts: ums ganze Auge bis tief neben den Nasenrücken, unten fast waagerecht hinaus bis über die Wange.
 * In der Mitte die Blesse mit einem langen Zacken und, durch eine tiefe Kerbe getrennt, einem kurzen links davon. Links endet sie am inneren Augenwinkel, das Dunkle reicht nur außen bis knapp unters Auge.
 */
const MASK: Outline = [[-4, 4], [-4, -1.5], [-1.89, -1.12], [-1.26, -1.06], [-1.28, -0.93], [-1.37, -0.73], [-1.52, -0.63], [-1.46, -0.55], [-1.2, -0.5], [-1, -0.47], [-0.75, -0.43], [-0.55, -0.39], [-0.38, -0.36], [-0.29, -0.3], [-0.24, -0.18], [-0.2, -0.02], [-0.15, 0.1], [-0.09, 0.25], [-0.05, 0.42], [0, 0.58], [0.05, 0.74], [0.08, 0.58], [0.1, 0.44], [0.125, 0.34], [0.16, 0.42], [0.22, 0.54], [0.26, 0.42], [0.3, 0.32], [0.33, 0.2], [0.37, 0.12], [0.5, 0.05], [0.69, -0.08], [0.78, -0.16], [0.9, -0.14], [1.1, -0.13], [1.3, -0.15], [1.4, -0.18], [1.37, -0.29], [1.43, -0.37], [1.59, -0.6], [1.88, -0.77], [4, -1], [4, 4]];
/** Gesicht: die Maske, über dem linken Auge ein Hauch weißer Haare und ein dunkler Fleck an der Unterlippe, links der Mitte */
function gizmoFace(x: number, y: number, z: number): number {
  const [u, v] = chart(x, y, z), out = 1 - edge(within(MASK, u, v) + wisp(u - 0.05, v + 0.3, 0.05), 0.15), veil = 0.4 * clamp01(1.6 * (1 - Math.hypot((u - 0.46) / 0.24, (v - 0.27) / 0.15)));
  const dx = x - 0.0066, dy = y - 0.2578, smudge = z > 0.22 ? edge((1 - Math.hypot((dx * 0.86 - dy * 0.5) / 0.0058, (dx * 0.5 + dy * 0.86) / 0.0024)) * 0.0024, 0.003) : 0;
  return Math.max(out, veil) * (1 - 0.9 * smudge);
}
/** Rosa Haut, die durchs weiße Fell schimmert, 0..1: auf dem Nasenrücken über dem Spiegel und ein wenig am inneren Winkel des linken Auges */
export function gizmoFlush(x: number, y: number, z: number): number {
  if (z < 0.215) return 0; const [u, v] = chart(x, y, z), bridge = Math.exp(-((u / 0.19) ** 4)) * clamp01((v + 0.52) / 0.14) * clamp01((-0.02 - v) / 0.36), tear = 0.45 * Math.exp(-(((u - 0.29) / 0.07) ** 2) - ((v + 0.16) / 0.08) ** 2); return Math.max(bridge, tear);
}
/** Größere Büschel als am Rumpf, sonst sprenkelt der Rand an den dünnen Beinen */
const tuft = (x: number, y: number, z: number, k: number) => (noise3(x * 40 + 11, y * 42, z * 42) - 0.5) * k;
/** Abstand quer zum Schienbein: hinten an der Wade positiv, vorn negativ, m */
const calf = (y: number, z: number) => (y - 0.095) * 0.863 - (z + 0.072) * 0.504;
/** Vorderbeine weiß bis über den Ellbogen, am rechten innen ein dunkler Streifen über der Pfote */
function gizmoFront(x: number, y: number, z: number, j: number): number {
  const streak = x < 0 ? edge(Math.min(0.027 - Math.abs(y - 0.062), x + 0.0285 - Math.max(0, y - 0.06) * 0.4) + j * 0.5, 0.006) : 0; return edge(0.142 - y + (z - 0.13) * 1.1 + j) * (1 - streak);
}
/**
 * Hinterbeine. Links: vom Knie abwärts ganz weiß, dazu eine weiße Fahne hinten am Schenkel. Rechts: dunkler Schenkel und dunkle Wade, dazwischen läuft ein weißes Band vom Knie das Schienbein hinab.
 * Beide Füße sind bis über das Sprunggelenk weiß, die Innenseiten der Schenkel auch.
 */
function gizmoBack(x: number, y: number, z: number): number {
  const j = tuft(x, y, z, 0.014), inner = Math.max(0, 0.034 - Math.abs(x));
  if (x > 0) { const plume = x > 0.02 ? edge(Math.min(0.02 - Math.max(0, y - 0.125) * 0.2 - Math.abs(z + 0.119 + (y - 0.12) * 0.3), 0.168 - y) + j, 0.009) : 0; return Math.max(edge(0.113 + inner * 1.4 - y + j), plume); }
  const foot = edge(0.074 - y + j * 0.7), band = edge(Math.min(-0.002 - calf(y, z), 0.118 - y) + j * 0.6), groin = edge(Math.min(x + 0.034, 0.142 - y, y - 0.09) + j * 0.6); return Math.max(foot, band, groin);
}
/** Vorn weiß: Kehle, Brust und Bauch; dunkle Zipfel reichen am Hals nach vorn, rechts breit, links schmaler, und rechts greift ein dunkler Fleck auf den Bauch über */
const FRONT_R = [[0.1, 0.125], [0.15, 0.142], [0.19, 0.152], [0.225, 0.172], [0.25, 0.176], [0.29, 0.2]] as const, FRONT_L = [[0.1, 0.12], [0.15, 0.134], [0.19, 0.14], [0.225, 0.146], [0.25, 0.152], [0.29, 0.18]] as const;
function gizmoTrunk(x: number, y: number, z: number): number {
  const j = jag(x, y, z, 0.009), side = Math.abs(x), chest = edge(z - along(x < 0 ? FRONT_R : FRONT_L, y) + j, 0.009), belly = edge(0.122 - y - Math.max(0, side - 0.03) * 1.3 + j, 0.009) * edge(z + 0.09, 0.03), flank = x < 0.004 ? edge(blob(x, y, z, [-0.05, 0.1, -0.02], [0.034, 0.05, 0.024]) + j) : 0;
  return Math.max(chest, belly * (1 - flank));
}
export const gizmoCoat: Coat = (x, y, z) => {
  if (z < -0.13 && Math.abs(x) < 0.018) return 0; // Schwanz
  const head = clamp01((z - 0.152 + (y - 0.27) * 0.45) / 0.016), j = jag(x, y, z, 0.009), body = z > 0.06 ? Math.max(gizmoTrunk(x, y, z), y < 0.165 ? gizmoFront(x, y, z, j) : 0) : z < -0.01 ? Math.max(gizmoTrunk(x, y, z), gizmoBack(x, y, z)) : gizmoTrunk(x, y, z);
  const leg = y < 0.092 && z > 0.06 ? gizmoFront(x, y, z, j) : body; return head > 0 && y > 0.2 && (z > 0.17 || y < 0.3) ? leg + (gizmoFace(x, y, z) - leg) * head : leg;
};
