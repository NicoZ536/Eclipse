/** Kleine Prüfmodelle und Hilfen für die Tests des Modellwegs */
import { decodeModel, type MeshData } from '../src/render/imported/format';
import { writeGlb } from '../tools/modelle/glb';
import { encodePng } from '../tools/modelle/bild';
import type { Vec3 } from '../tools/modelle/angaben';

/** Röhre von a nach b; Farbe je Feld der Textur */
export interface Tube { a: Vec3; b: Vec3; r: number; swatch: number }
export const SWATCHES: Vec3[] = [[90, 110, 170], [200, 170, 80], [210, 200, 175], [60, 45, 50]];
export function tubes(list: Tube[], sides = 14, rows = 26): Uint8Array {
  const position: number[] = [], normal: number[] = [], uv: number[] = [], index: number[] = [];
  for (const { a, b, r, swatch } of list) {
    const d = b.map((v, k) => v - a[k]!) as Vec3, l = Math.hypot(...d), y = d.map((v) => v / l) as Vec3, s: Vec3 = Math.abs(y[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const x = unit([s[1] * y[2] - s[2] * y[1], s[2] * y[0] - s[0] * y[2], s[0] * y[1] - s[1] * y[0]]), z: Vec3 = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], first = position.length / 3;
    for (let j = 0; j <= rows + 2; j++) for (let i = 0; i < sides; i++) {
      const t = Math.min(1, Math.max(0, (j - 1) / rows)), q = j === 0 || j === rows + 2 ? 0.001 : r, w = (i / sides) * Math.PI * 2, o = [0, 1, 2].map((k) => x[k]! * Math.cos(w) + z[k]! * Math.sin(w));
      position.push(...[0, 1, 2].map((k) => a[k]! + d[k]! * t + o[k]! * q)); normal.push(...o); uv.push((swatch + 0.5) / SWATCHES.length, 0.5);
    }
    for (let j = 0; j < rows + 2; j++) for (let i = 0; i < sides; i++) { const n = (i + 1) % sides, p = first + j * sides, q = p + sides; index.push(p + i, q + i, q + n, p + i, q + n, p + n); }
  }
  return writeGlb({ position: Float32Array.from(position), normal: Float32Array.from(normal), uv: Float32Array.from(uv), index: Uint32Array.from(index), png: swatches() });
}
const unit = (v: Vec3): Vec3 => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; };
export function swatches(): Uint8Array {
  const size = 8, width = size * SWATCHES.length, data = new Uint8Array(width * size * 4).fill(255);
  for (let y = 0; y < size; y++) for (let x = 0; x < width; x++) data.set(SWATCHES[Math.floor(x / size)]!, (y * width + x) * 4);
  return encodePng({ width, height: size, data });
}
export const read = (file: Uint8Array): MeshData => decodeModel(file.slice().buffer);
/** Rauminhalt eines geschlossenen Netzes */
export function volume(d: MeshData, level: 0 | 1 | 2): number {
  let v = 0; const P = d.position, l = d.lists[level];
  for (let t = 0; t < l.length; t += 3) { const [a, b, c] = [l[t]! * 3, l[t + 1]! * 3, l[t + 2]! * 3] as const; v += (P[a]! * (P[b + 1]! * P[c + 2]! - P[b + 2]! * P[c + 1]!) + P[a + 1]! * (P[b + 2]! * P[c]! - P[b]! * P[c + 2]!) + P[a + 2]! * (P[b]! * P[c + 1]! - P[b + 1]! * P[c]!)) / 6; }
  return v;
}

/**
 * Packt alle Felder einer GLB mit Meshopt (Fassung 0, ohne Vorhersage der Bitbreite): genug, um den Leseweg gepackter Dateien zu prüfen.
 * Punktfelder: je Block bis 256 Punkte, je Byte der Schrittweite eine Spur aus Unterschieden zum vorigen Punkt, in Gruppen zu 16 mit vollen acht Bit.
 */
