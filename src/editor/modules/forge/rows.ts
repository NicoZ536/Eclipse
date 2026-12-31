/** Liste gleichartiger Einträge in einer Karte, etwa Funde, Phasen oder Wirkungen: hinzufügen, umordnen, entfernen. */
import type { Field } from '../../core/fields';
import type { Control } from '../../ui/controls';
import { button, h, iconButton } from '../../ui/dom';
import { type FieldList, fieldList } from '../../ui/fieldlist';
import type { Form } from './fields';
import type { Card } from './model';

export interface RowsOptions<T> { /** Felder eines Eintrags; `at` ist sein Pfad auf der Karte */ one(at: string, item: T, i: number): Field[]; add?(): T | Promise<T | null>; addLabel?: string; title?(item: T, i: number): string; max?: number; hint?: string; none?: string; /** so viele bleiben mindestens */ least?: number; group?: string }
const listAt = (c: Card, path: string): unknown[] => path.split('.').reduce<unknown>((o, k) => (o as Card | undefined)?.[k], c) as unknown[] ?? [];
export function rows<T>(f: Form, path: string, label: string, o: RowsOptions<T>): Field {
  const edit = (text: string, fn: (l: unknown[]) => void) => f.write(text, (c) => { const keys = path.split('.'), last = keys.pop()!; let at = c; for (const k of keys) at = (at[k] ??= {}) as Card; const l = (at[last] ??= []) as unknown[]; fn(l); if (!l.length && !o.least) delete at[last]; });
  return {
    kind: 'custom', key: `${f.kind}.${path}`, label, group: o.group ?? f.group, hint: o.hint, wide: true,
    make(): Control {
      const l = listAt(f.card(), path) as T[], lists: FieldList[] = [], heads: HTMLElement[] = [], titled = (item: T, i: number) => o.title?.(item, i) ?? `${i + 1}.`, swap = (i: number, j: number) => edit(`${label} umordnen`, (x) => { const [e] = x.splice(i, 1); x.splice(j, 0, e); });
      const el = h('div.fg-rows', { 'data-rows': path }, h('div.fg-rows-head', (o.group ?? f.group) === label ? h('small', l.length ? `${l.length} eingetragen` : '') : [h('b', { title: o.hint }, label), h('small', l.length ? String(l.length) : '')], f.ro || !o.add || l.length >= (o.max ?? 40) ? null : button(o.addLabel ?? 'Hinzufügen', async () => { const v = await o.add!(); if (v !== null) edit(`${label}: hinzufügen`, (x) => { x.push(v); }); }, { icon: 'plus' })),
        ...l.map((item, i) => { const fl = fieldList(f.desk.ctx.history, { scope: 'forge' }); const head = h('span', titled(item, i)); heads.push(head); fl.set(o.one(`${path}.${i}`, item, i).map((x) => ({ ...x, group: undefined }))); lists.push(fl); return h('div.fg-item', { 'data-i': String(i) }, h('header', head, f.ro ? null : h('span.fg-item-acts', i ? iconButton('up', 'Nach oben', () => swap(i, i - 1), { cls: 'small' }) : null, i < l.length - 1 ? iconButton('down', 'Nach unten', () => swap(i, i + 1), { cls: 'small' }) : null, l.length > (o.least ?? 0) ? iconButton('close', 'Entfernen', () => edit(`${label}: entfernen`, (x) => { x.splice(i, 1); }), { cls: 'small' }) : null)), fl.el); }),
        l.length ? null : h('p.fg-none', o.none ?? 'Noch nichts eingetragen.'));
      return { el, refresh: () => { for (const x of lists) x.refresh(); const now = listAt(f.card(), path) as T[]; heads.forEach((e, i) => { if (i < now.length) e.textContent = titled(now[i]!, i); }); } };
    },
  };
}
/** Text zwischen den Feldern */
export const note = (group: string, key: string, text: string, tone = ''): Field => ({ kind: 'custom', key, label: '', group, wide: true, make: () => ({ el: h('p.fg-note', { class: tone }, text), refresh() { /* fester Text */ } }) });
