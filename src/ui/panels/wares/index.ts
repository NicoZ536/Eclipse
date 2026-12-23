/**
 * Ausrüstungsbild als Element. Jedes Bild entsteht einmal je Grundform und liegt als Regel in einem eigenen Stylesheet: 200 Zellen teilen sich so wenige Bilder.
 * Zuerst steht das SVG da, gleich darauf ein fertiges Rasterbild – die Schraffur müsste der Browser sonst beim Rollen immer neu zeichnen.
 */
import type { ItemInstance } from '../../../contracts/meta';
import { h } from '../../core/dom';
import { itemIcon } from '../../core/format';
import { engraved } from '../../icons/icon';
import { lootSvg } from '../../icons/ware';
import { wareSvg } from './draw';

const PX = 264, known = new Map<string, boolean>(); let sheet: CSSStyleSheet | null = null;
const css = (v: string) => `url("${v}")`;
/** Eins nach dem anderen und nur in freien Augenblicken: Zusammen kosteten sie beim ersten Öffnen einen spürbaren Ruck. */
let line: Promise<void> = Promise.resolve();
const breath = () => new Promise<void>((go) => { if (typeof requestIdleCallback === 'function') requestIdleCallback(() => go(), { timeout: 600 }); else setTimeout(go, 60); });
async function flatten(rule: CSSStyleRule, src: string) {
  try {
    const img = new Image(PX, PX); img.src = src; await img.decode(); const c = document.createElement('canvas'); c.width = c.height = PX; c.getContext('2d')!.drawImage(img, 0, 0, PX, PX);
    const blob = await new Promise<Blob | null>((done) => c.toBlob(done)); if (!blob) return; const url = URL.createObjectURL(blob), ready = new Image(); ready.src = url; await ready.decode(); rule.style.backgroundImage = css(url);
  } catch { /* dann bleibt das SVG stehen */ }
}
function prepare(baseId: string): boolean {
  const svg = wareSvg(baseId) ?? lootSvg(baseId); if (!svg) return false; const src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  if (!sheet) { const el = h('style', { 'data-wares': true }) as unknown as HTMLStyleElement; document.head.append(el); sheet = el.sheet; } if (!sheet) return false;
  const i = sheet.insertRule(`.ware-${baseId}{background-image:${css(src)}}`, sheet.cssRules.length); const rule = sheet.cssRules[i] as CSSStyleRule; line = line.then(breath).then(() => flatten(rule, src)); return true;
}
/** Bilder vorab anlegen, damit das Gepäck beim ersten Öffnen nur noch zusammensetzt. Läuft in freien Augenblicken, ein Bild nach dem anderen. */
export function warmWares(items: Iterable<Pick<ItemInstance, 'baseId'>>): void { for (const id of new Set([...items].map((i) => i.baseId))) if (!known.has(id)) line = line.then(breath).then(() => { if (!known.has(id)) known.set(id, /^\w+$/.test(id) && prepare(id)); }); }
/** Bild eines Stücks; ohne eigenes Bild (fremde Grundform) sein gestochenes Zeichen. */
export function ware(it: Pick<ItemInstance, 'slot' | 'weapon' | 'baseId'>): HTMLElement {
  const id = it.baseId; let ok = known.get(id); if (ok === undefined) known.set(id, (ok = /^\w+$/.test(id) && prepare(id))); return ok ? h(`i.ware.ware-${id}`, { 'aria-hidden': 'true' }) : engraved(itemIcon(it));
}