function packVertices(raw: Uint8Array, stride: number): Uint8Array {
  const count = raw.length / stride, out: number[] = [0xa0], most = Math.min(256, Math.floor(8192 / stride) & ~15), last = raw.slice(0, stride);
  for (let from = 0; from < count; from += most) {
    const n = Math.min(most, count - from), padded = Math.ceil(n / 16) * 16;
    for (let k = 0; k < stride; k++) {
      let was = last[k]!; const deltas = new Uint8Array(padded);
      for (let i = 0; i < n; i++) { const v = raw[(from + i) * stride + k]!, d = (v - was) & 255; deltas[i] = d & 128 ? ((~d & 255) << 1) | 1 : d << 1; was = v; }
      const groups = padded / 16; for (let g = 0; g < groups; g += 4) out.push([0, 1, 2, 3].reduce((b, i) => b | (g + i < groups ? 3 << (i * 2) : 0), 0));
      out.push(...deltas); last[k] = was;
    }
  }
  const tail = new Uint8Array(Math.max(32, stride)); tail.set(raw.subarray(0, stride), tail.length - stride); out.push(...tail);
  return Uint8Array.from(out);
}
/** Folge von Nummern: Unterschiede in Stücken zu sieben Bit */
function packIndices(list: Uint32Array): Uint8Array {
  const out: number[] = [0xd1]; let last = 0;
  for (const v of list) { const d = v - last; let z = ((d << 1) ^ (d >> 31)) >>> 0; z = (z << 1) >>> 0; while (z > 127) { out.push((z & 127) | 128); z >>>= 7; } out.push(z); last = v; }
  return Uint8Array.from([...out, 0, 0, 0, 0]);
}
export function packGlb(glb: Uint8Array): Uint8Array {
  const view = new DataView(glb.buffer, glb.byteOffset, glb.byteLength), size = view.getUint32(12, true), json = JSON.parse(new TextDecoder().decode(glb.subarray(20, 20 + size))), bin = glb.subarray(28 + size), blobs: Uint8Array[] = []; let at = 0;
  json.bufferViews = json.bufferViews.map((v: { byteOffset: number; byteLength: number }, i: number) => {
    const raw = new Uint8Array(bin.subarray(v.byteOffset, v.byteOffset + v.byteLength)), index = i === 3, stride = index ? 4 : i === 2 ? 8 : 12, blob = i === 4 ? raw : index ? packIndices(new Uint32Array(raw.buffer)) : packVertices(raw, stride), from = at, padded = new Uint8Array(Math.ceil(blob.length / 4) * 4);
    padded.set(blob); blobs.push(padded); at += padded.length; const own = { buffer: 0, byteOffset: from, byteLength: blob.length };
    return i === 4 ? own : { buffer: 0, byteLength: raw.length, extensions: { EXT_meshopt_compression: { ...own, byteStride: stride, count: raw.length / stride, mode: index ? 'INDICES' : 'ATTRIBUTES', filter: 'NONE' } } };
  });
  json.buffers = [{ byteLength: at }]; json.extensionsUsed = json.extensionsRequired = ['EXT_meshopt_compression'];
  const plain = JSON.stringify(json), text = new TextEncoder().encode(plain.padEnd(Math.ceil(plain.length / 4) * 4)), out = Buffer.alloc(28 + text.length + at);
  out.writeUInt32LE(0x46546c67); out.writeUInt32LE(2, 4); out.writeUInt32LE(out.length, 8); out.writeUInt32LE(text.length, 12); out.writeUInt32LE(0x4e4f534a, 16); out.set(text, 20); out.writeUInt32LE(at, 20 + text.length); out.writeUInt32LE(0x004e4942, 24 + text.length);
  let o = 28 + text.length; for (const b of blobs) { out.set(b, o); o += b.length; }
  return new Uint8Array(out);
}
