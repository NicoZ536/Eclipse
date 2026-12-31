/**
 * Entpackt „deflate“ ohne Rahmen (RFC 1951) an Ort und Stelle. Der Browser kann das nur mit Warten (`DecompressionStream`); wer ein ruhendes Netz unangekündigt braucht, bekommt es hier sofort.
 */
const LENGTH = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LENGTH_BITS = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const BACK = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], BACK_BITS = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
/** Reihenfolge, in der die Längen der Längen stehen */ const ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

/** Nachschlagetafel über alle `bits` Bits: Zeichen * 16 + Länge des Zeichens */
interface Table { bits: number; to: Uint16Array }
function tableOf(lengths: ArrayLike<number>): Table {
  let bits = 1; for (let i = 0; i < lengths.length; i++) if (lengths[i]! > bits) bits = lengths[i]!;
  const count = new Uint16Array(17), next = new Uint16Array(17), to = new Uint16Array(1 << bits); for (let i = 0; i < lengths.length; i++) count[lengths[i]!]!++; count[0] = 0;
  for (let l = 1; l <= 16; l++) next[l] = (next[l - 1]! + count[l - 1]!) << 1;
  for (let s = 0; s < lengths.length; s++) {
    const l = lengths[s]!; if (!l) continue; let code = next[l]!++, turned = 0; for (let k = 0; k < l; k++) { turned = (turned << 1) | (code & 1); code >>= 1; }
    for (let i = turned; i < to.length; i += 1 << l) to[i] = (s << 4) | l;
  }
  return { bits, to };
}
let fixed: [Table, Table] | null = null;
const plain = () => (fixed ??= [tableOf(Array.from({ length: 288 }, (_, i) => (i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8))), tableOf(new Array<number>(30).fill(5))]);

/** `size`: Länge des Ausgepackten in Byte; stimmt sie nicht, wirft es */
export function inflate(src: Uint8Array, size: number): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(size); let at = 0, bits = 0, have = 0, n = 0;
  const take = (k: number): number => { while (have < k) { bits |= src[at++]! << have; have += 8; } const v = bits & ((1 << k) - 1); bits >>>= k; have -= k; return v; };
  const symbol = (t: Table): number => { while (have < 15 && at < src.length) { bits |= src[at++]! << have; have += 8; } const e = t.to[bits & ((1 << t.bits) - 1)]!, l = e & 15; if (!l || l > have) throw new Error('Gepacktes Netz beschädigt'); bits >>>= l; have -= l; return e >> 4; };
  for (let last = 0; !last; ) {
    last = take(1); const kind = take(2);
    if (kind === 0) { at -= have >> 3; bits = have = 0; const l = src[at]! | (src[at + 1]! << 8); at += 4; out.set(src.subarray(at, at + l), n); at += l; n += l; continue; }
    if (kind === 3) throw new Error('Gepacktes Netz beschädigt'); let pair = kind === 1 ? plain() : null;
    if (!pair) {
      const nl = take(5) + 257, nd = take(5) + 1, nc = take(4) + 4, short = new Uint8Array(19); for (let i = 0; i < nc; i++) short[ORDER[i]!] = take(3); const how = tableOf(short), all = new Uint8Array(nl + nd);
      for (let i = 0; i < all.length; ) { const s = symbol(how); if (s < 16) all[i++] = s; else { const v = s === 16 ? all[i - 1]! : 0, end = i + (s === 16 ? 3 + take(2) : s === 17 ? 3 + take(3) : 11 + take(7)); while (i < end) all[i++] = v; } }
      pair = [tableOf(all.subarray(0, nl)), tableOf(all.subarray(nl))];
    }
    for (const [lit, dist] = pair; ; ) {
      const s = symbol(lit); if (s < 256) { out[n++] = s; continue; } if (s === 256) break;
      const l = LENGTH[s - 257]! + take(LENGTH_BITS[s - 257]!), d = symbol(dist), back = BACK[d]! + take(BACK_BITS[d]!); if (back > n || n + l > size) throw new Error('Gepacktes Netz beschädigt');
      for (const end = n + l; n < end; n++) out[n] = out[n - back]!;
    }
  }
  if (n !== size) throw new Error('Gepacktes Netz hat die falsche Länge'); return out;
}
