import { numberInput as shared } from '../../ui/controls';
import { h } from '../../ui/dom';

/** Zahlenfeld, das erst am Ende eines Ziehens einen Schritt schreibt */
export const numberInput = (o: { get(): number; set(v: number): void; step: number; label: string }): HTMLElement => shared({ get: () => Math.round(o.get() * 1000) / 1000, set: (v, phase) => { if (phase !== 'live') o.set(v); }, step: o.step, label: o.label }).el;
export const checkbox = (label: string, on: boolean, set: (on: boolean) => void): HTMLElement => { const i = h<HTMLInputElement>('input', { type: 'checkbox' }); i.checked = on; i.onchange = () => set(i.checked); return h('label', i, label); };
