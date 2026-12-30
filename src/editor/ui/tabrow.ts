import { button, clear, h } from './dom';
import { openMenu } from './menu';

export interface TabItem { id: string; label: string; hint?: string; /** kleine Zahl dahinter */ badge?: string }
/** Reiter einer Ansicht in genau einer Zeile: Was nicht hineinpasst, steht im Menü „Mehr“. Der gewählte Reiter bleibt immer sichtbar. */
export function tabRow(label: string, pick: (id: string) => void): { el: HTMLElement; set(items: TabItem[], active: string): void; dispose(): void } {
  const el = h('nav.ed-tabrow', { role: 'tablist', 'aria-label': label }); let items: TabItem[] = [], active = '', drawn = '';
  const tab = (t: TabItem) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(t.id === active), title: t.hint, onclick: () => pick(t.id) }, t.label, t.badge ? h('small', t.badge) : null);
  const draw = () => {
    clear(el, ...items.map(tab)); if (!el.clientWidth || el.scrollWidth <= el.clientWidth) return; const more = button('Mehr', (e) => { const l = items.filter((t) => rest.has(t.id)), r = (e.currentTarget as HTMLElement).getBoundingClientRect(); openMenu(l.map((t) => ({ label: t.badge ? `${t.label} (${t.badge})` : t.label, run: () => pick(t.id) })), r.left, r.bottom + 2); }, { icon: 'down', title: 'Weitere Ansichten' }), rest = new Set<string>(), tabs = [...el.children] as HTMLElement[]; el.append(more);
    for (let i = items.length - 1; i >= 0 && el.scrollWidth > el.clientWidth; i--) { if (items[i]!.id === active) continue; tabs[i]!.remove(); rest.add(items[i]!.id); }
  };
  const sizes = new ResizeObserver(() => draw()); sizes.observe(el);
  return { el, set(l, a) { const key = JSON.stringify([l, a]); if (key === drawn) return; drawn = key; items = l; active = a; draw(); }, dispose: () => sizes.disconnect() };
}
