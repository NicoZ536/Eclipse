import type { Field, ValueField } from '../../core/fields';
import type { Ctx } from '../../core/module';
import { calc, control, numberInput, selectInput } from '../../ui/controls';
import { clear, h } from '../../ui/dom';
import { type Choice, type Condition, type Entry, LINES, METRICS, OPS, OWN, type Op, type Step, metricOf } from './shape';

type Option = { value: string; label: string };
/** Auswahllisten, die aus dem Spiel oder der Ablage kommen */
export function choices(ctx: Ctx, extra: { states(): Option[] }) {
  return (c: Choice, s?: Step): Option[] => {
    const k = ctx.game.kit?.catalog, named = (l: readonly { id: string; name: string }[] | undefined) => (l ?? []).map((x) => ({ value: x.id, label: x.name }));
    switch (c) { case 'regions': return named(k?.regions); case 'grades': return named(k?.difficulties); case 'classes': return named(k?.classes); case 'enemies': return named(k?.enemies); case 'quests': return [{ value: '', label: 'Freie Expedition' }, { value: '@first', label: 'Erster Auftrag des Gebiets' }, ...named(k?.quests.filter((q) => q.region === s?.region))]; case 'states': return extra.states(); case 'lines': return Object.entries(LINES).map(([value, l]) => ({ value, label: l.label })); }
  };
}
/** Bedienelement für eine Angabe eines Bausteins */
export function entry(e: Entry, get: () => unknown, set: ((v: unknown, live: boolean) => void) | null, options: (c: Choice) => Option[]): HTMLElement {
  if (e.kind === 'condition') return h('div.ed-field.tall', h('span.ed-lab', e.label), condition(get as () => Condition, set ? (c) => set(c, false) : null));
  const base = { key: e.key, label: e.label, hint: e.hint }, write = set ? { set: () => {} } : {}; let f: Field;
  if (e.kind === 'number') f = { ...base, ...write, kind: 'number', min: e.min, max: e.max, step: e.step, unit: e.unit, get: () => Number(get() ?? 0) };
  else if (e.kind === 'bool') f = { ...base, ...write, kind: 'bool', get: () => !!get() }; else if (e.kind === 'select') f = { ...base, ...write, kind: 'select', options: () => (typeof e.options === 'string' ? options(e.options) : e.options ?? []), get: () => String(get() ?? '') }; else f = { ...base, ...write, kind: 'text', lines: e.lines, get: () => String(get() ?? '') };
  return control(f, (_f: ValueField, v, p) => set?.(v, p === 'live')).el;
}
/** Bedingung als Satz: Was – Vergleich – Wert */
export function condition(get: () => Condition, set: ((c: Condition) => void) | null): HTMLElement {
  const box = h('div.te-cond'), draw = () => {
    const c = get(), own = c.what.startsWith(OWN), m = metricOf(c.what), put = (x: Partial<Condition>) => { set?.({ ...get(), ...x }); draw(); };
    const what = selectInput([...Object.entries(METRICS).map(([value, x]) => ({ value, label: x.label })), { value: OWN, label: 'Eigener Wert …' }], () => (own ? OWN : c.what), set ? (v) => { const kind = metricOf(v).kind; put({ what: v === OWN ? `${OWN}run.enemiesLeft` : v, op: v === OWN ? '=' : OPS[kind][0]!, value: v === OWN ? 0 : kind === 'bool' ? true : kind === 'number' ? 0 : '' }); } : undefined, 'Was').el, path = own ? h<HTMLInputElement>('input.ed-in', { type: 'text', 'aria-label': 'Pfad', title: 'Pfad im Zustand, etwa player.hp, run.quest.done oder mood.danger', readonly: !set }) : null; if (path) { path.value = c.what.slice(OWN.length); path.onchange = () => put({ what: OWN + path.value.trim() }); }
    const op = m.kind === 'bool' && !own ? null : selectInput((own ? (['=', '≠', '<', '>', 'enthält'] as Op[]) : OPS[m.kind]).map((x) => ({ value: x, label: { '=': 'ist', '≠': 'ist nicht', '<': 'unter', '>': 'über', enthält: 'enthält' }[x] })), () => c.op, set ? (v) => put({ op: v as Op }) : undefined, 'Vergleich').el;
    const value = m.kind === 'bool' && !own ? selectInput([{ value: 'true', label: 'ja' }, { value: 'false', label: 'nein' }], () => String(c.value), set ? (v) => put({ value: v === 'true' }) : undefined, 'Wert').el : m.kind === 'number' ? numberInput({ get: () => Number(get().value), set: set ? (v, p) => { if (p === 'end') put({ value: v }); } : undefined, step: 1, unit: m.unit, label: 'Wert' }).el : (() => { const i = h<HTMLInputElement>('input.ed-in', { type: 'text', 'aria-label': 'Wert', readonly: !set }); i.value = String(c.value); i.onchange = () => { const n = calc(i.value); put({ value: own && n !== null ? n : i.value.trim() }); }; return i; })(); clear(box, what, path, op, value);
  }; draw(); return box;
}
