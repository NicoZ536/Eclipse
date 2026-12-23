import type { SettingsSave } from '../../../contracts/meta';
import type { Ui } from '../../core/ctx';
import { h, type Child } from '../../core/dom';

/** Eine Zeile: Beschriftung links, Regler rechts. `sync` liest den gültigen Wert neu ein. */
export interface Field { el: HTMLElement; sync(): void }
type Get<T> = (s: SettingsSave) => T;
type Set<T> = (s: SettingsSave, v: T) => void;

let nextId = 0;
const row = (label: string, hint: string | undefined, control: HTMLElement, cls = '') => { const id = `set-${++nextId}`; control.setAttribute('aria-labelledby', id); return h('div.set-row', { class: cls }, h('div.set-label', h('span', { id }, label), hint ? h('small', hint) : null), control); };

export function toggleField(ui: Ui, label: string, hint: string | undefined, get: Get<boolean>, set: Set<boolean>): Field {
  const read = () => get(ui.app.settings), b = h<HTMLButtonElement>('button.toggle', { type: 'button', role: 'switch', 'data-fk': label, onclick: (e: MouseEvent) => { e.stopPropagation(); flip(); } }, h('i'));
  const flip = () => { const v = !read(); ui.audio.ui(v ? 'ui_toggle_on' : 'ui_toggle_off'); ui.app.updateSettings((s) => set(s, v)); sync(); }, sync = () => b.setAttribute('aria-checked', String(read()));
  const el = row(label, hint, b, 'is-toggle'); el.addEventListener('click', flip); sync(); return { el, sync };
}

export interface SliderSpec { min: number; max: number; step: number; show(v: number): string; /** beim Loslassen */ done?(v: number): void }
export function sliderField(ui: Ui, label: string, hint: string | undefined, o: SliderSpec, get: Get<number>, set: Set<number>): Field {
  let dragging = false; const read = () => get(ui.app.settings), out = h('output');
  const paint = () => { out.textContent = o.show(+inp.value); inp.style.setProperty('--p', `${((+inp.value - o.min) / (o.max - o.min)) * 100}%`); };
  const release = () => { if (!dragging) return; dragging = false; sync(); };
  const inp = h<HTMLInputElement>('input', {
    type: 'range', min: o.min, max: o.max, step: o.step, 'data-fk': label, 'aria-label': label, onpointerdown: () => { dragging = true; }, onpointerup: release, onpointercancel: release, onblur: release,
    oninput: () => { paint(); const v = +inp.value; ui.audio.ui('ui_slide', (v - o.min) / (o.max - o.min)); ui.app.updateSettings((s) => set(s, v)); }, onchange: () => o.done?.(+inp.value),
  });
  // Während der Finger zieht, gehört der Regler dem Finger: fremde Aktualisierungen warten.
  const sync = () => { if (dragging) return; if (inp.value !== String(read())) inp.value = String(read()); paint(); };
  sync(); return { el: row(label, hint, h('div.slider', inp, out), 'is-slider'), sync };
}

export function choiceField<T extends string>(ui: Ui, label: string, hint: string | undefined, options: { id: T; label: string }[], get: Get<T>, set: Set<T>): Field {
  const read = () => get(ui.app.settings), items = options.map((o) => h('button', { type: 'button', role: 'radio', 'data-fk': `${label}-${o.id}`, onclick: () => { ui.audio.ui('ui_tab'); ui.app.updateSettings((s) => set(s, o.id)); sync(); } }, o.label));
  const sync = () => { const v = read(); options.forEach((o, i) => items[i]!.setAttribute('aria-checked', String(o.id === v))); };
  sync(); return { el: row(label, hint, h('div.segmented', { role: 'radiogroup' }, items), 'is-choice'), sync };
}

export const heading = (text: string, note?: string) => h('header.set-head', h('h3', text), note ? h('p', note) : null);
/** Gruppe aus Zeilen; liefert Element und gemeinsames Angleichen. */
export function group(title: string | null, fields: Field[], note?: string, tail?: Child): Field { return { el: h('section.set-group', title ? heading(title, note) : null, fields.map((f) => f.el), tail), sync: () => fields.forEach((f) => f.sync()) }; }
export const percent = (v: number) => `${Math.round(v * 100)} %`;
