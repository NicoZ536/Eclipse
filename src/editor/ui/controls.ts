import { pickInput } from './picker';
import type { ColorField, Field, NumberField, SelectField, ValueField, VecField } from '../core/fields';
import type { Vec3 } from '../core/scene';
import { button, clear, drag, h } from './dom';
import { icon } from './icons';
import { whenFree } from './press';

/** Bedienelement für einen Wert. `refresh` liest ihn neu ein, ohne eine laufende Eingabe zu stören. */
export interface Control { el: HTMLElement; refresh(): void }
/** `live` = noch mitten in der Bewegung (Regler, Ziehen), `end` = abgeschlossen */ export type Phase = 'live' | 'end';
const tidyNumber = (v: number, step = 0.01) => { const d = Math.max(0, Math.min(6, Math.ceil(-Math.log10(step) - 1e-9) + 1)); return String(Number(v.toFixed(d))).replace('.', ','); }; // Komma wie in allen übrigen Anzeigen; `calc` versteht beides

/** Kurzer Hinweis direkt am Feld, wenn eine Eingabe nicht passt */
export function hint(at: HTMLElement, text: string): void { document.querySelector('.ed-hint:not(.ed-keytip)')?.remove(); const el = h('div.ed-hint', { role: 'alert' }, text), r = at.getBoundingClientRect(); (at.closest('dialog') ?? document.body).append(el); el.style.left = `${Math.max(6, Math.min(r.left, innerWidth - el.offsetWidth - 6))}px`; el.style.top = `${r.bottom + el.offsetHeight + 8 > innerHeight ? r.top - el.offsetHeight - 4 : r.bottom + 4}px`; setTimeout(() => el.remove(), 4000); }
/** Zahl: tippen (auch `2*3+1`), an der Beschriftung ziehen, Pfeiltasten; Umschalt grob, Alt fein. */
export function numberInput(o: { get(): number; set?(v: number, p: Phase): void; min?: number; max?: number; step?: number; unit?: string; label?: string; empty?(): void }): Control & { handle(el: HTMLElement): void } {
  const i = h<HTMLInputElement>('input.ed-in.num', { type: 'text', inputmode: 'decimal', disabled: !o.set, 'aria-label': o.label }), step = o.step ?? 0.1, hold = (v: number) => Math.min(o.max ?? Infinity, Math.max(o.min ?? -Infinity, v)), show = () => { if (document.activeElement !== i || i.dataset.dirty === undefined) i.value = tidyNumber(o.get(), step); };
  const commit = () => { if (i.dataset.dirty === undefined) return; delete i.dataset.dirty; const v = calc(i.value); if (o.empty && !i.value.trim()) o.empty(); else if (v === null) hint(i, i.value.trim() ? `„${i.value.trim().slice(0, 30)}“ ist keine Zahl. Es bleibt bei ${tidyNumber(o.get(), step)}.` : `Hier gehört eine Zahl hin. Es bleibt bei ${tidyNumber(o.get(), step)}.`); else { if (hold(v) !== v) hint(i, o.min !== undefined && o.max !== undefined ? `Erlaubt ist ${tidyNumber(o.min, step)} bis ${tidyNumber(o.max, step)}.` : v < (o.min ?? -Infinity) ? `Erlaubt ist ab ${tidyNumber(o.min!, step)}.` : `Erlaubt ist bis ${tidyNumber(o.max!, step)}.`); o.set!(hold(v), 'end'); } show(); };
  i.addEventListener('input', () => { i.dataset.dirty = ''; delete i.dataset.done; }); i.addEventListener('blur', () => { delete i.dataset.done; commit(); }); i.addEventListener('focus', () => i.select());
  i.addEventListener('keydown', (e) => { /* `done`: Der Fokus bleibt für Tab und die nächste Zahl, Buchstaben sind aber wieder Kürzel (core/keys.ts) */ if (e.key === 'Enter') { commit(); i.select(); i.dataset.done = ''; } else if (e.key === 'Escape') { delete i.dataset.dirty; show(); i.blur(); e.stopPropagation(); } else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && o.set) { e.preventDefault(); delete i.dataset.dirty; o.set(hold(Number((o.get() + (e.key === 'ArrowUp' ? 1 : -1) * step * (e.shiftKey ? 10 : e.altKey ? 0.1 : 1)).toFixed(6))), 'end'); i.value = tidyNumber(o.get(), step); } });
  const handle = (el: HTMLElement) => { if (!o.set) return; el.classList.add('ed-scrub'); el.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); const from = o.get(); let moved = false; drag(e, (dx, _dy, m) => { if (!moved && Math.abs(dx) < 3) return; moved = true; o.set!(hold(Number((from + dx * step * (m.shiftKey ? 1 : m.altKey ? 0.01 : 0.1)).toFixed(6))), 'live'); show(); }, (canceled) => { if (!moved) { i.focus(); return; } o.set!(canceled ? from : o.get(), 'end'); show(); }); }); };
  show(); return { el: h('span.ed-num', i, o.unit ? h('small', o.unit) : null), refresh: show, handle };
}
/** Rechnet Eingaben wie `1,5*2` aus: nur Zahlen, + - * / und Klammern. */
export function calc(text: string): number | null {
  const s = text.replace(/,/g, '.').replace(/\s+/g, ''); let i = 0; const atom = (): number => { if (s[i] === '-') { i++; return -atom(); } if (s[i] === '+') { i++; return atom(); } if (s[i] === '(') { i++; const v = sum(); if (s[i++] !== ')') throw 0; return v; } const m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i)); if (!m) throw 0; i += m[0].length; return Number(m[0]); };
  const product = (): number => { let v = atom(); while (s[i] === '*' || s[i] === '/') v = s[i++] === '*' ? v * atom() : v / atom(); return v; }, sum = (): number => { let v = product(); while (s[i] === '+' || s[i] === '-') v = s[i++] === '+' ? v + product() : v - product(); return v; };
  try { const v = sum(); return i === s.length && Number.isFinite(v) ? v : null; } catch { return null; }
}
export function selectInput(options: SelectField['options'], get: () => string, set?: (v: string) => void, label?: string): Control {
  const s = h<HTMLSelectElement>('select.ed-in', { disabled: !set, 'aria-label': label }); let drawn = ''; const refresh = () => { const l = typeof options === 'function' ? options() : options, v = get(), key = JSON.stringify(l) + v; if (key !== drawn) { drawn = key; clear(s, ...(l.some((o) => o.value === v) ? [] : [h('option', { value: v }, v || '–')]), ...l.map((o) => h('option', { value: o.value }, o.label))); s.value = v; } };
  s.addEventListener('change', () => { set?.(s.value); drawn = ''; refresh(); }); refresh(); return { el: s, refresh };
}
export function colorInput(get: () => string, set?: (v: string, p: Phase) => void, label?: string): Control {
  const c = h<HTMLInputElement>('input', { type: 'color', disabled: !set, 'aria-label': label }), t = h<HTMLInputElement>('input.ed-in', { type: 'text', maxlength: '7', disabled: !set, 'aria-label': `${label ?? 'Farbe'} als Hexwert` }), refresh = () => { const v = get(); if (document.activeElement !== t) t.value = v; c.value = v; };
  c.addEventListener('input', () => { set?.(c.value, 'live'); t.value = c.value; }); c.addEventListener('change', () => set?.(c.value, 'end')); t.addEventListener('change', () => { const m = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(t.value.trim()); if (!m) hint(t, 'Sechs Zeichen von 0 bis f, etwa #ffb04a.'); if (m) set?.(`#${m[1]!.length === 3 ? [...m[1]!].map((x) => x + x).join('') : m[1]}`.toLowerCase(), 'end'); t.blur(); refresh(); }); refresh(); return { el: h('span.ed-color', c, t), refresh };
}
export function vecInput(o: { get(): Vec3; set?(v: Vec3, p: Phase): void; step?: number; unit?: string; locked?: VecField['locked']; label?: string }): Control {
  const parts = (['x', 'y', 'z'] as const).map((k) => { const n = numberInput({ get: () => o.get()[k], set: o.set && !o.locked?.includes(k) ? (v, p) => o.set!({ ...o.get(), [k]: v }, p) : undefined, step: o.step ?? 0.1, label: `${o.label ?? ''} ${k.toUpperCase()}` }), l = h(`b.ax.${k}`, k.toUpperCase()); n.handle(l); return { n, el: h('span.ed-axis', l, n.el) }; }); return { el: h('span.ed-vec', ...parts.map((p) => p.el)), refresh: () => { for (const p of parts) p.n.refresh(); } };
}
export function tagsInput(get: () => readonly string[], set?: (v: string[]) => void, suggestions?: readonly string[]): Control {
  const box = h('span.ed-tags'); let drawn = ''; const id = `dl${Math.random().toString(36).slice(2)}`; const refresh = () => { const l = get(), key = JSON.stringify(l); if (key === drawn) return; drawn = key; const add = h<HTMLInputElement>('input', { type: 'text', placeholder: 'neu …', list: suggestions ? id : undefined, 'aria-label': 'Kennzeichen hinzufügen' }); add.addEventListener('keydown', (e) => { if (e.key === 'Enter' && add.value.trim()) { set?.([...new Set([...get(), add.value.trim()])]); refresh(); box.querySelector('input')?.focus(); } }); clear(box, ...l.map((t) => h('span.ed-tag', t, set ? h('button', { type: 'button', title: 'Entfernen', 'aria-label': `${t} entfernen`, onclick: () => { set(get().filter((x) => x !== t)); refresh(); } }, '×') : null)), set ? add : null, suggestions ? h('datalist', { id }, ...suggestions.map((s) => h('option', { value: s }))) : null); }; refresh(); return { el: box, refresh };
}
/** JSON als aufklappbarer Baum; einzelne Werte lassen sich ändern. */
export function jsonView(get: () => unknown, set?: (path: (string | number)[], v: unknown) => void): Control {
  const box = h('div.ed-json'), open = new Set<string>(['']); let drawn = '';
  const row = (k: string, v: unknown, path: (string | number)[]): HTMLElement => {
    const key = path.join('/'), deep = typeof v === 'object' && v !== null, many = deep ? Object.keys(v).length : 0, head = h('div.ed-json-row', deep ? h('button.ed-tw', { type: 'button', 'aria-expanded': String(open.has(key)), 'aria-label': `${k} auf- oder zuklappen`, 'data-path': key, onclick: () => { if (!open.delete(key)) open.add(key); refresh(); } }, icon(open.has(key) ? 'down' : 'right')) : h('i'), h('span.k', k), deep ? h('small', Array.isArray(v) ? `[${many}]` : `{${many}}`) : leaf(v, path));
    return h('div', head, deep && open.has(key) ? h('div.ed-json-kids', ...Object.entries(v).slice(0, 500).map(([n, x]) => row(n, x, [...path, Array.isArray(v) ? Number(n) : n])), many > 500 ? h('small', `… ${many - 500} weitere`) : null) : null);
  };
  /** Die sichtbaren Werte: Ändert sich nur einer davon, wird er an Ort und Stelle ersetzt und der Baum bleibt stehen. */
  const leaves = new Map<string, (v: unknown) => void>();
  const leaf = (first: unknown, path: (string | number)[]): HTMLElement => {
    let v = first; const show = (put: () => void) => { put(); leaves.set(path.join('/'), (x) => { if (Object.is(x, v)) return; v = x; put(); }); };
    if (!set) { const e = h('span.v'); show(() => { e.textContent = JSON.stringify(v) ?? 'undefined'; }); return e; }
    if (typeof v === 'boolean') { const c = h<HTMLInputElement>('input', { type: 'checkbox' }); show(() => { c.checked = v as boolean; }); c.onchange = () => set(path, c.checked); return c; }
    const i = h<HTMLInputElement>('input.ed-in', { type: 'text', 'aria-label': path.join('.') }); show(() => { /* wer hier tippt, behält seine Eingabe */ if (document.activeElement !== i) i.value = typeof v === 'string' ? v : JSON.stringify(v) ?? ''; });
    i.onchange = () => { if (typeof v === 'number') { const n = calc(i.value); if (n === null) { i.value = String(v); return; } set(path, n); } else if (typeof v === 'string') set(path, i.value); else { try { set(path, JSON.parse(i.value)); } catch { set(path, i.value); } } }; return i;
  };
  /** Gestalt des sichtbaren Teils ohne die Werte; sie kommen einzeln in `values`. Was zugeklappt ist, zählt nur mit seiner Länge. */
  const seen = (v: unknown, key: string, values: Map<string, unknown>): unknown => { if (typeof v !== 'object' || v === null) { values.set(key, v); return v === null ? 'null' : typeof v; } const l = Object.entries(v); return open.has(key) ? [Array.isArray(v), l.length, l.slice(0, 500).map(([n, x]) => [n, seen(x, key ? `${key}/${n}` : n, values)])] : [Array.isArray(v), l.length]; };
  const refresh = () => whenFree(box, () => {
    const v = get(), values = new Map<string, unknown>(), key = JSON.stringify(seen(v, '', values)), at = box.contains(document.activeElement) ? document.activeElement as HTMLElement : null; if (key === drawn) { for (const [k, x] of values) leaves.get(k)?.(x); return; }
    if (at?.matches('input[type=text]')) return; drawn = key; leaves.clear(); clear(box, row('Wert', v, []));
    if (at?.dataset.path !== undefined) [...box.querySelectorAll<HTMLElement>('[data-path]')].find((b) => b.dataset.path === at.dataset.path)?.focus({ preventScroll: true });
  }); refresh(); return { el: box, refresh };
}

