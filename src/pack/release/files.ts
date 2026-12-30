/** Dateitypen am Inhalt erkennen, nie am Namen. Läuft auf dem Server beim Annehmen und im Editor, damit niemand erst nach dem Hochladen erfährt, was nicht geht. */
import type { ReleaseType } from '../../contracts/release';
import { svgFault } from '../shape/files';

/** Größte Kantenlänge eines Bildes: Wenige Bytes entpacken sich sonst zu Gigabytes im Speicher jedes Spielers */ export const PICTURE_MAX = 8192;
const /** Zeichnungen lädt der Browser als Text */ SVG_MAX = 2_000_000, /** Modelldatei des Spiels (render/imported/format) */ MODEL = 'RDM1';
const text = (b: Uint8Array, at: number, n: number) => String.fromCharCode(...b.subarray(at, at + n)), u32 = (b: Uint8Array, at: number, little = false) => new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(at, little), u16 = (b: Uint8Array, at: number, little = false) => new DataView(b.buffer, b.byteOffset, b.byteLength).getUint16(at, little);

function kindOf(b: Uint8Array): ReleaseType | null {
  if (b.length < 12) return null; const head = text(b, 0, 4);
  if (text(b, 1, 3) === 'PNG' && b[0] === 0x89) return 'png'; if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg'; if (head === 'RIFF') return text(b, 8, 4) === 'WEBP' ? 'webp' : text(b, 8, 4) === 'WAVE' ? 'wav' : null;
  if (head === 'OggS') return 'ogg'; if (text(b, 0, 3) === 'ID3' || (b[0] === 0xff && (b[1]! & 0xe0) === 0xe0 && (b[1]! & 0x06) !== 0 && (b[2]! & 0xf0) !== 0xf0)) return 'mp3'; if (text(b, 4, 4) === 'ftyp') return 'm4a'; if (head === 'wOF2') return 'woff2'; if (head === 'glTF') return 'glb'; if (head === MODEL) return 'bin';
  return /^\uFEFF?\s*(?:<\?xml[^>]*\?>\s*)?(?:<!--[^]*?-->\s*)*(?:<!DOCTYPE svg[^>[]*>\s*)?<svg[\s>]/i.test(new TextDecoder().decode(b.subarray(0, 4000))) ? 'svg' : null;
}
/** Maße eines Bildes; null = nicht zu lesen */
export function pictureSize(b: Uint8Array, type: ReleaseType): { w: number; h: number } | null {
  try {
    if (type === 'png') return text(b, 12, 4) === 'IHDR' ? { w: u32(b, 16), h: u32(b, 20) } : null;
    if (type === 'webp') { const k = text(b, 12, 4), u24 = (at: number) => b[at]! | (b[at + 1]! << 8) | (b[at + 2]! << 16); if (k === 'VP8X') return { w: u24(24) + 1, h: u24(27) + 1 }; if (k === 'VP8 ') return { w: u16(b, 26, true) & 0x3fff, h: u16(b, 28, true) & 0x3fff }; if (k === 'VP8L') { const v = u32(b, 21, true); return { w: (v & 0x3fff) + 1, h: ((v >>> 14) & 0x3fff) + 1 }; } return null; }
    for (let at = 2; at + 9 < b.length; ) { if (b[at] !== 0xff) return null; const m = b[at + 1]!; if (m === 0xff) { at++; continue; } if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { w: u16(b, at + 7), h: u16(b, at + 5) }; at += 2 + u16(b, at + 2); } return null;
  } catch { return null; }
}
/** Erkennt die Art der Datei und prüft, was je Art gefährlich wäre. `why` ist fertiger Text, der auf den Namen der Datei folgt. */
export function inspectFile(b: Uint8Array): { type: ReleaseType } | { why: string } {
  const type = kindOf(b); if (!type) return { why: 'ist keine Datei, die das Spiel kennt (Bild, Klang, Modell oder Schrift)' };
  if (type === 'png' || type === 'jpg' || type === 'webp') { const s = pictureSize(b, type); if (!s || !s.w || !s.h) return { why: 'ist als Bild unlesbar' }; if (s.w > PICTURE_MAX || s.h > PICTURE_MAX) return { why: `ist mit ${s.w} × ${s.h} Punkten zu groß, erlaubt sind ${PICTURE_MAX} je Seite` }; }
  if (type === 'svg') { if (b.length > SVG_MAX) return { why: 'ist als Zeichnung zu groß (höchstens 2 MB)' }; let s: string; try { s = new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return { why: 'ist nicht als UTF-8 gespeichert' }; } const why = svgFault(s); if (why) return { why }; }
  if (type === 'glb') { if (b.length < 20 || u32(b, 4, true) !== 2 || u32(b, 8, true) !== b.length || 20 + u32(b, 12, true) > b.length) return { why: 'ist als Modell beschädigt' }; if (/"uri"\s*:\s*"(?!data:)/.test(new TextDecoder().decode(b.subarray(20, 20 + u32(b, 12, true))))) return { why: 'verweist auf Dateien außerhalb' }; }
  if (type === 'bin') { const n = u32(b, 4, true); if (8 + n > b.length) return { why: 'ist als Modell beschädigt' }; try { JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(b.subarray(8, 8 + n))); } catch { return { why: 'ist als Modell beschädigt' }; } }
  return { type };
}
/** Welche Typen passen zu welcher Art von Eintrag (shape/assets)? */
export const FITS: Readonly<Record<string, readonly ReleaseType[]>> = { image: ['png', 'jpg', 'webp', 'svg'], sound: ['mp3', 'ogg', 'wav', 'm4a'], model: ['bin', 'glb'], font: ['woff2'] };
