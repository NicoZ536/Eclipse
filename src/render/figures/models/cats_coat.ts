/**
 * Fellzeichnung der beiden Kater, Punkt für Punkt in der Ruhelage: 0 = Fellfarbe, 1 = Weiß. Beide Zeichnungen sind nicht spiegelbildlich, das macht die zwei aus.
 * +x ist die linke Seite des Tiers (im Bild rechts, wenn es einen ansieht). Kopfpunkte in Kopfmaß um die Schädelmitte, Körperpunkte in Metern.
 */
import { clamp01 } from '../../../core/math';
import { noise3 } from '../core/sculpt';

export type Coat = (x: number, y: number, z: number) => number;
export interface CatCoat { head: Coat; /** Hals und Rumpf */ body: Coat; front: Coat; back: Coat; /** Schnurrkissen links, rechts und Kinn */ padL: Coat; padR: Coat; chin: Coat }

const step = (e: number, x: number) => { const t = Math.min(1, Math.max(0, x / e + 0.5)); return t * t * (3 - 2 * t); };
/** Haarige Kante: Der Rand springt in Büscheln vor und zurück */
const jag = (x: number, y: number, z: number, k: number) => (noise3(x * 95 + 3, y * 60, z * 95) - 0.5) * k;
/** Stützstellen [y, x] von unten nach oben */
function along(k: readonly (readonly [number, number])[], y: number): number { if (y <= k[0]![0]) return k[0]![1]; for (let i = 1; i < k.length; i++) { const a = k[i - 1]!, b = k[i]!; if (y <= b[0]) return a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0]); } return k[k.length - 1]![1]; }

