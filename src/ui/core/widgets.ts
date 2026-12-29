import type { UiSound } from '../../contracts/app';
import type { Ui } from './ctx';
import { h, type Child } from './dom';
import { icon } from '../icons/icon';

interface BtnOpts { icon?: string; tone?: 'primary' | 'ghost' | 'danger' | 'quiet'; disabled?: boolean; title?: string; fk?: string; cls?: string; sound?: false }
export function btn(ui: Ui, label: Child, onclick: (e: MouseEvent) => void, o: BtnOpts = {}): HTMLButtonElement {
  return h<HTMLButtonElement>(`button.btn${o.tone ? '.' + o.tone : ''}`, {
    type: 'button', disabled: o.disabled, title: o.title, 'aria-label': o.title, 'data-fk': o.fk, class: o.cls,
    onclick: (e: MouseEvent) => { if (o.sound !== false) ui.click(); onclick(e); },
  }, o.icon ? icon(o.icon) : null, label ? h('span', label) : null);
}
/** `sound`: eigener Klang; null, wenn schon die Handlung klingt */
export const iconBtn = (ui: Ui, name: string, title: string, onclick: () => void, cls = '', sound?: UiSound | null) =>
  h<HTMLButtonElement>('button.icon-btn', { type: 'button', title, 'aria-label': title, class: cls, onclick: () => { if (sound) ui.audio.ui(sound); else if (sound === undefined) ui.click(); onclick(); } }, icon(name));

export function toggle(ui: Ui, value: boolean, set: (v: boolean) => void, label: string) {
  const b = h<HTMLButtonElement>('button.toggle', { type: 'button', role: 'switch', 'aria-checked': String(value), 'aria-label': label, 'data-fk': 'tg-' + label, onclick: () => { value = !value; ui.audio.ui(value ? 'ui_toggle_on' : 'ui_toggle_off'); b.setAttribute('aria-checked', String(value)); set(value); } }, h('i'));
  return b;
}
export function slider(value: number, o: { min: number; max: number; step: number; label: string; show(v: number): string }, set: (v: number) => void) {
  const out = h('output', o.show(value));
  const paint = () => inp.style.setProperty('--p', `${((+inp.value - o.min) / (o.max - o.min)) * 100}%`);
  const inp = h<HTMLInputElement>('input', { type: 'range', min: o.min, max: o.max, step: o.step, value, 'aria-label': o.label, 'data-fk': 'sl-' + o.label, oninput: () => { out.textContent = o.show(+inp.value); paint(); set(+inp.value); } });
  paint(); return h('div.slider', inp, out);
}
export function segmented<T extends string>(ui: Ui, options: { id: T; label: string }[], value: T, set: (v: T) => void, label: string) {
  return h('div.segmented', { role: 'radiogroup', 'aria-label': label }, options.map((x) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(x.id === value), 'data-fk': `${label}-${x.id}`, onclick: () => { ui.audio.ui('ui_tab'); set(x.id); } }, x.label)));
}
export function tabs<T extends string>(ui: Ui, list: { id: T; label: string; icon: string; badge?: number }[], value: T, set: (v: T) => void) {
  return h('nav.tabs', { role: 'tablist', 'data-keep': 'tabs' }, list.map((t) => h('button.tab', { type: 'button', role: 'tab', 'aria-selected': String(t.id === value), 'data-fk': 'tab-' + t.id, onclick: () => { ui.audio.ui('ui_tab'); set(t.id); } }, icon(t.icon), h('span', t.label), t.badge ? h('b.badge', t.badge) : null)));
}
/**
 * Fensterrahmen mit Kopfzeile. `tools` steht rechts neben dem Schließen-Knopf. Auf dem hochkanten Telefon rücken Reiter und Schließen
 * als Leiste an den unteren Rand (`.framed` in base.css): Beides braucht der Daumen am häufigsten.
 */
export function frame(ui: Ui, o: { title: string; icon: string; cls?: string; tools?: Child; tabs?: Child; close?: () => void }, body: Child): HTMLElement {
  return h('section.window.framed', { class: [o.cls ?? '', o.tabs ? 'tabbed' : ''].join(' '), role: 'dialog', 'aria-modal': 'true', 'aria-label': o.title }, h('header.window-head', h('div.window-title', icon(o.icon), h('h2', o.title)), o.tabs ? h('div.window-tabs', o.tabs) : h('div.grow'), h('div.window-tools', o.tools, h('button.icon-btn.window-shut', { type: 'button', title: 'Schließen', 'aria-label': 'Schließen', onclick: () => { /* ui.close() klingt selbst */ if (o.close) { ui.click(); o.close(); } else ui.close(); } }, icon('close'), h('span', 'Schließen')))), h('div.window-body', body));
}
export const bar = (frac: number, cls = '') => h('div.meter', { class: cls }, h('i', { style: `transform:scaleX(${Math.max(0, Math.min(1, frac))})` }));
export const empty = (glyph: string, title: string, text: string, action?: Child) => h('div.empty', icon(glyph), h('h3', title), h('p', text), action);
/** Lange Namen („Morgendämmerung“) werden kleiner gesetzt, statt mitten im Wort zu enden. */ export const longName = (name: string) => (name.length > 11 ? 'long' : '');
export const rule = () => h('div.rule', h('i'));
