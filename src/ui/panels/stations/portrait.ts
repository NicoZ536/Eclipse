/** Bildnisse aus den Figuren des Spiels, gezeichnet von `src/ui/dev/portraits.mjs`. Sie laden erst, wenn sie zu sehen sind. */
import { h } from '../../core/dom';

const FILES: Record<string, string> = import.meta.glob('./portraits/*.webp', { eager: true, query: '?url', import: 'default' });
const URLS = new Map(Object.entries(FILES).map(([file, url]) => [file.slice(file.lastIndexOf('/') + 1, -5), url]));
/** Adresse des Bildnisses; undefined, solange für diese Figur noch keines gezeichnet wurde */
export const portraitUrl = (id: string): string | undefined => URLS.get(id);
/** `src`: eigenes Bild statt des gezeichneten Bildnisses */
export function portrait(id: string, cls = '', lazy = false, src = portraitUrl(id)): HTMLElement | null {
  return src ? h('img', { class: `st-portrait ${cls}`, src, alt: '', draggable: 'false', decoding: 'async', loading: lazy ? 'lazy' : undefined }) : null;
}

/** Mitte des Gesichts im Bild, in Hundertsteln */
const FACE: Record<string, [number, number]> = { npc_brannoc: [60, 31], npc_corvin: [59, 27], npc_maera: [43, 26], npc_talla: [48, 19], npc_veyra: [54, 16], npc_ysolde: [44, 35], npc_guest_lodge: [47, 28] };
/** Nur das Gesicht, für kleine Felder */
export function face(id: string): HTMLElement | null { const at = FACE[id], img = at && portrait(id); return img ? h('span.st-face', { style: `--x:${-at![0]}%;--y:${-at![1]}%` }, img) : null; }
