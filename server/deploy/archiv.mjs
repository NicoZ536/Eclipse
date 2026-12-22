// Archiv und Inhaltssumme des Pakets, auf jedem System gleich. Das tar des Systems bleibt außen vor: Auf macOS legte es ._-Dateien an
// und trüge Namen und Nummer des bauenden Nutzers ein.
import { createHash } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

export const sha = (b) => createHash('sha256').update(b).digest('hex');
/** Beigaben von Finder und macOS, die nie ins Paket gehören */
export const stray = (name) => name === '.DS_Store' || name.startsWith('._') || name === '__MACOSX';
/** Alle Dateien unterhalb von `dir`, relativ und mit `/`, in fester Reihenfolge */
export function files(dir, at = '') {
  return readdirSync(join(dir, at), { withFileTypes: true }).filter((e) => !stray(e.name)).flatMap((e) => (e.isDirectory() ? files(dir, `${at}${e.name}/`) : [`${at}${e.name}`])).sort();
}
/**
 * Summe über den Inhalt, ohne was vom Zeitpunkt (VERSION) oder von der Packbibliothek (.br, .gz) abhängt. Zwei Rechner mit demselben Quellstand
 * erhalten dieselbe. Am entpackten Paket nachrechnen: grep -vE '\.(br|gz)$|  \./VERSION$' PRUEFSUMMEN | sha256sum
 */
export const contentSum = (list) => sha(list.split('\n').filter((l) => l && !/\.(br|gz)$|  \.\/VERSION$/.test(l)).map((l) => `${l}\n`).join(''));

/** Ein Kopf im Format ustar: Besitzer 0, ohne Namen, feste Zeit */
function header(path, size, mode, seconds, type) {
  const h = Buffer.alloc(512), put = (text, at, length) => { if (Buffer.byteLength(text) > length) throw new Error(`Zu lang für das Archiv: ${path}`); h.write(text, at); }, octal = (n, at, length) => put(`${n.toString(8).padStart(length - 1, '0')}\0`, at, length);
  let name = path, prefix = ''; if (Buffer.byteLength(name) > 100) { const cut = path.indexOf('/', path.length - 101); if (cut < 1) throw new Error(`Zu lang für das Archiv: ${path}`); prefix = path.slice(0, cut); name = path.slice(cut + 1); }
  put(name, 0, 100); octal(mode, 100, 8); octal(0, 108, 8); octal(0, 116, 8); octal(size, 124, 12); octal(seconds, 136, 12); h.fill(' ', 148, 156); put(type, 156, 1); put('ustar\x0000', 257, 8); put(prefix, 345, 155);
  octal(h.reduce((a, b) => a + b, 0), 148, 7); return h;
}
/** entries: { path, body, mode }; Ordner entstehen aus den Pfaden */
export function tar(entries, time) {
  const seconds = Math.floor(time / 1000), out = [], dirs = new Set();
  for (const { path, body, mode } of entries) {
    const parts = path.split('/'); for (let i = 1; i < parts.length; i++) { const d = `${parts.slice(0, i).join('/')}/`; if (!dirs.has(d)) { dirs.add(d); out.push(header(d, 0, 0o755, seconds, '5')); } }
    out.push(header(path, body.length, mode, seconds, '0'), body, Buffer.alloc((512 - (body.length % 512)) % 512));
  }
  out.push(Buffer.alloc(1024)); return Buffer.concat(out);
}
