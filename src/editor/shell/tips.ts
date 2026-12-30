import { clear, h } from '../ui/dom';

/** Hinweistexte für den ganzen Editor: Abgeschnittenes zeigt beim Überfahren den vollen Text, und was nur aus einem Zeichen besteht, erklärt sich auch dem, der mit der Tastatur hinkommt. */
export function tips(): void {
  const own = new WeakSet<Element>(), tip = h('div.ed-hint.ed-keytip', { hidden: true, 'aria-hidden': 'true' }), hide = () => { tip.hidden = true; }; document.body.append(tip);
  addEventListener('pointerover', (e) => { const x = e.target as HTMLElement | null; if (!x?.closest || x.matches('input, textarea, select') || (x.closest('[title]') && !own.has(x))) return; const cut = x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).overflowX !== 'visible' && x.childElementCount < 4; if (cut) { own.add(x); x.title = x.textContent!.trim().slice(0, 300); } else if (own.has(x)) { own.delete(x); x.removeAttribute('title'); } });
  addEventListener('focusin', (e) => { const x = e.target as HTMLElement; hide(); if (!x.title || !x.matches(':focus-visible') || x.textContent?.trim() || x.matches('input, textarea, select, .ed-bar')) return; clear(tip, x.title); tip.hidden = false; const r = x.getBoundingClientRect(); tip.style.left = `${Math.max(6, Math.min(r.left, innerWidth - tip.offsetWidth - 6))}px`; tip.style.top = `${r.bottom + tip.offsetHeight + 10 > innerHeight ? r.top - tip.offsetHeight - 6 : r.bottom + 6}px`; });
  addEventListener('focusout', hide); addEventListener('pointerdown', hide, true); addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); }, true);
}