type Outline = readonly (readonly [number, number])[];
/** Kopfpunkt auf der Gesichtskarte: Winkel um die Nasenachse (Bogenmaß), nach links (+u) und oben (+v) abgetragen. Darin sind die Umrisse der Flecken gemessen. */
function chart(x: number, y: number, z: number): [number, number, number] { const h = y + 0.005, side = Math.hypot(x, h) || 1e-9, a = Math.atan2(side, z); return [(x / side) * a, (h / side) * a, a]; }
/** Abstand zum Rand eines Umrisses, innen positiv */
function within(o: Outline, u: number, v: number): number {
  let near = Infinity, inside = false;
  for (let i = 0, j = o.length - 1; i < o.length; j = i++) {
    const [ax, ay] = o[j]!, [bx, by] = o[i]!, dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((u - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy)));
    near = Math.min(near, Math.hypot(u - ax - dx * t, v - ay - dy * t)); if (ay > v !== by > v && u < ((bx - ax) * (v - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside ? near : -near;
}
/** Feine Haarspitzen am Rand eines Flecks, längs zum Strich vom Maul weg */
const wisp = (u: number, v: number, k: number) => { const a = Math.atan2(v, u), r = Math.hypot(u, v); return (noise3(a * 16 + 5, r * 5, 3) - 0.5) * k + (noise3(a * 41, r * 9, 8) - 0.5) * k * 0.5; };

// ---------------------------------------------------------------- Kuschel
/** Halbe Breite des Latzes: oben bis an beide Kieferwinkel, unten spitz */
const BIB = [[0.139, 0], [0.152, 0.0085], [0.168, 0.0175], [0.184, 0.0265], [0.202, 0.034], [0.22, 0.038], [0.236, 0.04], [0.265, 0.041]] as const;
export const PAD_TOP = [[0.0215, -0.0275], [0.024, -0.0215], [0.027, -0.0165], [0.0305, -0.0118], [0.0345, -0.0086], [0.0385, -0.0076], [0.0425, -0.0076], [0.0465, -0.009], [0.0505, -0.012]] as const; const PAD_LIP = [[0.0215, -0.0235], [0.0255, -0.0256], [0.03, -0.0285], [0.04, -0.03]] as const, PAD_NOSE = [[-0.024, 0.0022], [-0.0175, 0.0044], [-0.0125, 0.0063], [-0.0076, 0.0086]] as const;
/** Weißes Schnurrkissen und Kehle auf der Gesichtskarte */
const PAD: Outline = [[0.125, -0.27], [0.125, -0.358], [0.135, -0.44], [0.15, -0.5], [0.22, -0.545], [0.33, -0.53], [0.42, -0.47], [0.54, -0.425], [0.62, -0.39], [0.6, -0.36], [0.532, -0.285], [0.358, -0.174], [0.25, -0.158], [0.184, -0.156], [0.12, -0.2]];
const THROAT: Outline = [[-1.5, -1.8], [-1.3, -1.12], [-1.08, -0.93], [-0.84, -0.95], [-0.6, -1.06], [-0.42, -1.23], [-0.19, -1.3], [0.06, -1.32], [0.31, -1.25], [0.46, -1.13], [0.64, -1.02], [0.82, -0.95], [0.97, -0.96], [1.15, -0.88], [1.36, -0.75], [1.52, -0.55], [1.6, -0.34], [1.66, -0.1], [1.7, 0.1], [1.75, 0.05], [1.77, -0.2], [1.75, -0.5], [1.68, -0.73], [1.52, -0.89], [1.38, -1.04], [1.28, -1.24], [1.05, -1.42], [1.3, -1.8]];
export const KUSCHEL: CatCoat = {
  // Schwarzes Gesicht; weiß ist nur das linke Schnurrkissen. Eine schwarze Linie am Mundwinkel trennt es von der Kehle, deren Weiß links bis hinter die Wange hochzieht
  head(x, y, z) {
    const [u, v, a] = chart(x, y, z), pad = z > 0.0185 ? step(0.11, within(PAD, u, v) + wisp(u - 0.1, v + 0.3, 0.03)) : 0, throat = step(0.22, within(THROAT, u, v) + wisp(u, v, 0.07));
    const nape = step(0.004, -0.05 - y + (x > 0 ? 0.2 : 0.05) * Math.max(0, 0.006 - z) + jag(x, y, z, 0.006)), back = step(0.2, a - 1.75); return Math.max(pad, throat * (1 - back) + nape * back);
  },
  body(x, y, z) {
    const j = jag(x, y, z, 0.005), left = x > 0 ? Math.min(1, Math.max(0, (y - 0.195) / 0.03)) : 0, front = step(0.018, z - (y < 0.222 ? 0.107 - Math.max(0, 0.19 - y) * 0.3 : 0.107 + (y - 0.222) * 0.4) + (0.011 + clamp01((y - 0.225) / 0.03) * 0.016) * left + j), bib = step(0.015, along(BIB, y) + 0.004 * left - Math.abs(x + 0.002) + j) * step(0.01, y - 0.138) * step(0.014, 0.231 + 0.45 * Math.max(0, Math.abs(x) - 0.018) * (x > 0 ? 3.4 : 1) - y + j * 0.5); // links reicht er weiter um den Hals
    const spot = step(0.35, 1 - ((x - 0.001) / 0.013) ** 2 - ((y - 0.146) / 0.0125) ** 2 + jag(x, y, z, 0.7)) * step(0.012, z - 0.108); // kleiner Fleck tiefer auf der Brust
    const groin = step(0.4, 1 - ((Math.abs(x) - 0.022) / 0.016) ** 2 - ((z + 0.085) / 0.028) ** 2 + jag(x, y, z, 1)) * step(0.01, 0.182 - y); return Math.max(bib * front, spot, groin * 0.9);
  },
  front: (x, y, z) => step(0.005, 0.0195 - y + jag(x, y, z, 0.01)), // nur die Pfoten
  back: (x, y, z) => step(0.006, 0.022 - y + jag(x, y, z, 0.012)), // hinten bis knapp über die Zehen
  padL: () => 0, padR: () => 0, chin: () => 0,
};

// ---------------------------------------------------------------- Gizmo
/** Dunkle Maske auf der Gesichtskarte: rechts über das Auge bis auf die Wange, in der Mitte zwei weiße Zacken der Blesse, links nur bis unter das Auge */
const MASK: Outline = [[-2.35, 2.35], [-2.35, -1.7], [-1.42, -1.22], [-1.12, -1], [-1.17, -0.86], [-1.26, -0.72], [-1.42, -0.66], [-1.36, -0.54], [-1.12, -0.46], [-0.955, -0.44], [-0.762, -0.44], [-0.661, -0.36], [-0.542, -0.32], [-0.294, -0.19], [-0.195, -0.08], [-0.147, 0.174], [-0.028, 0.413], [0.009, 0.569], [0.06, 0.7], [0.092, 0.62], [0.105, 0.51], [0.13, 0.49], [0.165, 0.57], [0.205, 0.65], [0.25, 0.56], [0.34, 0.535], [0.44, 0.52], [0.5, 0.44], [0.52, 0.3], [0.56, 0.2], [0.744, 0.06], [0.826, 0.015], [0.95, 0.03], [1.083, -0.04], [1.2, -0.04], [1.3, -0.07], [1.285, -0.147], [1.267, -0.25], [1.33, -0.38], [1.45, -0.5], [1.6, -0.62], [2.35, -0.9], [2.35, 2.35]];
/** Hinterbeine in Ruhelage: Abstand vom Schienbein nach hinten zur Wade (+) oder nach vorn (−), m */
const calf = (y: number, z: number) => (y - 0.145) * 0.721 - (z + 0.074) * 0.693;
/** Weiße Fahne, die links hinten am Schenkel hochzieht; dahinter ist das Hinterteil wieder dunkel */
const plume = (x: number, y: number, z: number, j: number) => (x > 0.02 ? step(0.012, 0.024 - Math.max(0, y - 0.15) * 0.26 - Math.abs(z + 0.118 + (y - 0.15) * 0.36) + j * 1.5) * step(0.022, 0.2 - y + j * 2.6) * step(0.012, y - 0.13) : 0);
/** Größere Büschel als am Rumpf, sonst sprenkelt der Rand an den dünnen Beinen */
const tuft = (x: number, y: number, z: number, k: number) => (noise3(x * 40 + 11, y * 42, z * 42) - 0.5) * k;
export const GIZMO: CatCoat = {
  head(x, y, z) {
    const [u, v, a] = chart(x, y, z), dark = step(0.17, within(MASK, u, v) + wisp(u - 0.05, v + 0.2, 0.05));
    const nape = 1 - step(0.005, (x > 0 ? -0.025 + 0.6 * Math.min(0.014, 0.004 - z) : -0.033 - 0.3 * Math.min(0.03, 0.004 - z)) - y + jag(x, y, z, 0.007)), back = step(0.25, a - 1.7); return 1 - (dark * (1 - back) + nape * back); // Hinterkopf dunkel, Kehle weiß
  },
  body(x, y, z) {
    const j = jag(x, y, z, 0.009), neck = Math.max(0, y - 0.24), side = Math.abs(x), chest = step(0.022, z - (x < 0 ? 0.13 : 0.126) - neck * (x < 0 ? 0.15 : 0.4) + j - Math.max(0, side - 0.03) * (x < 0 ? 0.6 : 0.25));
    // Dunkler Zipfel: rechts breit am Hals, vorn bleibt die Brust weiß, links schmaler
    const lap = x < 0 ? step(0.3, 1 - ((x + 0.075) / 0.036) ** 2 - ((y - 0.232) / 0.056) ** 2 + j * 14) * step(0.02, 0.112 - z + j) : step(0.3, 1 - ((x - 0.07) / 0.03) ** 2 - ((y - 0.25) / 0.05) ** 2 + j * 14); const belly = step(0.02, 0.148 - y + j - Math.max(0, side - 0.03) * 1.6); const flank = x < 0.004 ? step(0.3, 1 - ((x + 0.045) / 0.036) ** 2 - ((z + 0.028) / 0.026) ** 2 + j * 10) : 0; // rechts greift ein dunkler Fleck auf den Bauch über
    return Math.max(chest * (1 - lap), belly * (1 - flank), plume(x, y, z, tuft(x, y, z, 0.014)));
  },
  // Weiße Vorderbeine, am rechten innen ein dunkler Streifen von der Achsel bis über die Pfote
  front(x, y, z) { const j = jag(x, y, z, 0.012), up = step(0.012, 0.172 - y + (z - 0.115) * 1.1 + j), patch = x < 0 ? step(0.25, 1 - ((y - 0.092) / 0.05) ** 2 + j * 8) * step(0.004, x + 0.031 + j * 0.3) : 0; return up * (1 - patch); },
  /**
   * Links: vom Knie abwärts ganz weiß, dazu die Fahne hinten am Schenkel. Rechts: dunkler Schenkel und dunkle Wade, dazwischen läuft ein weißes Band vom Knie das Schienbein hinab.
   * Beide Füße sind bis über das Sprunggelenk weiß, die Innenseiten der Schenkel auch.
   */
  back(x, y, z) {
    const j = tuft(x, y, z, 0.014); if (x > 0) return Math.max(step(0.008, 0.147 + Math.max(0, 0.03 - x) * 1.4 - y + j), plume(x, y, z, j));
    const foot = step(0.007, 0.083 - y + j * 0.7), band = step(0.006, -0.001 - calf(y, z) + j * 0.6) * step(0.008, 0.149 - y + j), groin = step(0.008, x + 0.03 + j * 0.6) * step(0.01, 0.172 - y + j) * step(0.012, y - 0.118 + j); return Math.max(foot, band, groin);
  },
  padL: () => 1, padR: () => 1, chin: (x, y, z) => 1 - step(0.9, 1 - ((x - 0.0042) / 0.0034) ** 2 - ((y + 0.0252) / 0.003) ** 2),
};
