/**
 * Fellzeichnung der beiden Kater, Punkt für Punkt in der Ruhelage: 0 = Fellfarbe, 1 = Weiß. Beide Zeichnungen sind nicht spiegelbildlich, das macht die zwei aus.
 * +x ist die linke Seite des Tiers (im Bild rechts, wenn es einen ansieht). Kopfpunkte in Kopfmaß um die Schädelmitte, Körperpunkte in Metern.
 */
import { noise3 } from '../core/sculpt';

export type Coat = (x: number, y: number, z: number) => number;
export interface CatCoat { head: Coat; /** Hals und Rumpf */ body: Coat; front: Coat; back: Coat; /** Schnurrkissen links, rechts und Kinn */ padL: Coat; padR: Coat; chin: Coat }

const step = (e: number, x: number) => { const t = Math.min(1, Math.max(0, x / e + 0.5)); return t * t * (3 - 2 * t); };
/** Haarige Kante: Der Rand springt in Büscheln vor und zurück */
const jag = (x: number, y: number, z: number, k: number) => (noise3(x * 95 + 3, y * 60, z * 95) - 0.5) * k;
/** Stützstellen [y, x] von unten nach oben */
function along(k: readonly (readonly [number, number])[], y: number): number { if (y <= k[0]![0]) return k[0]![1]; for (let i = 1; i < k.length; i++) { const a = k[i - 1]!, b = k[i]!; if (y <= b[0]) return a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0]); } return k[k.length - 1]![1]; }

// ---------------------------------------------------------------- Kuschel
/** Halbe Breite des Latzes: oben bis an beide Kieferwinkel, unten spitz */
const BIB = [[0.158, 0], [0.17, 0.0075], [0.184, 0.0155], [0.202, 0.026], [0.222, 0.034], [0.24, 0.04], [0.265, 0.042], [0.29, 0.042]] as const;
/** Abstand vom Kiefer: Hinter ihm zieht das Weiß als spitzes Band bis unter die Ohren, m */
const behindJaw = (x: number, y: number, z: number) => { const a = x / 0.049, b = (y - 0.275) / 0.044, c = (z - 0.176) / 0.047, k = Math.sqrt(a * a + b * b + c * c); return (k - 1) * 0.047; };
/** Weißes Schnurrkissen: Oberkante und Unterkante [z, y], Rand zur Nase [y, x] */
export const PAD_TOP = [[0.0215, -0.0275], [0.024, -0.0215], [0.027, -0.0165], [0.0305, -0.0118], [0.0345, -0.0086], [0.0385, -0.0076], [0.0425, -0.0082], [0.0465, -0.0104], [0.0505, -0.0145]] as const; const PAD_LIP = [[0.0215, -0.0235], [0.0255, -0.0256], [0.03, -0.0285], [0.04, -0.03]] as const, PAD_NOSE = [[-0.024, 0.0022], [-0.0175, 0.0044], [-0.0125, 0.0063], [-0.0076, 0.0086]] as const;
export const KUSCHEL: CatCoat = {
  // Schwarzes Gesicht; weiß ist nur vorn die linke Seite der Schnauze, das Kissen neben der Nase
  head(x, y, z) {
    // Das ganze linke Schnurrkissen: Es setzt unter der Nase an, wölbt sich daneben bis auf Nasenhöhe und endet schon vor dem Auge
    if (z > 0.0185) { const j = (noise3(x * 330 + 3, y * 330, z * 210) - 0.5) * 0.0038 + jag(x, y, z, 0.002); return step(0.0022, along(PAD_TOP, z) - y + j) * step(0.0022, x - along(PAD_NOSE, y) + j * 0.12) * step(0.0022, y - along(PAD_LIP, z) + j * 0.6); }
    return step(0.004, -0.029 - y - Math.max(0, z) * 0.35 + jag(x, y, z, 0.006)); // Kehle
  },
  body(x, y, z) {
    const j = jag(x, y, z, 0.013), front = step(0.01, z - (y < 0.222 ? 0.122 : 0.122 + (y - 0.222) * 0.5) + j), bib = step(0.005, along(BIB, y) - Math.abs(x + 0.002) + j) * step(0.004, y - 0.157) * step(0.006, 0.262 - y + j);
    const collar = step(0.006, Math.min(0.015, (0.281 + (x < 0 ? 0.003 : 0) - y) * 0.55) - behindJaw(x, y, z) + j * 0.7);
    const spot = step(0.35, 1 - ((x - 0.001) / 0.013) ** 2 - ((y - 0.146) / 0.0125) ** 2 + jag(x, y, z, 0.7)) * step(0.012, z - 0.108); // kleiner Fleck tiefer auf der Brust
    const groin = step(0.4, 1 - ((Math.abs(x) - 0.022) / 0.016) ** 2 - ((z + 0.085) / 0.028) ** 2 + jag(x, y, z, 1)) * step(0.01, 0.182 - y); return Math.max(bib * front, collar, spot, groin * 0.9);
  },
  front: (x, y, z) => step(0.006, 0.027 - y + jag(x, y, z, 0.012)), // nur die Pfoten
  back: (x, y, z) => step(0.008, 0.03 - y + jag(x, y, z, 0.016)), // hinten bis zum Sprunggelenk
  padL: () => 0, padR: () => 0, chin: () => 0,
};

