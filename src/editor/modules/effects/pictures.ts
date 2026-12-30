import type { Desk } from './desk';
import { openMenu } from '../../ui/menu';
import { h } from '../../ui/dom';

/** Namen der Atlasfelder in der Dateiverwaltung */
const NAMES: Record<number, string> = { 0: 'glow', 1: 'smoke', 2: 'streak', 3: 'star', 4: 'ring', 5: 'leaf', 6: 'shard', 7: 'flame', 8: 'impact', 9: 'bolt', 10: 'rune', 11: 'splat', 12: 'bubble', 13: 'ash', 14: 'soft', 15: 'cracks', 20: 'hew', 21: 'crash', 22: 'shield', 23: 'claw', 24: 'whirl', 25: 'cure', 26: 'sun', 27: 'soul' };
const cache = new Map<number, HTMLCanvasElement>();
/** Vorschaubild eines Teilchens, aus dem Atlas des laufenden Spiels gelesen; Bodenformen, die der Shader rechnet, haben keines */
export function picture(desk: Desk, id: number): HTMLCanvasElement | null {
  const name = NAMES[id]; if (!name) return null; let c = cache.get(id);
  if (!c) { try { c = document.createElement('canvas'); c.width = c.height = 48; desk.ctx.game.need().part<{ drawSprite(id: string, c: HTMLCanvasElement): void }>('assets').drawSprite(name, c); cache.set(id, c); } catch { return null; } }
  const copy = h<HTMLCanvasElement>('canvas.fx-pic', { width: c.width, height: c.height, 'aria-hidden': 'true' }); copy.getContext('2d')!.drawImage(c, 0, 0); return copy;
}
/** Klappt unter einem Knopf ein Raster aus Bildern auf. */
export function openPictures(at: HTMLElement, desk: Desk, options: readonly (readonly [number | string, string])[], now: number, pick: (id: number) => void): void {
  document.querySelector('.fx-pics')?.remove(); openMenu([], 0, 0); const box = h('div.fx-pics', { role: 'listbox', 'aria-label': 'Bild wählen' }, ...options.map(([id, name]) => h('button', { type: 'button', role: 'option', 'aria-selected': String(id === now), title: name, onclick: () => { shut(); pick(id as number); } }, picture(desk, id as number) ?? h('span.fx-pic'), h('small', name))));
  const shut = () => { box.remove(); removeEventListener('pointerdown', away, true); removeEventListener('keydown', key, true); }, away = (e: Event) => { if (!box.contains(e.target as Node)) shut(); }, key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); shut(); at.focus(); } };
  document.body.append(box); const r = at.getBoundingClientRect(), b = box.getBoundingClientRect(); box.style.left = `${Math.max(6, Math.min(r.left, innerWidth - b.width - 6))}px`; box.style.top = `${r.bottom + b.height + 8 > innerHeight ? Math.max(6, r.top - b.height - 4) : r.bottom + 4}px`; addEventListener('pointerdown', away, true); addEventListener('keydown', key, true); box.querySelector<HTMLElement>('[aria-selected=true]')?.focus();
}
