/**
 * Enges Format der Figurennetze: 40 statt 72 Byte je Punkt, im Schatten 20 statt 32. Die Grafikkarte liest jeden Punkt in jedem Durchgang, im Gefecht rund hunderttausend je Bild.
 *
 * | Feld | bisher | eng |
 * |---|---|---|
 * | position | 3 × 32 Bit | unverändert, daran hängen Passungen, Messungen und Ausrüstung |
 * | normal | 3 × 32 Bit | Oktaeder, 2 × 16 Bit: auf 0,005° genau |
 * | color | 3 × 32 Bit | Wurzel in 4 × 8 Bit: höchstens eine halbe Stufe des fertigen Bilds |
 * | hatchDir | 3 × 32 Bit | 4 × 16 Bit: Lage mit gemeinsamer Zweierpotenz, Linienwinkel, Art der Fläche |
 * | skinWeight | 4 × 32 Bit | 4 × 8 Bit, Summe genau 1 |
 * | aMat, skinIndex | 4 × 8 Bit | unverändert |
 *
 * Felder mit drei schmalen Zahlen gibt es nicht: ANGLE wandelt sie unter Metal in solche mit vieren um (mtl_format_table_autogen.mm, VertexArrayMtl.mm). Zwei und vier liest die Grafikeinheit unmittelbar.
 * Wer `getX` und seinesgleichen ruft, bekommt die gewohnten Werte; `.array` enthält die engen. Ganze Felder in Gleitkomma liefert `wide`. Den Shader dazu stellt `SLIM_GLSL`.
 */
import * as THREE from 'three';
import { finishSteps, type Steps } from './tables';

type Attr = THREE.BufferAttribute;
const { abs, max, min, round, sqrt } = Math;
/** Größter Wert einer Ganzzahl mit 16 Bit und Vorzeichen */ const S16 = 32767;
/** Hellste Farbe im engen Format: Rauschen hebt einzelne Punkte etwas über 1 */ const BRIGHT = 1.0625;
/** Größter Winkel der Schraffur; was darüber liegt, ist die Art der Fläche in Zehnern (material.ts) */ const ANGLE = 5, KIND = 10;
/** Lage der Schraffur: gemeinsame Zweierpotenz von 2^-11 bis 2^4 m */ const LOW = -11, POWERS = 16;
/** Punkte je Schritt */ const BITE = 4000;

/** Ein Punkt auf dem Weg ins enge Format */ const SPOT = new Float64Array(3);
/** Feld, dessen Zahlen anders liegen, als man sie liest */
abstract class Coded extends THREE.BufferAttribute {
  protected abstract read(i: number, k: number): number;
  override getComponent(i: number, k: number): number { return this.read(i, k); }
  override getX(i: number): number { return this.read(i, 0); }
  override getY(i: number): number { return this.read(i, 1); }
  override getZ(i: number): number { return this.read(i, 2); }
  /** schreibt Punkt `i` aus `SPOT` */ protected abstract write(i: number): void;
  override setXYZ(i: number, x: number, y: number, z: number): this { SPOT[0] = x; SPOT[1] = y; SPOT[2] = z; this.write(i); return this; }
  override setComponent(i: number, k: number, v: number): this { for (let n = 0; n < 3; n++) SPOT[n] = n === k ? v : this.read(i, n); this.write(i); return this; }
  override setX(i: number, v: number): this { return this.setComponent(i, 0, v); }
  override setY(i: number, v: number): this { return this.setComponent(i, 1, v); }
  override setZ(i: number, v: number): this { return this.setComponent(i, 2, v); }
}
/** Richtung, auf ein Oktaeder gefaltet */
export class SlimNormal extends Coded {
  constructor(a: Int16Array) { super(a, 2, true); }
  protected write(i: number) { normals(SPOT, this.array as Int16Array, i, i + 1, i); }
  protected read(i: number, k: number): number {
    let x = this.array[i * 2]! / S16, y = this.array[i * 2 + 1]! / S16; const z = 1 - abs(x) - abs(y), t = max(-z, 0); x += x >= 0 ? -t : t; y += y >= 0 ? -t : t;
    return (k === 0 ? x : k === 1 ? y : z) / sqrt(x * x + y * y + z * z);
  }
}
/** Wurzel der Farbe */
export class SlimColor extends Coded {
  constructor(a: Uint8Array) { super(a, 4, true); }
  protected write(i: number) { colors(SPOT, this.array as Uint8Array, i, i + 1, i); }
  protected read(i: number, k: number): number { const v = this.array[i * 4 + k]! / 255; return k === 3 ? v : v * v * BRIGHT; }
}
/** Lage und Winkel der Schraffur */
export class SlimHatch extends Coded {
  constructor(a: Int16Array) { super(a, 4, true); }
  protected write(i: number) { hatches(SPOT, this.array as Int16Array, i, i + 1, i); }
  protected read(i: number, k: number): number {
    const a = this.array, code = a[i * 4 + 3]!, power = code % POWERS;
    return k < 2 ? (a[i * 4 + k]! / S16) * 2 ** (power + LOW) : k === 2 ? (a[i * 4 + 2]! / S16) * ANGLE + ((code - power) / POWERS - 1) * KIND : 0;
  }
}

