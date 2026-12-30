import type { AssetKind } from '../../../pack/shape/assets';

/** Erkennt eine Datei am Inhalt, nicht am Namen. Reine Rechnung. */
export interface Known { kind: AssetKind; ext: string; mime: string }
export const ACCEPT = { image: '.png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml', sound: '.wav,.mp3,.ogg,.m4a,audio/*', model: '.glb,model/gltf-binary', font: '.woff2,font/woff2' } as const;
export const ACCEPT_ALL = Object.values(ACCEPT).join(',');
export const WHAT: Record<AssetKind, string> = { image: 'Bilder (PNG, JPG, WebP, SVG)', sound: 'Klänge (WAV, MP3, OGG, M4A)', model: 'Modelle (GLB)', font: 'Schriften (WOFF2)' };
const latin = (b: Uint8Array, a: number, z: number) => String.fromCharCode(...b.subarray(a, z));

export function sniff(b: Uint8Array): Known | null {
  if (b.length < 4) return null; const s4 = latin(b, 0, 4), at8 = latin(b, 8, 12);
  if (b[0] === 0x89 && latin(b, 1, 4) === 'PNG') return { kind: 'image', ext: 'png', mime: 'image/png' }; if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { kind: 'image', ext: 'jpg', mime: 'image/jpeg' }; if (s4 === 'RIFF' && at8 === 'WEBP') return { kind: 'image', ext: 'webp', mime: 'image/webp' };
  if (s4 === 'RIFF' && at8 === 'WAVE') return { kind: 'sound', ext: 'wav', mime: 'audio/wav' }; if (s4 === 'OggS') return { kind: 'sound', ext: 'ogg', mime: 'audio/ogg' }; if (latin(b, 4, 8) === 'ftyp') return /^(M4A|M4B|mp4|isom|dash|iso)/i.test(at8) ? { kind: 'sound', ext: 'm4a', mime: 'audio/mp4' } : null; if (latin(b, 0, 3) === 'ID3' || (b[0] === 0xff && (b[1]! & 0xe6) === 0xe2)) return { kind: 'sound', ext: 'mp3', mime: 'audio/mpeg' };
  if (s4 === 'glTF') return { kind: 'model', ext: 'glb', mime: 'model/gltf-binary' }; if (s4 === 'RDM1') return { kind: 'model', ext: 'bin', mime: 'application/octet-stream' }; if (s4 === 'wOF2') return { kind: 'font', ext: 'woff2', mime: 'font/woff2' };
  const head = new TextDecoder().decode(b.subarray(0, 4096)); if (/^\uFEFF?\s*(<\?xml[^>]*>\s*)?(<!--[^]*?-->\s*)*(<!DOCTYPE svg[^>]*>\s*)?<svg[\s>]/i.test(head)) return { kind: 'image', ext: 'svg', mime: 'image/svg+xml' }; return null;
}
/** Was an einer fremden Datei stört, in Worten, die weiterhelfen */
export function refuse(name: string, b: Uint8Array): string {
  const ext = /\.([a-z0-9]+)$/i.exec(name)?.[1]?.toLowerCase() ?? '', s4 = latin(b, 0, Math.min(4, b.length)); if (!b.length) return `„${name}“ ist leer.`;
  const hint: Record<string, string> = { fbx: 'FBX kann der Editor nicht lesen. Exportiere das Modell als GLB.', obj: 'OBJ kann der Editor nicht lesen. Exportiere das Modell als GLB.', blend: 'Exportiere das Modell in Blender über Datei › Exportieren › glTF als GLB.', gltf: 'Bitte als GLB exportieren: Dann steckt alles in einer Datei.', ttf: 'Schriften müssen als WOFF2 vorliegen.', otf: 'Schriften müssen als WOFF2 vorliegen.', woff: 'Bitte die neuere Fassung WOFF2 nehmen.', gif: 'GIF gibt es im Spiel nicht. Speichere das Bild als PNG oder WebP.', heic: 'HEIC kann der Browser nicht zeigen. Speichere das Bild als JPG oder PNG.', psd: 'Speichere das Bild als PNG.', tif: 'Speichere das Bild als PNG.', tiff: 'Speichere das Bild als PNG.', flac: 'Speichere den Klang als WAV oder MP3.', aiff: 'Speichere den Klang als WAV oder MP3.' };
  if (hint[ext]) return `„${name}“ passt nicht. ${hint[ext]}`; if (ext in { png: 1, jpg: 1, jpeg: 1, webp: 1, svg: 1, wav: 1, mp3: 1, ogg: 1, m4a: 1, glb: 1, woff2: 1 }) return `„${name}“ ist beschädigt oder trägt die falsche Endung (Anfang: „${s4.replace(/[^\x20-\x7e]/g, '·')}“).`; return `„${name}“ kann der Editor nicht einführen. Möglich sind ${Object.values(WHAT).join(', ')}.`;
}
/** SVG darf zeichnen, aber nichts ausführen und nichts aus dem Netz holen. null = in Ordnung */
export function svgFault(text: string): string | null {
  if (/<script[\s>/]/i.test(text)) return 'enthält ein Programm (script)'; if (/\son[a-z]+\s*=/i.test(text)) return 'enthält ausführbare Ereignisse (on…)'; if (/<foreignObject[\s/>]/i.test(text)) return 'enthält eingebettetes HTML'; if (/javascript:/i.test(text)) return 'enthält einen ausführbaren Verweis'; if (/<!ENTITY/i.test(text)) return 'enthält Ersetzungen (ENTITY)';
  if (/(?:href|src)\s*=\s*["']\s*(?!#|data:image\/(?:png|jpeg|webp);)[^"'\s]/i.test(text) || /url\(\s*["']?(?!#|data:image)[^)]/i.test(text) || /@import/i.test(text)) return 'verweist auf Dateien außerhalb'; return null;
}
/** Lesbarer Name ohne Endung */ export const plainName = (file: string) => (file.replace(/\.[a-z0-9]{1,5}$/i, '').trim() || 'Datei').slice(0, 80);
