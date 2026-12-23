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
