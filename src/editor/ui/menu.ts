import { chordText } from '../core/keys';
import { h } from './dom';
import { icon } from './icons';

export interface MenuItem { label: string; icon?: string; key?: string; /** Erklärung beim Überfahren */ hint?: string; checked?: boolean; disabled?: boolean; danger?: boolean; run?(): void; items?: MenuItem[] | (() => MenuItem[]) }
export const LINE: MenuItem = { label: '-' };
let open: HTMLElement[] = []; /** Eintrag, aus dem das Menü dieser Ebene kam */ const heads: (HTMLElement | null)[] = []; let before: Element | null = null; /** Menüleiste: Pfeil nach links und rechts wechselt zum Nachbarn */ let beside: ((way: 1 | -1) => void) | null = null;

export function closeMenus(from = 0) { for (const m of open.splice(from)) m.remove(); if (!open.length) { removeEventListener('pointerdown', away, true); removeEventListener('keydown', keys, true); removeEventListener('blur', all); (before as HTMLElement | null)?.focus?.(); before = null; } }
const all = () => closeMenus(), away = (e: Event) => { if (!open.some((m) => m.contains(e.target as Node))) closeMenus(); };
const keys = (e: KeyboardEvent) => {
  const m = open[open.length - 1]; if (!m) return; if (type(m, e)) { e.preventDefault(); e.stopPropagation(); return; } const l = [...m.querySelectorAll<HTMLElement>(':scope > button:not(:disabled)')], i = l.indexOf(document.activeElement as HTMLElement);
  if (e.key === 'Escape') { const held = heads[open.length - 1]; closeMenus(open.length - 1); if (open.length) held?.focus(); } else if (e.key === 'ArrowDown') l[(i + 1) % l.length]?.focus(); else if (e.key === 'ArrowUp') l[(i - 1 + l.length) % l.length]?.focus(); else if (e.key === 'ArrowRight') { const b = document.activeElement as HTMLElement | null; if (b?.dataset.sub !== undefined) b.click(); else beside?.(1); } else if (e.key === 'ArrowLeft') { if (open.length > 1) { const held = heads[open.length - 1]; closeMenus(open.length - 1); held?.focus(); } else beside?.(-1); } else if (e.key === 'Home' || e.key === 'End') l[e.key === 'Home' ? 0 : l.length - 1]?.focus(); else if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Tab') return; else if (e.key !== 'Tab') return; else closeMenus(); e.preventDefault(); e.stopPropagation();
};
let typed = '', typedAt = 0;
/** Buchstaben springen zum Eintrag, der so beginnt. Sie gehören dem offenen Menü und lösen nie ein Kürzel des Editors aus. */
function type(m: HTMLElement, e: KeyboardEvent): boolean {
  if (e.key.length !== 1 || e.key === ' ' || e.ctrlKey || e.metaKey || e.altKey) return false; const now = performance.now(); typed = now - typedAt > 900 ? e.key : typed + e.key; typedAt = now; const q = typed.toLowerCase(), l = [...m.querySelectorAll<HTMLElement>(':scope > button:not(:disabled)')], names = l.map((b) => (b.querySelector('span')?.textContent ?? '').toLowerCase());
  const hit = names.findIndex((n) => n.startsWith(q)), i = hit >= 0 ? hit : names.findIndex((n) => n.includes(q)); l[i]?.focus(); return true;
}
/** Öffnet ein Menü an einer Stelle; es bleibt ganz im Bild. */
export function openMenu(items: MenuItem[], x: number, y: number, level = 0, sideways?: (way: 1 | -1) => void): void {
  if (!level) { closeMenus(); before = document.activeElement; beside = sideways ?? null; } else closeMenus(level); heads[level] = level ? (document.activeElement as HTMLElement | null) : null; const list = items.filter((it, i, a) => it.label !== '-' || (i > 0 && i < a.length - 1 && a[i - 1]!.label !== '-')); if (!list.length) return;
  const el = h('div.ed-menu', { role: 'menu' }, ...list.map((it) => {
    if (it.label === '-') return h('hr'); const sub = it.items;
    const b: HTMLElement = h('button', { type: 'button', role: 'menuitem', disabled: it.disabled, title: it.hint, class: it.danger ? 'danger' : '', 'data-sub': sub ? '' : undefined, onclick: () => { if (sub) return show(); closeMenus(); it.run?.(); } }, h('i', it.checked ? icon('check') : it.icon ? icon(it.icon) : null), h('span', it.label), it.key ? h('kbd', chordText(it.key)) : null, sub ? icon('right') : null);
    const show = () => { b.focus({ preventScroll: true }); const r = b.getBoundingClientRect(); openMenu(typeof sub === 'function' ? sub() : sub ?? [], r.right - 2, r.top - 4, level + 1); }; b.addEventListener('pointerenter', () => { if (sub) show(); else closeMenus(level + 1); }); return b;
  }));
  document.body.append(el); open.push(el); const r = el.getBoundingClientRect(), parent = open[level - 1]; /* rechts kein Platz: links neben das Menü davor, sonst verdeckte es dessen Einträge */ if (parent && x + r.width > innerWidth - 4) x = Math.max(4, parent.getBoundingClientRect().left - r.width + 2); el.style.left = `${Math.max(4, Math.min(x, innerWidth - r.width - 4))}px`; el.style.top = `${Math.max(4, Math.min(y, innerHeight - r.height - 4))}px`;
  if (!level) { addEventListener('pointerdown', away, true); addEventListener('keydown', keys, true); addEventListener('blur', all); } el.querySelector<HTMLElement>('button:not(:disabled)')?.focus({ preventScroll: true });
}
/** Kontextmenü eines Elements */
export function contextMenu(el: HTMLElement, items: (e: MouseEvent) => MenuItem[]) { el.addEventListener('contextmenu', (e) => { const l = items(e); if (!l.length) return; e.preventDefault(); e.stopPropagation(); openMenu(l, e.clientX, e.clientY); }); }
