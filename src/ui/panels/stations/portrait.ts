/** Bildnisse aus den Figuren des Spiels, gezeichnet von `src/ui/dev/portraits.mjs`. Sie laden erst, wenn sie zu sehen sind. */
import { h } from '../../core/dom';

const FILES: Record<string, string> = import.meta.glob('./portraits/*.webp', { eager: true, query: '?url', import: 'default' });
const URLS = new Map(Object.entries(FILES).map(([file, url]) => [file.slice(file.lastIndexOf('/') + 1, -5), url]));
/** Adresse des Bildnisses; undefined, solange für diese Figur noch keines gezeichnet wurde */
export const portraitUrl = (id: string): string | undefined => URLS.get(id);
export function portrait(id: string, cls = '', lazy = false): HTMLElement | null {
  const src = portraitUrl(id); return src ? h('img', { class: `st-portrait ${cls}`, src, alt: '', draggable: 'false', decoding: 'async', loading: lazy ? 'lazy' : undefined }) : null;
}
