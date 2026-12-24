/**
 * sin, cos und atan2, die in jedem Browser und im Dienst bitgleich rechnen. Die eingebauten dürfen in der letzten Stelle abweichen: Chrome 159 und Node 22 tun das bei jedem dreißigsten Wert.
 * Jeder Rechner baut die Karte selbst. Wählt der Kartenbau dabei zwischen zwei gleich guten Plätzen, stünde ein Stein sonst beim einen links und beim anderen rechts.
 * Nachbau von fdlibm (Sun Microsystems, frei verwendbar), nur mit Grundrechenarten; gleich mit Math in Node 22 (tests/core.exact.test.ts). Nur für den Kartenbau, überall sonst reicht Math.
 */
import { hypot } from './math';

const F = new Float64Array(1), U = new Uint32Array(F.buffer), HI = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1 ? 1 : 0;
/** oberes Wort ohne Vorzeichen: Exponent und die ersten Stellen */
const high = (x: number): number => { F[0] = x; return U[HI]! & 0x7fffffff; };

// Rest zu π/2 in zwei Teilen (Y0 + Y1), Rückgabe: Viertel
const INV = 6.36619772367581382433e-1, P1 = 1.57079632673412561417, P1T = 6.0771005065061922e-11, P2 = 6.0771005063039659e-11, P2T = 2.0222662487959506e-21, P3 = 2.0222662487111665e-21, P3T = 8.4784276603688996e-32;
let Y0 = 0, Y1 = 0;
function quarter(x: number, ix: number): number {
  if (ix < 0x4002d97c) { // unter 3π/4
    const s = x > 0 ? 1 : -1; let z = x - s * P1; if (ix !== 0x3ff921fb) { Y0 = z - s * P1T; Y1 = z - Y0 - s * P1T; } else { z -= s * P2; Y0 = z - s * P2T; Y1 = z - Y0 - s * P2T; } return s;
  }
  const n = Math.floor(Math.abs(x) * INV + 0.5); let r = Math.abs(x) - n * P1, w = n * P1T; Y0 = r - w;
  if (n >= 32 || ix === high(n * (Math.PI / 2))) { // dicht an einem Vielfachen: genauer nachrechnen
    const j = ix >> 20; if (j - (high(Y0) >> 20) > 16) { let t = r; w = n * P2; r = t - w; w = n * P2T - (t - r - w); Y0 = r - w; if (j - (high(Y0) >> 20) > 49) { t = r; w = n * P3; r = t - w; w = n * P3T - (t - r - w); Y0 = r - w; } }
  }
  Y1 = r - Y0 - w; if (x < 0) { Y0 = -Y0; Y1 = -Y1; return -n; } return n;
}
function kSin(x: number, y: number, tail: boolean): number {
  if (high(x) < 0x3e400000) return x; const z = x * x, v = z * x, r = 8.33333333332248946124e-3 + z * (-1.98412698298579493134e-4 + z * (2.75573137070700676789e-6 + z * (-2.50507602534068634195e-8 + z * 1.58969099521155010221e-10)));
  return tail ? x - (z * (0.5 * y - v * r) - y - v * -1.66666666666666324348e-1) : x + v * (-1.66666666666666324348e-1 + z * r);
}
function kCos(x: number, y: number): number {
  const ix = high(x); if (ix < 0x3e400000) return 1; const z = x * x, r = z * (4.16666666666666019037e-2 + z * (-1.38888888888741095749e-3 + z * (2.48015872894767294178e-5 + z * (-2.75573143513906633035e-7 + z * (2.0875723212981748279e-9 + z * -1.13596475577881948265e-11)))));
  if (ix < 0x3fd33333) return 1 - (0.5 * z - (z * r - x * y)); let q = 0.28125; if (ix <= 0x3fe90000) { U[HI] = ix - 0x00200000; U[1 - HI] = 0; q = F[0]!; } const h = 0.5 * z - q; return 1 - q - (h - (z * r - x * y));
}
/** außerhalb dieses Bereichs rechnet niemand eine Karte */ const FAR = 0x413921fb;
export function sin(x: number): number {
  const ix = high(x); if (ix <= 0x3fe921fb) return kSin(x, 0, false); if (ix > FAR) return Math.sin(x);
  const n = quarter(x, ix) & 3, a = Y0, b = Y1; return n === 0 ? kSin(a, b, true) : n === 1 ? kCos(a, b) : n === 2 ? -kSin(a, b, true) : -kCos(a, b);
}
export function cos(x: number): number {
  const ix = high(x); if (ix <= 0x3fe921fb) return kCos(x, 0); if (ix > FAR) return Math.cos(x);
  const n = quarter(x, ix) & 3, a = Y0, b = Y1; return n === 0 ? kCos(a, b) : n === 1 ? -kSin(a, b, true) : n === 2 ? -kCos(a, b) : kSin(a, b, true);
}

