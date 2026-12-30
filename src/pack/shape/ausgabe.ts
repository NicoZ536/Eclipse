/** Das ausgegebene Paket: Startseite, Beschreibung und ZIP. Reine Rechnung ohne DOM, damit Editor und Tests dieselbe benutzen. */
import type { GameInfo } from './game';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** Startseite. Ladebild und Farben stehen schon darin, bevor das Programm da ist. `scripts` in Ladereihenfolge */
export function pageOf(i: Pick<GameInfo, 'name' | 'about' | 'colors'>, lang: string, scripts: readonly string[], icon = ''): string {
  return `<!doctype html>
<html lang="${esc(lang || 'de')}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="description" content="${esc(i.about || i.name)}">
<meta name="theme-color" content="${esc(i.colors.back)}">
<title>${esc(i.name)}</title>
${icon ? `<link rel="icon" href="${esc(icon)}">\n<link rel="apple-touch-icon" href="${esc(icon)}">\n<link rel="manifest" href="spiel.webmanifest">\n` : ''}<style>html,body{margin:0;height:100%;overflow:hidden;background:${esc(i.colors.back)};color:${esc(i.colors.text)}}#spiel{position:absolute;inset:0}#start{position:absolute;inset:0;display:grid;place-items:center;font:600 20px/1.4 system-ui,sans-serif;text-align:center;padding:24px}</style>
</head>
<body>
<div id="spiel"></div><p id="start">${esc(i.name)} …</p>
<noscript><p>Dieses Spiel braucht JavaScript.</p></noscript>
${scripts.map((s) => `<script src="${esc(s)}"></script>`).join('\n')}
</body>
</html>
`;
}
/** Daten als Programmdatei: Sie laden so auch dann, wenn jemand `index.html` einfach doppelklickt. Zeichen, die ein Skript beenden könnten, sind umschrieben. */
export const dataFile = (pack: unknown): string => `window.SPIEL_DATEN=${JSON.stringify(pack).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')};\n`;
export const manifestOf = (i: GameInfo, icon: string): string => JSON.stringify({ name: i.name, short_name: i.name.slice(0, 12), description: i.about || undefined, start_url: './index.html', display: 'fullscreen', orientation: 'landscape', background_color: i.colors.back, theme_color: i.colors.back, icons: icon ? [{ src: icon, sizes: 'any', type: `image/${icon.split('.').pop() === 'jpg' ? 'jpeg' : icon.split('.').pop()}` }] : [] }, null, 1);
export const fileNameOf = (name: string): string => name.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'spiel';

// ---------------------------------------------------------------- ZIP
let table: Uint32Array | null = null;
export function crc32(b: Uint8Array): number { if (!table) { table = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; table[n] = c >>> 0; } } let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = table[(c ^ b[i]!) & 255]! ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
export interface ZipFile { name: string; data: Uint8Array }
/** Packt Dateien. `deflate` verdichtet (roh, ohne Kopf); ohne sie liegen die Dateien unverdichtet darin. */
export async function zip(files: readonly ZipFile[], deflate?: (b: Uint8Array) => Promise<Uint8Array>, when = new Date()): Promise<Uint8Array<ArrayBuffer>> {
  const text = new TextEncoder(), parts: Uint8Array[] = [], index: Uint8Array[] = []; let at = 0; const time = (when.getHours() << 11) | (when.getMinutes() << 5) | (when.getSeconds() >> 1), day = ((Math.max(1980, when.getFullYear()) - 1980) << 9) | ((when.getMonth() + 1) << 5) | when.getDate();
  const head = (sig: number, more: number[], sizes: [crc: number, packed: number, full: number], how: number, name: Uint8Array, tail: number[]): Uint8Array => { const v = new DataView(new ArrayBuffer(30 + (sig === 0x02014b50 ? 16 : 0) + name.length)); let o = 0; const u16 = (x: number) => { v.setUint16(o, x, true); o += 2; }, u32 = (x: number) => { v.setUint32(o, x, true); o += 4; }; u32(sig); for (const x of more) u16(x); u16(20); u16(0x0800); u16(how); u16(time); u16(day); for (const x of sizes) u32(x); u16(name.length); u16(0); for (const x of tail.slice(0, -2)) u16(x); if (tail.length) { u32(tail.at(-2)!); u32(tail.at(-1)!); } const b = new Uint8Array(v.buffer); b.set(name, o); return b; };
  for (const f of files) { const name = text.encode(f.name), crc = crc32(f.data), small = deflate && f.data.length > 200 ? await deflate(f.data) : null, body = small && small.length < f.data.length ? small : f.data, how = body === f.data ? 0 : 8, sizes: [number, number, number] = [crc, body.length, f.data.length], local = head(0x04034b50, [], sizes, how, name, []); parts.push(local, body); index.push(head(0x02014b50, [20], sizes, how, name, [0, 0, 0, 0, at])); at += local.length + body.length; }
  const size = index.reduce((n, b) => n + b.length, 0), end = new DataView(new ArrayBuffer(22)); end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, size, true); end.setUint32(16, at, true); const all = [...parts, ...index, new Uint8Array(end.buffer)], out = new Uint8Array(all.reduce((n, b) => n + b.length, 0)); let o = 0; for (const b of all) { out.set(b, o); o += b.length; } return out;
}
