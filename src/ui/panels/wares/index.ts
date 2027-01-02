/**
 * Ausrüstungsbild als Element. Jedes Bild entsteht einmal je Grundform und liegt als Regel in einem eigenen Stylesheet: 200 Zellen teilen sich so wenige Bilder.
 * Zuerst steht das SVG da, gleich darauf ein fertiges Rasterbild – die Schraffur müsste der Browser sonst beim Rollen immer neu zeichnen.
 */
import type { ItemInstance } from '../../../contracts/meta';
import { h } from '../../core/dom';
import { itemIcon } from '../../core/format';
import { engraved } from '../../icons/icon';
import { whenSettled } from '../../icons/outline';
import { hasMotif, motif } from './draw';

const PX = 264, known = new Map<string, boolean>(); let sheet: CSSStyleSheet | null = null;
const css = (v: string) => `url("${v}")`;
/** Eins nach dem anderen und nur in freien Augenblicken: Zusammen kosteten sie beim ersten Öffnen einen spürbaren Ruck. */
let line: Promise<void> = Promise.resolve();
/** Wartet auf einen freien Augenblick */
export const breath = () => new Promise<void>((go) => { if (typeof requestIdleCallback === 'function') requestIdleCallback(() => go(), { timeout: 600 }); else setTimeout(go, 60); });
const mark = (from: number) => { if (import.meta.env.DEV) performance.measure('bild', { start: from }); }; // misst e2e/beute.mjs
/** Jede Änderung am Stylesheet lässt den Browser alle Zellen neu berechnen: Fertige Rasterbilder werden gesammelt und schubweise eingesetzt. */
const done: [CSSStyleRule, string][] = [], BATCH = 16; let pending = 0;
function swap() { for (const [rule, url] of done.splice(0)) { const old = /blob:[^"')]+/.exec(rule.style.backgroundImage)?.[0]; rule.style.backgroundImage = css(url); if (old) URL.revokeObjectURL(old); } }
async function flatten(rule: CSSStyleRule, src: string) {
  try {
    const img = new Image(PX, PX); img.src = src; await img.decode(); const from = performance.now(), c = document.createElement('canvas'); c.width = c.height = PX; c.getContext('2d')!.drawImage(img, 0, 0, PX, PX); mark(from);
    const blob = await new Promise<Blob | null>((go) => c.toBlob(go)); if (blob) { const url = URL.createObjectURL(blob), ready = new Image(); ready.src = url; await ready.decode(); done.push([rule, url]); }
  } catch { /* dann bleibt das SVG stehen */ }
  if (--pending === 0 || done.length >= BATCH) swap();
}
/** Wartende Bilder in der Reihenfolge, in der das Fenster sie verlangt: Sichtbares zuerst. Gezeichnet wird in kurzen Schritten nach dem Aufbau des Fensters, 200 Stücke auf einmal hielten es beim ersten Öffnen spürbar auf. */
const due: string[] = [], drawn: [id: string, svg: string][] = [], SLICE = 6; let busy = false, /** Schub ist angemeldet */ hung = false;
function hang() {
  if (!sheet) { const el = h('style', { 'data-wares': true }) as unknown as HTMLStyleElement; document.head.append(el); sheet = el.sheet; } if (!sheet) return;
  // Als Blob lädt der Browser das SVG nebenher; eine eingebettete Adresse entpackte er mitten in der Stilberechnung. Zum Rastern bleibt sie nötig, Safari sperrt sonst die Leinwand.
  for (const [id, svg] of drawn.splice(0)) { const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })), rule = sheet.cssRules[sheet.insertRule(`.ware-${id}{background-image:${css(url)}}`, sheet.cssRules.length)] as CSSStyleRule; pending++; line = line.then(breath).then(() => flatten(rule, `data:image/svg+xml,${encodeURIComponent(svg)}`)); }
}
function work() {
  const from = performance.now(); while (due.length && performance.now() - from < SLICE) { const id = due.shift()!, svg = motif(id); if (svg) drawn.push([id, svg]); } mark(from);
  const full = drawn.length >= BATCH || !due.length; if (full) hang();
  if (due.length) setTimeout(work, full ? 30 : 0); else busy = false; // nach jedem Schub kommt ein Bild auf den Schirm
}
/** Merkt ein Bild vor; `false`, wenn es zu dieser Grundform keines gibt */
function want(id: string): boolean {
  let ok = known.get(id); if (ok !== undefined) return ok; ok = /^\w+$/.test(id) && hasMotif(id); known.set(id, ok);
  // Fehlen die Umrisse seiner Art noch, reiht sich das Zeichen nach ihrer Ankunft ein und die Zelle füllt sich von selbst; eine spätere Regel ersetzt die frühere
  if (ok) whenSettled(id, () => { due.push(id); if (!busy) { busy = true; setTimeout(work); } }); return ok;
}
/** Was gleich zu sehen ist, wird sofort gezeichnet: Leere Zellen fallen mehr auf als ein paar Millisekunden. Das Gepäck füllt nur sichtbare Zellen, der Rest kommt über `warmWares`. */
function now(id: string): boolean {
  if (!want(id)) return false; const at = due.indexOf(id); if (at < 0) return true;
  due.splice(at, 1); const svg = motif(id); if (svg) { drawn.push([id, svg]); if (!hung) { hung = true; queueMicrotask(() => { hung = false; hang(); }); } } return true;
}
/** Bilder vorab anlegen, damit das Gepäck beim ersten Öffnen nur noch zusammensetzt. Läuft in freien Augenblicken, ein Bild nach dem anderen. */
export function warmWares(items: Iterable<Pick<ItemInstance, 'baseId'>>): void { for (const id of new Set([...items].map((i) => i.baseId))) if (!known.has(id)) line = line.then(breath).then(() => { want(id); }); }
/** Bild eines Stücks; ohne eigenes Bild (fremde Grundform) sein gestochenes Zeichen. */
export function ware(it: Pick<ItemInstance, 'slot' | 'weapon' | 'baseId'>): HTMLElement { return now(it.baseId) ? h(`i.ware.ware-${it.baseId}`, { 'aria-hidden': 'true' }) : engraved(itemIcon(it)); }