// ---------------------------------------------------------------- Gizmo
/** Ränder der Blesse, [y, x]: rechts (dunkles Auge bis auf die Wange) und links (Weiß bis unter das Auge) */
const RIGHT = [[-0.006, -0.0115], [0.002, -0.0088], [0.008, -0.0058], [0.0145, -0.0028], [0.0215, -0.0002], [0.028, 0.0015], [0.036, 0.0036]] as const, LEFT = [[0, 0.0165], [0.006, 0.0152], [0.012, 0.0143], [0.018, 0.013], [0.0245, 0.0112], [0.0305, 0.0092]] as const;
/** Oben läuft die Blesse in zwei Zacken aus, die rechte länger; dazwischen steigt eine dunkle Kerbe auf: ihr rechter und linker Rand, [y, x] */
const FORK_R = [[0.0165, 0.0064], [0.0215, 0.0054], [0.028, 0.0046], [0.036, 0.0036]] as const, FORK_L = [[0.0165, 0.0066], [0.0215, 0.008], [0.026, 0.0089], [0.0305, 0.0092]] as const;
/** Unterkante des Dunkels unter dem rechten Auge, [x, y] */
const CHEEK = [[-0.056, -0.009], [-0.044, -0.005], [-0.034, -0.006], [-0.026, -0.0085], [-0.018, -0.0088], [-0.0125, -0.006], [-0.01, -0.002]] as const, UNDER = [[0.012, 0.004], [0.02, -0.0015], [0.03, -0.002], [0.042, -0.0018], [0.05, -0.006], [0.058, -0.013]] as const;
/** Hinterbeine in Ruhelage: Abstand vom Schienbein nach hinten zur Wade (+) oder nach vorn (−), m */
const calf = (y: number, z: number) => (y - 0.145) * 0.721 - (z + 0.074) * 0.693;
/** Weiße Fahne, die links hinten am Schenkel hochzieht; dahinter ist das Hinterteil wieder dunkel */
const plume = (x: number, y: number, z: number, j: number) => (x > 0.02 ? step(0.012, 0.024 - Math.max(0, y - 0.15) * 0.26 - Math.abs(z + 0.118 + (y - 0.15) * 0.36) + j * 1.5) * step(0.022, 0.2 - y + j * 2.6) * step(0.012, y - 0.13) : 0);
/** Größere Büschel als am Rumpf, sonst sprenkelt der Rand an den dünnen Beinen */
const tuft = (x: number, y: number, z: number, k: number) => (noise3(x * 40 + 11, y * 42, z * 42) - 0.5) * k;
export const GIZMO: CatCoat = {
  head(x, y, z) {
    const j = jag(x, y, z, 0.0035); if (z < 0.004) return step(0.005, (x > 0 ? -0.0125 + 0.42 * Math.min(0.036, 0.004 - z) : -0.024) - y + j * 2); // Hinterkopf dunkel, Kehle weiß; links zieht das Weiß hinter der dunklen Wange hoch
    const dark = x < 0.002 && y < 0.0005 ? step(0.003, y - along(CHEEK, x) + j) * step(0.002, -0.0085 - x + j) : x > 0.012 && y < 0.006 ? step(0.003, y - along(UNDER, x) + j) : Math.max(step(0.0022, along(RIGHT, y) - x + j * 0.6), step(0.0022, x - along(LEFT, y) + j * 0.6));
    if (y < 0.006) return 1 - dark; const f = j * 0.3 + (noise3(x * 420 + 9, y * 150, z * 200) - 0.5) * 0.0016, notch = step(0.0012, y - 0.0168 + f) * step(0.0013, x - along(FORK_R, y) + f) * step(0.0013, along(FORK_L, y) - x + f);
    const cap = step(0.0016, y - (x < 0.0062 ? 0.036 : 0.0302) + f * 1.5), brow = 0.5 * step(0.004, 0.0215 - x) * step(0.003, x - 0.011) * step(0.0035, 0.0052 - Math.abs(y - 0.0125 - (x - 0.0125) * 0.35) + j * 2.2); // helle Haare über dem linken Auge
    return Math.max(1 - Math.max(dark, notch, cap), brow * (1 - notch));
  },
  body(x, y, z) {
    const j = jag(x, y, z, 0.014), neck = Math.max(0, y - 0.24), side = Math.abs(x), chest = step(0.012, z - (x < 0 ? 0.13 : 0.118) - neck * 0.8 + j - Math.max(0, side - 0.03) * (x < 0 ? 0.75 : 0.45));
    // Dunkler Zipfel: rechts breit vom Hals bis an die Brust, links schmaler
    const lap = x < 0 ? step(0.3, 1 - ((x + 0.066) / 0.03) ** 2 - ((y - 0.252) / 0.04) ** 2 + j * 14) : step(0.3, 1 - ((x - 0.07) / 0.02) ** 2 - ((y - 0.258) / 0.028) ** 2 + j * 14); const belly = step(0.012, 0.148 - y + j - Math.max(0, side - 0.03) * 1.6); const flank = x < 0.004 ? step(0.3, 1 - ((x + 0.045) / 0.036) ** 2 - ((z + 0.028) / 0.026) ** 2 + j * 10) : 0; // rechts greift ein dunkler Fleck auf den Bauch über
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
  padL: () => 1, padR: () => 1, chin: (x, y, z) => 1 - step(0.4, 1 - ((x - 0.0068) / 0.0052) ** 2 - ((y + 0.0305) / 0.0046) ** 2 + jag(x, y, z, 0.3)),
};
