/** Bilder lesen und schreiben. PNG geht ohne Hilfe, alles andere (JPEG, WebP) entpackt der ohnehin vorhandene Prüfbrowser. */
import { deflateSync, inflateSync } from 'node:zlib';

export interface Picture { width: number; height: number; /** RGBA */ data: Uint8Array }
const SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
/** Farbkanäle je Farbart */
const CHANNELS: Record<number, number> = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };

function unfilter(raw: Uint8Array, height: number, stride: number, bytes: number): Uint8Array {
  const out = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]!, row = y * stride, src = y * (stride + 1) + 1;
    for (let x = 0; x < stride; x++) {
      const left = x >= bytes ? out[row + x - bytes]! : 0, up = y ? out[row + x - stride]! : 0, corner = y && x >= bytes ? out[row + x - stride - bytes]! : 0;
      let guess = 0;
      if (filter === 1) guess = left;
      else if (filter === 2) guess = up;
      else if (filter === 3) guess = (left + up) >> 1;
      else if (filter === 4) {
        const p = left + up - corner, a = Math.abs(p - left), b = Math.abs(p - up), c = Math.abs(p - corner);
        guess = a <= b && a <= c ? left : b <= c ? up : corner;
      }
      out[row + x] = raw[src + x]! + guess;
    }
  }
  return out;
}

export function decodePng(file: Uint8Array): Picture {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength), data: Uint8Array[] = [];
  let width = 0, height = 0, depth = 8, kind = 6, palette: Uint8Array | null = null, alpha: Uint8Array | null = null;
  for (let at = 8; at < file.length; ) {
    const size = view.getUint32(at), name = String.fromCharCode(...file.subarray(at + 4, at + 8)), body = file.subarray(at + 8, at + 8 + size);
    if (name === 'IHDR') { width = view.getUint32(at + 8); height = view.getUint32(at + 12); depth = body[8]!; kind = body[9]!; if (body[12]) throw new Error('PNG: Zeilensprung wird nicht gelesen'); }
    else if (name === 'PLTE') palette = body;
    else if (name === 'tRNS') alpha = body;
    else if (name === 'IDAT') data.push(body);
    at += 12 + size;
  }
  const channels = CHANNELS[kind]!, bits = channels * depth, stride = Math.ceil((width * bits) / 8), sample = depth / 8;
  const rows = unfilter(inflateSync(Buffer.concat(data)), height, stride, Math.max(1, bits >> 3)), out = new Uint8Array(width * height * 4);
  const value = (y: number, x: number, c: number): number => {
    if (depth >= 8) return rows[y * stride + (x * channels + c) * sample]!; // 16 Bit: das obere Byte genügt
    const bit = x * depth, raw = (rows[y * stride + (bit >> 3)]! >> (8 - depth - (bit & 7))) & ((1 << depth) - 1);
    return kind === 3 ? raw : (raw * 255) / ((1 << depth) - 1);
  };
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const o = (y * width + x) * 4, a = value(y, x, 0);
    if (kind === 3) { for (let c = 0; c < 3; c++) out[o + c] = palette![a * 3 + c]!; out[o + 3] = alpha?.[a] ?? 255; }
    else {
      const gray = channels < 3;
      for (let c = 0; c < 3; c++) out[o + c] = gray ? a : value(y, x, c);
      out[o + 3] = channels === 4 ? value(y, x, 3) : channels === 2 ? value(y, x, 1) : 255;
    }
  }
  return { width, height, data: out };
}

const CRC = Uint32Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b: Uint8Array) => { let c = 0xffffffff; for (const v of b) c = CRC[(c ^ v) & 255]! ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
export function encodePng({ width, height, data }: Picture): Uint8Array {
  const raw = new Uint8Array((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) for (let c = 0; c < 3; c++) raw[y * (width * 3 + 1) + 1 + x * 3 + c] = data[(y * width + x) * 4 + c]!;
  const chunk = (name: string, body: Uint8Array) => {
    const b = Buffer.alloc(body.length + 12);
    b.writeUInt32BE(body.length); b.write(name, 4, 'latin1'); b.set(body, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + body.length)), 8 + body.length);
    return b;
  };
  const head = Buffer.alloc(13); head.writeUInt32BE(width); head.writeUInt32BE(height, 4); head[8] = 8; head[9] = 2;
  return Buffer.concat([Buffer.from(SIGNATURE), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', new Uint8Array())]);
}

async function decodeInBrowser(file: Uint8Array, mime: string): Promise<Picture> {
  const { chromium } = await import('@playwright/test'), browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const { width, height, text } = await page.evaluate(async ([base64, type]) => {
      const bytes = Uint8Array.from(atob(base64!), (c) => c.charCodeAt(0)), bitmap = await createImageBitmap(new Blob([bytes], { type: type! }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height), g = canvas.getContext('2d')!;
      g.drawImage(bitmap, 0, 0);
      const pixels = g.getImageData(0, 0, bitmap.width, bitmap.height).data;
      let s = '';
      for (let i = 0; i < pixels.length; i += 32768) s += String.fromCharCode(...pixels.subarray(i, i + 32768));
      return { width: bitmap.width, height: bitmap.height, text: btoa(s) };
    }, [Buffer.from(file).toString('base64'), mime]);
    return { width, height, data: new Uint8Array(Buffer.from(text, 'base64')) };
  } finally { await browser.close(); }
}
export const decodePicture = async (file: Uint8Array, mime: string): Promise<Picture> => (SIGNATURE.every((v, i) => file[i] === v) ? decodePng(file) : decodeInBrowser(file, mime));