/** Schreibt einen Wert; der Aufrufer entscheidet über Verlauf und Vorschau. */ export type Write = (f: ValueField, v: unknown, p: Phase) => void;
/** Baut zu einem Feld das passende Bedienelement samt Beschriftung. */
export function control(f: Field, write: Write, o: { /** Name eines Verweises */ nameOf?(ref: string): string } = {}): Control {
  if (f.kind === 'action') { const b = button(f.label, () => void f.run(), { danger: f.danger, title: f.hint, disabled: f.enabled ? !f.enabled() : false }); return { el: h('div.ed-field.act', b), refresh: () => { b.disabled = f.enabled ? !f.enabled() : false; } }; }
  if (f.kind === 'custom') { const c = f.make(); return f.wide ? c : { el: h('div.ed-field', { 'data-key': f.key }, h('span.ed-lab', { title: f.hint ?? f.label }, f.label), c.el), refresh: c.refresh }; }
  const set = f.set ? (v: unknown, p: Phase = 'end') => write(f, v, p) : undefined, label = h('span.ed-lab', { title: f.hint ?? f.label }, f.label); let c: Control, tall = false;
  switch (f.kind) {
    case 'number': { const n = numberInput({ get: f.get, set, min: f.min, max: f.max, step: f.step, unit: f.unit, label: f.label, empty: f.set && f.empty }); n.handle(label); if (f.slider && f.min !== undefined && f.max !== undefined) { const r = slider(f, set); c = { el: h('span.ed-row', r.el, n.el), refresh: () => { r.refresh(); n.refresh(); } }; } else c = n; break; }
    case 'text': { const t = h<HTMLInputElement>(f.lines ? 'textarea.ed-in' : 'input.ed-in', { ...(f.lines ? { rows: f.lines } : { type: 'text' }), placeholder: f.placeholder, readonly: !set, 'aria-label': f.label }), show = () => { if (document.activeElement !== t) t.value = f.get(); }; t.addEventListener('change', () => set?.(t.value)); show(); c = { el: t, refresh: show }; tall = !!f.lines; break; }
    case 'bool': { const b = h<HTMLInputElement>('input', { type: 'checkbox', disabled: !set, 'aria-label': f.label }), show = () => { b.checked = f.get(); }; b.addEventListener('change', () => { set?.(b.checked); show(); }); show(); c = { el: b, refresh: show }; break; }
    case 'select': c = selectInput(f.options, f.get, set, f.label); break;
    case 'pick': c = pickInput({ items: f.items, get: f.get, set: set && ((v) => set(v)), label: f.label, empty: f.empty }); break;
    case 'color': c = colorInput((f as ColorField).get, set, f.label); break;
    case 'vec': c = vecInput({ get: f.get, set, step: f.step, unit: f.unit, locked: f.locked, label: f.label }); break;
    case 'tags': c = tagsInput(f.get, set, f.suggestions); break;
    case 'json': c = jsonView(f.get, set && ((path, v) => { const root = structuredClone(f.get()); let at = root as Record<string | number, unknown>; if (!path.length) return set(v); for (const k of path.slice(0, -1)) at = at[k] as Record<string | number, unknown>; at[path[path.length - 1]!] = v; set(root); })); tall = true; break;
    case 'ref': { const b = h('span.ed-ref', { tabindex: '0', title: set ? 'Objekt aus der Hierarchie hierher ziehen' : f.label }), show = () => { const r = f.get(); b.textContent = r ? o.nameOf?.(r) ?? r : 'keines'; }; if (set) { b.addEventListener('dragover', (e) => { if (e.dataTransfer?.types.includes('text/eclipse-ref')) { e.preventDefault(); b.classList.add('over'); } }); b.addEventListener('dragleave', () => b.classList.remove('over')); b.addEventListener('drop', (e) => { b.classList.remove('over'); const r = e.dataTransfer?.getData('text/eclipse-ref').split('\n')[0]; if (r && (!f.accepts || f.accepts(r))) { e.preventDefault(); set(r); show(); } }); b.addEventListener('keydown', (e) => { if (e.key === 'Delete' || e.key === 'Backspace') { set(null); show(); } }); } show(); c = { el: b, refresh: show }; break; }
  }
  return { el: h('div.ed-field', { class: `${tall ? 'tall' : ''} ${set ? '' : 'ro'}`, 'data-key': f.key }, label, c.el), refresh: c.refresh };
}
function slider(f: NumberField, set?: (v: unknown, p?: Phase) => void): Control { const r = h<HTMLInputElement>('input', { type: 'range', min: String(f.min), max: String(f.max), step: String(f.step ?? 0.01), disabled: !set, 'aria-label': f.label }), refresh = () => { r.value = String(f.get()); }; r.addEventListener('input', () => set?.(Number(r.value), 'live')); r.addEventListener('change', () => set?.(Number(r.value), 'end')); refresh(); return { el: r, refresh }; }
