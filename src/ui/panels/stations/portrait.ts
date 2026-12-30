/** Bildnisse aus den Figuren des Spiels, gezeichnet von `src/ui/dev/portraits.mjs`. Sie laden erst, wenn sie zu sehen sind. */
import { figureOf } from '../../../data/npcs/book';
import { h } from '../../core/dom';

const FILES: Record<string, string> = import.meta.glob('./portraits/*.webp', { eager: true, query: '?url', import: 'default' });
const URLS = new Map(Object.entries(FILES).map(([file, url]) => [file.slice(file.lastIndexOf('/') + 1, -5), url]));
/** Adresse des Bildnisses; undefined, solange für diese Figur noch keines gezeichnet wurde */
export const portraitUrl = (id: string): string | undefined => URLS.get(looks(id));
/** Eigene Bewohner zeigen das Bildnis der Gestalt, die sie tragen */ const looks = (id: string) => (id.startsWith('npc_') ? `npc_${figureOf(id.slice(4))}` : id);
/** `src`: eigenes Bild statt des gezeichneten Bildnisses */
export function portrait(id: string, cls = '', lazy = false, src = portraitUrl(id)): HTMLElement | null {
  return src ? h('img', { class: `st-portrait ${cls}`, src, alt: '', draggable: 'false', decoding: 'async', loading: lazy ? 'lazy' : undefined }) : null;
}

/** Mitte des Gesichts im Bild, in Hundertsteln */
const FACE: Record<string, [number, number]> = { hero_guardian: [51, 20], hero_shade: [53, 12], hero_arcanist: [53, 29], hero_soulcaller: [70, 34], npc_brannoc: [60, 35], npc_corvin: [53, 29], npc_maera: [51, 30], npc_talla: [50, 15], npc_veyra: [52, 16], npc_ysolde: [45, 38], npc_guest_lodge: [50, 25] };
/** Nur das Gesicht, für kleine Felder */
export function face(id: string): HTMLElement | null { const at = FACE[looks(id)], img = at && portrait(id); return img ? h('span.st-face', { style: `--x:${-at![0]}%;--y:${-at![1]}%` }, img) : null; }
