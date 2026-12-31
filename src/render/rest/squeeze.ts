/**
 * Ordnet die Felder eines Netzes so um, dass `deflate` mehr findet; rückwärts entsteht Byte für Byte dasselbe. Viele Punkte teilen sich Ort, Farbe oder Knochengewichte: Jede verschiedene Zeile steht nur einmal,
 * dazu je Punkt, wie weit sie zurückliegt. Dreieckslisten springen kaum: Dort steht der Abstand zur vorigen Zahl. Spart an Figuren gegenüber `deflate` allein noch einmal ein Fünftel.
 */
export const RAW = 0, ROWS = 1, STEPS = 2;
/** Ein Feld im Gesamtstück: Beginn und Länge in Byte, Breite einer Zeile in Byte, versuchte Ordnung */
export interface Lane { at: number; bytes: number; wide: number; how: number }

/** Zahlen zu je zwei Byte: erst alle unteren, dann alle oberen */
const lower = (to: Uint8Array, at: number, n: number, i: number, v: number) => { to[at + i] = v & 255; to[at + n + i] = v >> 8; };

export function squeeze(src: Uint8Array<ArrayBuffer>, lanes: readonly Lane[]): Uint8Array<ArrayBuffer> {
  const head = new Uint32Array(lanes.length * 2), parts: Uint8Array[] = [new Uint8Array(head.buffer)];
  lanes.forEach(({ at, bytes, wide, how }, l) => {
    let rows = 0, out: Uint8Array | null = null;
    if (how === STEPS) { const from = new Uint16Array(src.buffer, src.byteOffset + at, bytes >> 1), n = from.length; out = new Uint8Array(n * 2); for (let i = 0, last = 0; i < n; i++) { const d = ((from[i]! - last) << 16) >> 16; last = from[i]!; lower(out, 0, n, i, ((d << 1) ^ (d >> 31)) & 65535); } }
    else if (how === ROWS) {
      const w = wide >> 2, from = new Uint32Array(src.buffer, src.byteOffset + at, bytes >> 2), n = from.length / w; let size = 16; while (size < n * 2) size *= 2; const first = new Int32Array(size).fill(-1), list = new Uint32Array(from.length), back = new Uint8Array(n * 2);
      if (n < 65535) {
        for (let i = 0; i < n; i++) {
          let h = 0; for (let k = 0; k < w; k++) h = Math.imul(h ^ from[i * w + k]!, 0x9e3779b1) ^ (h >>> 15); h = (h ^ (h >>> 13)) & (size - 1);
          for (;;) { const r = first[h]!; if (r < 0) { first[h] = rows; for (let k = 0; k < w; k++) list[rows * w + k] = from[i * w + k]!; rows++; break; } let same = true; for (let k = 0; k < w && same; k++) same = list[r * w + k] === from[i * w + k]; if (same) { lower(back, 0, n, i, rows - r); break; } h = (h + 1) & (size - 1); }
        }
        if (rows * 10 < n * 9) { out = new Uint8Array(rows * wide + n * 2); out.set(new Uint8Array(list.buffer, 0, rows * wide)); out.set(back, rows * wide); }
      }
    }
    if (out) { head[l * 2] = how; head[l * 2 + 1] = rows; } parts.push(out ?? src.subarray(at, at + bytes));
  });
  let size = 0; for (const p of parts) size += p.length; const all = new Uint8Array(size); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; } return all;
}
export function loosen(src: Uint8Array<ArrayBuffer>, lanes: readonly Lane[], size: number): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(size), head = new Uint32Array(src.slice(0, lanes.length * 8).buffer); let p = head.byteLength;
  lanes.forEach(({ at, bytes, wide }, l) => {
    const how = head[l * 2]!, rows = head[l * 2 + 1]!;
    if (how === STEPS) { const n = bytes >> 1, to = new Uint16Array(out.buffer, at, n); for (let i = 0, last = 0; i < n; i++) { const z = src[p + i]! | (src[p + n + i]! << 8); to[i] = last = (last + ((z >> 1) ^ -(z & 1))) & 65535; } p += n * 2; }
    else if (how === ROWS) {
      const w = wide >> 2, n = bytes / wide, list = new Uint32Array(src.slice(p, p + rows * wide).buffer), to = new Uint32Array(out.buffer, at, n * w), b = p + rows * wide; let top = 0;
      for (let i = 0; i < n; i++) { const back = src[b + i]! | (src[b + n + i]! << 8), r = (back ? top - back : top++) * w; for (let k = 0; k < w; k++) to[i * w + k] = list[r + k]!; } p = b + n * 2;
    } else { out.set(src.subarray(p, p + bytes), at); p += bytes; }
  });
  return out;
}
