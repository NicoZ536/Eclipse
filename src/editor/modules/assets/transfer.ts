import type { AssetKind } from '../../../pack/shape/assets';

/**
 * Datenformat zum Ziehen von Dateien und Bauteilen aus dem Asset Browser in andere Fenster (docs/debugging/klang-assets.md).
 *   Annehmen:  acceptAssets(el, { accept: (i) => i.kind === 'image', drop: (i) => feld.set(i.ref) })
 *   Anbieten:  el.addEventListener('dragstart', (e) => writeAssets(e.dataTransfer!, [...]))
 */
export const ASSET_MIME = 'application/x-eclipse-asset';
export interface AssetItem {
  /** Dateiarten, dazu Bauteile des Spiels ohne eigene Datei: Requisite, Figur, Bewegung, Partikelbild, Klangname */ kind: AssetKind | 'prop' | 'figure' | 'clip' | 'sprite' | 'soundname';
  /** Verweis, wie er in Projektabschnitte gehört: Projektpfad (`src/ui/…`, `public/…`), `asset:<Kennung>` oder Kennung des Bauteils (`campfire`, `lost`, `slam`) */ ref: string;
  /** Anzeigename */ name: string; /** Größe in m, falls bekannt: für die Vorschau beim Platzieren */ height?: number;
}
const KINDS = new Set(['image', 'sound', 'model', 'font', 'prop', 'figure', 'clip', 'sprite', 'soundname']);
/** Was gerade gezogen wird: Während `dragover` gibt der Browser den Inhalt noch nicht heraus. */ let carried: readonly AssetItem[] = [];
export const carriedAssets = () => carried;

export function writeAssets(dt: DataTransfer, items: readonly AssetItem[]): void {
  dt.setData(ASSET_MIME, JSON.stringify({ v: 1, items })); dt.setData('text/plain', items.map((i) => i.ref).join('\n')); dt.effectAllowed = 'copyLink'; carried = items; document.documentElement.classList.add('ed-dragging');
  const done = () => { carried = []; document.documentElement.classList.remove('ed-dragging'); removeEventListener('dragend', done, true); removeEventListener('drop', done, true); }; addEventListener('dragend', done, true); addEventListener('drop', () => setTimeout(done), { capture: true, once: true });
}
export function parseAssets(text: string): AssetItem[] { try { const o = JSON.parse(text) as { v?: number; items?: unknown[] }; if (o.v !== 1 || !Array.isArray(o.items)) return []; return o.items.flatMap((x) => { const i = x as Partial<AssetItem>; return typeof i.ref === 'string' && typeof i.name === 'string' && KINDS.has(String(i.kind)) ? [{ kind: i.kind!, ref: i.ref, name: i.name, ...(typeof i.height === 'number' ? { height: i.height } : {}) }] : []; }); } catch { return []; } }
export const readAssets = (dt: DataTransfer | null): AssetItem[] => (dt ? parseAssets(dt.getData(ASSET_MIME)) : []);

/** Macht ein Element zum Ziel. `files` nimmt auch Dateien vom Rechner an; ohne Angabe nur, was aus dem Editor kommt. */
export function acceptAssets(el: HTMLElement, o: { accept(i: AssetItem): boolean; drop(items: AssetItem[], e: DragEvent): void; files?(files: File[], e: DragEvent): void }): void {
  const fits = (e: DragEvent) => (e.dataTransfer?.types.includes(ASSET_MIME) ? !carried.length || carried.some(o.accept) : !!o.files && !!e.dataTransfer?.types.includes('Files')); let depth = 0; const mark = (on: boolean) => el.classList.toggle('as-over', on);
  el.addEventListener('dragenter', (e) => { if (fits(e)) { depth++; mark(true); e.preventDefault(); } }); el.addEventListener('dragleave', () => { depth = Math.max(0, depth - 1); if (!depth) mark(false); }); el.addEventListener('dragover', (e) => { if (!fits(e)) return; e.preventDefault(); e.stopPropagation(); e.dataTransfer!.dropEffect = 'copy'; });
  el.addEventListener('drop', (e) => { depth = 0; mark(false); if (!fits(e)) return; e.preventDefault(); e.stopPropagation(); const items = readAssets(e.dataTransfer).filter(o.accept); if (items.length) o.drop(items, e); else if (o.files && e.dataTransfer?.files.length) o.files([...e.dataTransfer.files], e); });
}