const AH = [4.63647609000806093515e-1, 7.85398163397448278999e-1, 9.82793723247329054082e-1, 1.570796326794896558] as const, AL = [2.26987774529616870924e-17, 3.06161699786838301793e-17, 1.39033110312309984516e-17, 6.12323399573676603587e-17] as const;
/** nur für x ≥ 0 */
function atan(x: number): number {
  const ix = high(x); if (ix >= 0x44100000) return AH[3] + AL[3]; let id = -1;
  if (ix < 0x3fdc0000) { if (ix < 0x3e400000) return x; } else if (ix < 0x3fe60000) { id = 0; x = (2 * x - 1) / (2 + x); } else if (ix < 0x3ff30000) { id = 1; x = (x - 1) / (x + 1); } else if (ix < 0x40038000) { id = 2; x = (x - 1.5) / (1 + 1.5 * x); } else { id = 3; x = -1 / x; }
  const z = x * x, w = z * z, s = z * (3.33333333333329318027e-1 + w * (1.42857142725034663711e-1 + w * (9.09088713343650656196e-2 + w * (6.66107313738753120669e-2 + w * (4.97687799461593236017e-2 + w * 1.62858201153657823623e-2))))),
    t = w * (-1.99999999998764832476e-1 + w * (-1.1111110405462355788e-1 + w * (-7.69187620504482999495e-2 + w * (-5.83357013379057348645e-2 + w * -3.6531572744216915527e-2))));
  return id < 0 ? x - x * (s + t) : AH[id]! - (x * (s + t) - AL[id]! - x);
}
const PI_LO = 1.2246467991473531772e-16;
export function atan2(y: number, x: number): number {
  if (y === 0 && !Number.isNaN(x)) return x > 0 || Object.is(x, 0) ? y : Object.is(y, -0) ? -Math.PI : Math.PI; if (x === 0 && !Number.isNaN(y)) return y < 0 ? -Math.PI / 2 : Math.PI / 2; // Achsen
  if (!Number.isFinite(x) || !Number.isFinite(y)) return Math.atan2(y, x); // kommt beim Kartenbau nicht vor
  if (x === 1) return y < 0 ? -atan(-y) : atan(y); const k = (high(y) - high(x)) >> 20; let z = 0, left = x < 0; if (k > 60) { z = Math.PI / 2 + 0.5 * PI_LO; left = false; } else if (!(left && k < -60)) z = atan(Math.abs(y / x));
  return left ? (y < 0 ? z - PI_LO - Math.PI : Math.PI - (z - PI_LO)) : y < 0 ? -z : z;
}

/**
 * Ersatz für `Math` in Dateien, die an der Karte bauen: `import { exact as Math } from '…/core/exact'`. Es fehlt mit Absicht alles, was je Browser anders rundet; wer es braucht, bekommt einen Fehler vom Übersetzer.
 * Wurzel und Runden schreibt die Norm auf das Bit genau vor.
 */
export const exact = {
  PI: Math.PI, SQRT1_2: Math.SQRT1_2, abs: Math.abs, ceil: Math.ceil, floor: Math.floor, imul: Math.imul, max: Math.max, min: Math.min, round: Math.round, sign: Math.sign, sqrt: Math.sqrt, trunc: Math.trunc,
  sin, cos, atan2, hypot,
};
