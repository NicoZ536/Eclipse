/** Kurze Rückmeldungen im Gepäck: Ein Stück fliegt an seinen Platz, Zerlegtes zerspringt. Nur Bewegung und Deckkraft, danach ist alles wieder weg. */
import type { Ui } from '../../core/ctx';

const calm = (ui: Ui) => ui.root.classList.contains('reduced');
function ghost(ui: Ui, cell: Element, r: DOMRect): HTMLElement { const g = cell.cloneNode(true) as HTMLElement; g.removeAttribute('data-fk'); g.setAttribute('aria-hidden', 'true'); g.setAttribute('inert', ''); g.classList.add('bag-ghost'); g.style.cssText += `;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`; ui.root.append(g); return g; }
const play = (g: HTMLElement, frames: Keyframe[], o: KeyframeAnimationOptions) => { const a = g.animate?.(frames, { fill: 'both', ...o }); if (!a) return g.remove(); a.onfinish = a.oncancel = () => g.remove(); };
/** Vor dem Neuaufbau aufrufen: merkt sich, wo die Zelle stand. Das Ergebnis schickt sie an ihr Ziel. */
export function flight(ui: Ui, cell: Element | null | undefined): (to: HTMLElement | null) => void {
  if (!cell || calm(ui)) return () => {}; const from = cell.getBoundingClientRect(), copy = cell.cloneNode(true) as Element;
  return (to) => {
    if (!to) return; const r = to.getBoundingClientRect(); if (!r.width || !from.width) return; const dx = r.left + r.width / 2 - from.left - from.width / 2, dy = r.top + r.height / 2 - from.top - from.height / 2;
    play(ghost(ui, copy, from), [{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px,${dy}px) scale(${(r.width / from.width).toFixed(3)})`, opacity: 0.9 }], { duration: 230, easing: 'cubic-bezier(.3,.1,.2,1)' });
    to.animate?.([{ boxShadow: '0 0 0 0 #ffd58a' }, { boxShadow: '0 0 0 5px #ffd58a00' }], { duration: 420, delay: 200, easing: 'ease-out' });
  };
}
/** Zerlegte oder verkaufte Stücke lösen sich auf; höchstens ein Dutzend, und nur was zu sehen war. */
export function dissolve(ui: Ui, cells: readonly Element[], box: Element | null): void {
  if (calm(ui) || !box) return; const b = box.getBoundingClientRect();
  cells.map((c) => [c, c.getBoundingClientRect()] as const).filter(([, r]) => r.width && r.bottom > b.top && r.top < b.bottom).slice(0, 12).forEach(([c, r], i) => play(ghost(ui, c, r), [{ transform: 'none', opacity: 1 }, { transform: 'scale(1.06)', opacity: 1, offset: 0.25 }, { transform: 'translateY(10px) scale(.82) rotate(-3deg)', opacity: 0 }], { duration: 260, delay: i * 14, easing: 'ease-in' }));
}
