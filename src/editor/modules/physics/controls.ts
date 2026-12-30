import type { Field, NumberField } from '../../core/fields';
import type { Step } from '../../core/history';
import type { Ctx } from '../../core/module';
import type { Section } from '../../core/project';
import { h } from '../../ui/dom';
import { icon } from '../../ui/icons';

/** Aufklappbarer Abschnitt im Stil der Feldlisten, für eigenen Inhalt. `memory` merkt sich über das Fenster hinaus, was zu ist. */
export function fold(title: string, memory: Set<string>, ...body: (Node | null)[]): HTMLElement & { head: HTMLElement } {
  const box = h('div.phys-fold', { hidden: memory.has(title) }, ...body), sign = h('i'), head = h('button.ed-sec', { type: 'button', onclick: () => { if (!memory.delete(title)) memory.add(title); draw(); } }, sign, title), draw = () => { const shut = memory.has(title); box.hidden = shut; head.setAttribute('aria-expanded', String(!shut)); sign.replaceChildren(icon(shut ? 'right' : 'down')); }; draw(); return Object.assign(h('section.phys-sec', head, box), { head });
}
/** Zahl in einem Projektabschnitt, die nur gespeichert wird, wenn sie vom Üblichen abweicht. Der Verlauf kommt vom Projekt. */
export function sectionNumber<T extends object>(section: Section<T>, o: Omit<NumberField, 'kind' | 'get' | 'set' | 'own'> & { usual: number; read(d: Readonly<T>): number | undefined; write(d: T, v: number | undefined): void; what?: string }): Field {
  const { usual, read, write, what, ...f } = o; return { ...f, kind: 'number', own: true, get: () => read(section.data) ?? usual, set: (v) => section.edit(`${what ? `${what}: ` : ''}${f.label}`, (d) => write(d, Math.abs(v - usual) < 1e-9 ? undefined : v), f.key) };
}
/** Setzt einen Wert in einem Eintrag je Art; leere Einträge verschwinden, damit das Projekt nur Abweichungen nennt. */
export function setIn<V extends object>(all: Record<string, V>, key: string, name: keyof V, v: V[keyof V] | undefined): void { const e = (all[key] ??= {} as V); if (v === undefined) delete e[name]; else e[name] = v; if (!Object.keys(e).length) delete all[key]; }
/** Umschalter mit Text in einer Reihe */
export function segment<T extends string>(options: readonly { value: T; label: string; title: string }[], get: () => T | null, set: (v: T) => void): { el: HTMLElement; refresh(): void } {
  const l = options.map((o) => h('button.phys-seg', { type: 'button', title: o.title, onclick: () => { set(o.value); refresh(); } }, o.label)), refresh = () => l.forEach((b, i) => b.setAttribute('aria-pressed', String(options[i]!.value === get()))); refresh(); return { el: h('div.ed-seg', ...l), refresh };
}
/** Schritt an der laufenden Szene: Nach einem Neustart tragen andere Figuren dieselben Nummern, dann bleibt er ohne Wirkung. */
export function onlyHere(ctx: Ctx, s: Step): Step { const w = ctx.game.kit?.world ?? null; const same = (fn: () => void | Promise<void>) => () => { if (ctx.game.kit?.world === w) return fn(); }; return { ...s, redo: same(s.redo), undo: same(s.undo) }; }