const normals = (from: ArrayLike<number>, out: Int16Array, a: number, b: number, off = 0) => {
  for (let i = a; i < b; i++) {
    const q = (i - off) * 3, X = from[q]!, Y = from[q + 1]!, Z = from[q + 2]!, l = abs(X) + abs(Y) + abs(Z); if (!l) continue; let x = X / l, y = Y / l;
    if (Z < 0) { const u = x; x = (1 - abs(y)) * (u >= 0 ? 1 : -1); y = (1 - abs(u)) * (y >= 0 ? 1 : -1); } out[i * 2] = round(x * S16); out[i * 2 + 1] = round(y * S16);
  }
};
const colors = (from: ArrayLike<number>, out: Uint8Array, a: number, b: number, off = 0) => {
  for (let i = a; i < b; i++) { for (let k = 0; k < 3; k++) out[i * 4 + k] = round(sqrt(min(1, max(0, from[(i - off) * 3 + k]! / BRIGHT))) * 255); out[i * 4 + 3] = 255; }
};
const hatches = (from: ArrayLike<number>, out: Int16Array, a: number, b: number, off = 0) => {
  for (let i = a; i < b; i++) {
    const q = (i - off) * 3, x = from[q]!, y = from[q + 1]!, z = from[q + 2]!, far = max(abs(x), abs(y)), kind = round(z / KIND); let power = 0, size = 2 ** LOW; while (size < far && power < POWERS - 1) { size *= 2; power++; }
    out[i * 4] = round(max(-1, min(1, x / size)) * S16); out[i * 4 + 1] = round(max(-1, min(1, y / size)) * S16); out[i * 4 + 2] = round(((z - kind * KIND) / ANGLE) * S16); out[i * 4 + 3] = (kind + 1) * POWERS + power;
  }
};
/** Die Summe bleibt genau 255, sonst schrumpfte der Punkt zum Ursprung hin. Den Rest trägt das größte Gewicht, es steht vorn oder wird gesucht */
const weights = (from: ArrayLike<number>, out: Uint8Array, a: number, b: number) => {
  for (let i = a * 4; i < b * 4; i += 4) {
    if (from[i] === 1) { out[i] = 255; continue; } let top = i, left = 255;
    for (let k = i; k < i + 4; k++) { const w = round(from[k]! * 255); out[k] = w; left -= w; if (from[k]! > from[top]!) top = k; } out[top]! += left;
  }
};
/** Bringt ein Feld in Abschnitten ins enge Format */
function* pack<T extends Int16Array | Uint8Array>(a: Attr, out: T, fill: (from: ArrayLike<number>, out: T, a: number, b: number) => void): Steps<T> {
  const from = a.array, n = a.count; for (let i = 0; i < n; i += BITE) { fill(from, out, i, min(n, i + BITE)); yield; } return out;
}
const loose = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute | undefined): Attr | null => (a && (a as Attr).array instanceof Float32Array ? (a as Attr) : null);
/** Liegt das Netz schon eng? Fragt nur nach der Art der Felder: Schon ein Blick auf `.array` packte ein ruhendes Netz aus (core/rest.ts) */
const slender = ({ normal, skinWeight }: THREE.BufferGeometry['attributes']) => (!normal || normal instanceof SlimNormal) && (!skinWeight || skinWeight.normalized);
/** Bringt ein Figurennetz ins enge Format; was es schon hat, bleibt. Gehört zwischen Bau und `layDown`. */
export function* slimSteps(g: THREE.BufferGeometry): Steps {
  if (slender(g.attributes)) return;
  const at = g.attributes, normal = loose(at.normal), color = loose(at.color), hatch = loose(at.hatchDir), weight = loose(at.skinWeight), bone = at.skinIndex as Attr | undefined, put = (name: string, was: Attr, now: Attr) => g.setAttribute(name, now.setUsage(was.usage));
  if (bone?.array instanceof Uint16Array && bone.array.every((i) => i < 256)) put('skinIndex', bone, new THREE.BufferAttribute(Uint8Array.from(bone.array), 4));
  if (normal) put('normal', normal, new SlimNormal(yield* pack(normal, new Int16Array(normal.count * 2), normals)));
  if (color) put('color', color, new SlimColor(yield* pack(color, new Uint8Array(color.count * 4), colors)));
  if (hatch) put('hatchDir', hatch, new SlimHatch(yield* pack(hatch, new Int16Array(hatch.count * 4), hatches)));
  if (weight) put('skinWeight', weight, new THREE.BufferAttribute(yield* pack(weight, new Uint8Array(weight.count * 4), weights), 4, true));
}
/** … am Stück */ export const slim = (g: THREE.BufferGeometry): THREE.BufferGeometry => { finishSteps(slimSteps(g)); return g; };
/** Felder eines Netzes wieder in Gleitkomma, für alle, die `.array` lesen oder ändern. Das Netz selbst bleibt; Position, Stoff, Knochen und Index teilen sich beide */
export function wide(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const out = new THREE.BufferGeometry(); out.userData = g.userData; out.setIndex(g.index); out.boundingBox = g.boundingBox; out.boundingSphere = g.boundingSphere;
  for (const [name, x] of Object.entries(g.attributes)) {
    const a = x as Attr, size = a instanceof Coded ? 3 : a.itemSize; if (!(a instanceof Coded) && name !== 'skinWeight') { out.setAttribute(name, a); continue; }
    if (a.array instanceof Float32Array) { out.setAttribute(name, a); continue; } const f = new Float32Array(a.count * size); for (let i = 0, o = 0; i < a.count; i++) for (let k = 0; k < size; k++) f[o++] = a.getComponent(i, k); out.setAttribute(name, new THREE.BufferAttribute(f, size));
  } return out;
}

/** Liest die engen Felder im Eckpunkt: `slimNormal()`, `slimColor()`, `slimHatch()` */
export const SLIM_GLSL = /* glsl */ `
vec3 slimNormal() { vec3 n = vec3(normal.xy, 1. - abs(normal.x) - abs(normal.y)); float t = max(-n.z, 0.); n.xy += vec2(n.x >= 0. ? -t : t, n.y >= 0. ? -t : t); return normalize(n); }
vec3 slimColor() { return color.rgb * color.rgb * ${BRIGHT}; }
vec3 slimHatch() { float code = floor(hatchDir.w * ${S16}. + .5), kind = floor(code / ${POWERS}.); return vec3(hatchDir.xy * exp2(code - kind * ${POWERS}. + ${LOW}.), hatchDir.z * ${ANGLE}. + (kind - 1.) * ${KIND}.); }
`;
