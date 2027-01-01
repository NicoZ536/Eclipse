import { type Child, h as make } from '../../ui/core/dom';
import { mac, macWords } from '../core/mac';
import { icon } from './icons';
export type { Child };
/** In diesen Feldern ist der Text selbst die Angabe */ const RAW = /^(textarea|option|pre|code|style)\b/, SAID = ['title', 'aria-label', 'placeholder'];
const said = (c: Child): Child => (typeof c === 'string' ? macWords(c) : Array.isArray(c) ? c.map(said) : c);
/** `h('button.ed-btn', { onclick }, 'Text')`. Am Mac stehen Kürzel in Texten und Hinweisen so da wie auf seiner Tastatur. */
export const h: typeof make = !mac ? make : (tag, props, ...kids) => {
  const word = RAW.test(tag) ? (c: Child) => c : said; if (!props || typeof props !== 'object' || props instanceof Node || Array.isArray(props)) return make(tag, word(props as Child), ...kids.map(word));
  const p = { ...(props as Record<string, unknown>) }; for (const k of SAID) if (typeof p[k] === 'string') p[k] = macWords(p[k] as string); return make(tag, p, ...kids.map(word));
};
/** Für Texte, die nicht über `h` entstehen (`textContent`, `title = …`) */ export const keyed = (t: string): string => (mac ? macWords(t) : t);

/** Knopf mit Zeichen. Jeder hat einen Hinweistext, denn das Zeichen allein erklärt nichts. */
export function iconButton(name: string, title: string, run: (e: MouseEvent) => void, o: { active?: boolean; disabled?: boolean; cls?: string } = {}): HTMLButtonElement {
  return h<HTMLButtonElement>('button.ed-ib', { type: 'button', title, 'aria-label': title, 'aria-pressed': o.active === undefined ? undefined : String(o.active), disabled: o.disabled, class: o.cls ?? '', onclick: run }, icon(name));
}
export function button(label: string, run: (e: MouseEvent) => void, o: { icon?: string; primary?: boolean; danger?: boolean; disabled?: boolean; title?: string } = {}): HTMLButtonElement {
  return h<HTMLButtonElement>('button.ed-btn', { type: 'button', title: o.title, disabled: o.disabled, class: `${o.primary ? 'primary' : ''} ${o.danger ? 'danger' : ''}`, onclick: run }, o.icon ? icon(o.icon) : null, label);
}
export const clear = (el: HTMLElement, ...kids: Child[]) => { el.replaceChildren(); for (const k of kids.flat(5) as (Node | string | null)[]) if (k !== null && k !== undefined && (k as unknown) !== false) el.append(mac && typeof k === 'string' && !RAW.test(el.localName) ? macWords(k) : k); };
/** Zieht mit dem Zeiger, bis er losgelassen wird; Escape bricht ab. */
export function drag(e: PointerEvent, move: (dx: number, dy: number, e: PointerEvent) => void, end?: (canceled: boolean, e: PointerEvent | null) => void): void {
  const x = e.clientX, y = e.clientY, doc = document.documentElement; doc.classList.add('ed-dragging'); let over = false;
  const go = (m: PointerEvent) => { if (m.pointerId === e.pointerId) move(m.clientX - x, m.clientY - y, m); }, stop = (canceled: boolean, m: PointerEvent | null) => { if (over) return; over = true; doc.classList.remove('ed-dragging'); removeEventListener('pointermove', go, true); removeEventListener('pointerup', up, true); removeEventListener('pointercancel', no, true); removeEventListener('keydown', esc, true); end?.(canceled, m); };
  const up = (m: PointerEvent) => { if (m.pointerId === e.pointerId) stop(false, m); }, no = (m: PointerEvent) => { if (m.pointerId === e.pointerId) stop(true, m); }, esc = (k: KeyboardEvent) => { if (k.key === 'Escape') { k.preventDefault(); k.stopPropagation(); stop(true, null); } };
  addEventListener('pointermove', go, true); addEventListener('pointerup', up, true); addEventListener('pointercancel', no, true); addEventListener('keydown', esc, true);
}
/** Lädt eine Datei auf den Rechner herunter. */
export function download(name: string, data: BlobPart, type = 'application/json'): void { const a = document.createElement('a'), url = URL.createObjectURL(new Blob([data], { type })); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30_000); }
/** Lässt Dateien auswählen; leer = abgebrochen. Das Feld steht im Dokument: Ein loses räumt Safari sonst mitsamt der Auswahl weg. */
export function chooseFiles(accept: string, many = false): Promise<File[]> { return new Promise((ok) => { const i = document.createElement('input'), done = (l: File[]) => { i.remove(); ok(l); }; i.type = 'file'; i.accept = accept; i.multiple = many; i.hidden = true; i.onchange = () => done([...(i.files ?? [])]); i.oncancel = () => done([]); document.body.append(i); i.click(); }); }
/** Lässt eine Datei auswählen; null = abgebrochen */
export const chooseFile = async (accept: string): Promise<File | null> => (await chooseFiles(accept))[0] ?? null;
/** Text in die Zwischenablage. Ein Versprechen darf erst später fertig werden (Antwort des Servers): Safari erlaubt Kopieren nur in der Geste selbst und bekommt darum das Versprechen gleich mit. Ergebnis: hat es geklappt? */
export async function copyText(from: string | Promise<string>): Promise<boolean> {
  const { clipboard } = navigator; if (!clipboard) return false;
  if (typeof from !== 'string' && typeof ClipboardItem === 'function' && clipboard.write) try { await clipboard.write([new ClipboardItem({ 'text/plain': from.then((t) => new Blob([t], { type: 'text/plain' })) })]); return true; } catch { /* unten noch einmal, wenn der Text da ist */ }
  try { await clipboard.writeText(await from); return true; } catch { return false; }
}
