import { type Child, h } from '../../ui/core/dom';
import { icon } from './icons';
export { h, type Child };

/** Knopf mit Zeichen. Jeder hat einen Hinweistext, denn das Zeichen allein erklärt nichts. */
export function iconButton(name: string, title: string, run: (e: MouseEvent) => void, o: { active?: boolean; disabled?: boolean; cls?: string } = {}): HTMLButtonElement {
  return h<HTMLButtonElement>('button.ed-ib', { type: 'button', title, 'aria-label': title, 'aria-pressed': o.active === undefined ? undefined : String(o.active), disabled: o.disabled, class: o.cls ?? '', onclick: run }, icon(name));
}
export function button(label: string, run: (e: MouseEvent) => void, o: { icon?: string; primary?: boolean; danger?: boolean; disabled?: boolean; title?: string } = {}): HTMLButtonElement {
  return h<HTMLButtonElement>('button.ed-btn', { type: 'button', title: o.title, disabled: o.disabled, class: `${o.primary ? 'primary' : ''} ${o.danger ? 'danger' : ''}`, onclick: run }, o.icon ? icon(o.icon) : null, label);
}
export const clear = (el: HTMLElement, ...kids: Child[]) => { el.replaceChildren(); for (const k of kids.flat(5) as (Node | string | null)[]) if (k !== null && k !== undefined && (k as unknown) !== false) el.append(k); };
/** Zieht mit dem Zeiger, bis er losgelassen wird; Escape bricht ab. */
export function drag(e: PointerEvent, move: (dx: number, dy: number, e: PointerEvent) => void, end?: (canceled: boolean, e: PointerEvent | null) => void): void {
  const x = e.clientX, y = e.clientY, doc = document.documentElement; doc.classList.add('ed-dragging'); let over = false;
  const go = (m: PointerEvent) => { if (m.pointerId === e.pointerId) move(m.clientX - x, m.clientY - y, m); }, stop = (canceled: boolean, m: PointerEvent | null) => { if (over) return; over = true; doc.classList.remove('ed-dragging'); removeEventListener('pointermove', go, true); removeEventListener('pointerup', up, true); removeEventListener('pointercancel', no, true); removeEventListener('keydown', esc, true); end?.(canceled, m); };
  const up = (m: PointerEvent) => { if (m.pointerId === e.pointerId) stop(false, m); }, no = (m: PointerEvent) => { if (m.pointerId === e.pointerId) stop(true, m); }, esc = (k: KeyboardEvent) => { if (k.key === 'Escape') { k.preventDefault(); k.stopPropagation(); stop(true, null); } };
  addEventListener('pointermove', go, true); addEventListener('pointerup', up, true); addEventListener('pointercancel', no, true); addEventListener('keydown', esc, true);
}
/** Lädt eine Datei auf den Rechner herunter. */
export function download(name: string, data: BlobPart, type = 'application/json'): void { const a = document.createElement('a'), url = URL.createObjectURL(new Blob([data], { type })); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30_000); }
/** Lässt eine Datei auswählen; null = abgebrochen */
export function chooseFile(accept: string): Promise<File | null> { return new Promise((ok) => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.onchange = () => ok(i.files?.[0] ?? null); i.oncancel = () => ok(null); i.click(); }); }
