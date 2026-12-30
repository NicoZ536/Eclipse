import type { ArgDef, Command } from '../../core/commands';
import type { Ctx } from '../../core/module';
import { numberInput, selectInput } from '../../ui/controls';
import { button, h } from '../../ui/dom';
import { argText, lineOf, optionsOf } from './lines';

/** Formular für einen Befehl: jede Angabe als passendes Feld, darunter die Zeile, die daraus wird. Liefert die Zeile oder null. */
export function commandForm(ctx: Ctx, c: Command, ok = 'Ausführen'): Promise<string | null> {
  const defs = c.args ?? [], vals: unknown[] = defs.map((a) => (a.optional ? undefined : start(a)));
  let out: string | null = null;
  const preview = h('code.co-line'), bad = h('p.ed-bad'), show = () => { preview.textContent = lineOf(c.id, vals); bad.textContent = ''; };
  const row = (a: ArgDef, i: number) => {
    const set = (v: unknown) => { vals[i] = v; show(); }, opts = optionsOf(a); let el: HTMLElement;
    if (a.type === 'boolean') el = selectInput([...(a.optional ? [{ value: '', label: 'nicht angegeben' }] : []), { value: 'true', label: 'ja' }, { value: 'false', label: 'nein' }], () => (vals[i] === undefined ? '' : String(vals[i])), (v) => set(v === '' ? undefined : v === 'true'), a.name).el;
    else if ((a.type === 'number' || a.type === 'integer') && !a.optional) el = numberInput({ get: () => Number(vals[i] ?? 0), set, min: a.min, max: a.max, step: a.type === 'integer' ? 1 : 0.1, label: a.name }).el;
    else if (a.type === 'string' && a.strict && opts.length) el = selectInput([...(a.optional ? [{ value: '', label: 'nicht angegeben' }] : []), ...opts.map((v) => ({ value: v, label: v }))], () => String(vals[i] ?? ''), (v) => set(v || undefined), a.name).el;
    else {
      const id = `co-dl-${i}`, box = h<HTMLInputElement>('input.ed-in', { type: 'text', 'aria-label': a.name, list: opts.length ? id : undefined, placeholder: a.optional ? 'kann leer bleiben' : '' });
      box.value = vals[i] === undefined ? '' : String(vals[i]);
      box.addEventListener('input', () => { const t = box.value.trim(); if (!t) return set(a.optional ? undefined : ''); if (a.type === 'string') return set(box.value); if (a.type === 'json') { try { set(JSON.parse(t)); } catch { set(t); } return; } const n = Number(t.replace(',', '.')); set(Number.isFinite(n) ? n : t); });
      el = opts.length ? h('span', { style: 'display:block' }, box, h('datalist', { id }, ...opts.slice(0, 500).map((v) => h('option', { value: v })))) : box;
    }
    return [h('div.ed-field', { style: 'padding:3px 0' }, h('span.ed-lab', { title: a.name }, a.name), el), h('small.co-hint', argText(a))];
  };
  show();
  return ctx.dialogs.show(c.title, (close) => {
    const go = () => { try { ctx.commands.check(c, vals); } catch (e) { bad.textContent = (e as Error).message; return; } out = lineOf(c.id, vals); close(); };
    const form = h('form', { onsubmit: (e: Event) => { e.preventDefault(); go(); } }, defs.length ? defs.map(row) : h('p', 'Dieser Befehl braucht keine Angaben.'), preview, bad, h('div.ed-row.end', button('Abbrechen', close), button(ok, go, { primary: true }), h('input', { type: 'submit', hidden: true })));
    return form;
  }).then(() => out);
}
function start(a: ArgDef): unknown {
  if (a.type === 'boolean') return true;
  if (a.type === 'number' || a.type === 'integer') return Math.min(a.max ?? Infinity, Math.max(a.min ?? -Infinity, 1));
  return a.strict ? optionsOf(a)[0] ?? '' : '';
}
