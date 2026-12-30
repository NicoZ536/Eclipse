import type { Field, ValueField } from '../core/fields';
import type { History } from '../core/history';
import { same } from '../core/diff';
import { plain } from '../core/naming';
import { type Control, type Phase, control } from './controls';
import { clear, h, iconButton } from './dom';
import { icon } from './icons';

/** Vorher und nachher, wie es im Feld zu lesen war; undefined = das Feld zeigt keinen Namen dafür */
function said(f: ValueField, from: unknown, to: unknown, nameOf?: (ref: string) => string): { from: unknown; to: unknown } | undefined {
  const l = f.kind === 'select' ? (typeof f.options === 'function' ? f.options() : f.options) : f.kind === 'pick' ? f.items() : null, one = (v: unknown): unknown => { if (typeof v !== 'string' || !v || f.kind === 'text' || f.kind === 'color') return v; if (l) return l.find((x) => x.value === v)?.label ?? null; if (f.kind === 'ref') { const n = nameOf?.(v); return n && n !== v ? n : null; } return plain(v) ? v : null; }, a = one(from), b = one(to); return a === null && from !== null || b === null && to !== null ? undefined : { from: a, to: b };
}
export interface FieldList { el: HTMLElement; set(fields: Field[], about?: string): void; refresh(): void }
/** Zeichnet Felder nach Gruppen und schreibt jede Änderung in den Verlauf. `scope` benennt das Modul in der Verlaufsliste. */
export function fieldList(history: History, o: { scope: string; /** Gehören die Felder zur laufenden Welt und zu keiner anderen? */ here?(): boolean; nameOf?(ref: string): string; closed?: Set<string>; changed?(): void }): FieldList {
  const el = h('div.ed-fields'), closed = o.closed ?? new Set<string>(); let list: Control[] = [], fields: Field[] = [], about = ''; const start = new Map<string, unknown>();
  const write = (f: ValueField, v: unknown, p: Phase) => {
    if (f.still && p === 'live') return; const set = f.set as (v: unknown) => void, now = structuredClone(f.get()); if (f.own) { if (p === 'live') history.dragging(true); try { set(v); } finally { if (p === 'end') history.dragging(false); } refresh(); o.changed?.(); return; } if (p === 'live') { if (!start.has(f.key)) start.set(f.key, now); set(v); o.changed?.(); return; }
    const from = start.has(f.key) ? start.get(f.key) : now; start.delete(f.key); set(v); const to = structuredClone(f.get()); if (!same(from, to)) history.record({ label: `${about ? `${about}: ` : ''}${f.label}`, scope: o.scope, here: o.here?.(), values: said(f, from, to, o.nameOf), merge: f.kind === 'number' ? `${o.scope}/${about}/${f.key}` : undefined, redo: () => { set(structuredClone(to)); refresh(); o.changed?.(); }, undo: () => { set(structuredClone(from)); refresh(); o.changed?.(); } }); refresh(); o.changed?.();
  };
  const refresh = () => { for (const c of list) { try { c.refresh(); } catch { /* das Objekt ist gerade verschwunden; die Liste wird gleich ersetzt */ } } };
  const draw = () => {
    list = []; const by = new Map<string, Field[]>(); for (const f of fields) { const g = f.group ?? ''; by.set(g, [...(by.get(g) ?? []), f]); }
    clear(el, ...[...by].map(([g, l]) => { const shut = closed.has(g), body = shut ? [] : l.map((f) => { const c = blended(f, resettable(f, control(f, write, { nameOf: o.nameOf }), () => { refresh(); o.changed?.(); })); list.push(c); return c.el; }); return h('section', g ? h('button.ed-sec', { type: 'button', 'aria-expanded': String(!shut), onclick: () => { if (!closed.delete(g)) closed.add(g); draw(); } }, icon(shut ? 'right' : 'down'), g) : null, ...body); }));
  };
  return { el, set(f, name = '') { fields = f; about = name; start.clear(); draw(); }, refresh };
}
/** Mehrere Objekte mit verschiedenen Werten: Das steht am Feld, statt dass nur der Wert des letzten dasteht. */
function blended(f: Field, c: Control): Control {
  if (f.kind === 'action' || f.kind === 'custom' || !f.mixed) return c; const tag = h('small.ed-mixed', { title: 'Die gewählten Objekte haben hier verschiedene Werte. Gezeigt ist der des zuletzt gewählten; eine Änderung gilt für alle.' }, 'verschieden'), mark = () => { tag.hidden = !f.mixed!(); }; c.el.querySelector('.ed-lab')?.append(tag); mark(); return { el: c.el, refresh: () => { c.refresh(); mark(); } };
}
/** Markiert Abweichendes und bietet daneben den Weg zurück. */
function resettable(f: Field, c: Control, after: () => void): Control {
  const r = f.kind === 'action' || f.kind === 'custom' ? undefined : f.reset; if (!r) return c; const b = iconButton('undo', `${f.label}: zurück zum Wert des Spiels`, () => { r.run(); after(); }, { cls: 'small back' }), mark = () => { c.el.classList.toggle('mod', r.on()); }; c.el.append(b); mark(); return { el: c.el, refresh: () => { c.refresh(); mark(); } };
}
