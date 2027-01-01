/**
 * Satz-Ansicht: dieselbe Blaupause als „Wenn … dann …“. Jede Zeile ist ein Baustein, jede Lücke ein Bedienfeld. Was hier entsteht, liegt sauber geordnet auf der Knotenfläche und umgekehrt.
 * Zeigt den Weg vom Ereignis an; wo zwei Wege zusammenlaufen, steht ein Verweis statt einer Wiederholung.
 */
import { fits as fitsTo } from '../../../pack/shape/ports';
import type { ScriptGraph, ScriptNode, ScriptValue } from '../../../pack/shape/scripts';
import { button, clear, h, iconButton } from '../../ui/dom';
import { icon } from '../../ui/icons';
import { openMenu } from '../../ui/menu';
import { type Desk, GROUP, ICONS, type Port } from './desk';
import { newId } from './templates';

/** Gibt es nur eine Variable, ist sie gemeint */
export const prefill = (ports: readonly Port[], values: Record<string, ScriptValue>, vars: readonly { name: string }[] = []): Record<string, ScriptValue> => (vars.length === 1 ? { ...Object.fromEntries(ports.filter((p) => p.list === 'vars' && !p.value).map((p) => [p.id, vars[0]!.name])), ...values } : values);
/** Der Baustein als Text, verbundene Werte ausgeschrieben */
export function sentence(d: Desk, g: ScriptGraph, n: ScriptNode, depth = 0): string {
  const m = d.meta(n.type), ports = d.ports(n); if (!m || !ports) return 'Unbekannter Baustein'; const say = n.type === 'call' ? ports.title ?? m.title : m.say || m.title;
  return say.replace(/\{(\w+)\}/g, (_x, id: string) => { const p = ports.in.find((q) => q.id === id); if (!p) return '…'; const w = g.wires.find((x) => x.b === n.id && x.bp === id), from = w && g.nodes.find((x) => x.id === w.a); if (w && from) { const out = d.ports(from)?.out.find((q) => q.id === w.ap), src = d.meta(from.type); return src?.pure && depth < 3 ? sentence(d, g, from, depth + 1) : `${out?.label || 'Wert'} von „${d.ports(from)?.title ?? src?.title ?? ''}“`; } return d.nameOf(p, n.values?.[id] ?? p.value ?? ''); });
}
export function satzView(d: Desk): { el: HTMLElement; draw(): void; glow(node: string): void } {
  const el = h('div.sz', { tabindex: '0' }), rows = new Map<string, HTMLElement>(); const closed = new Set<string>();
  const at = (e: MouseEvent) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); return { x: r.left, y: r.bottom + 2 }; };
  /** Fügt einen Baustein hinter `from` ein; was danach kam, folgt nun auf ihn */
  const insert = (e: MouseEvent, from: { id: string; port: string }) => d.ask(at(e), { only: (m) => !m.event && !m.pure && m.in.some((p) => p.type === 'flow'), placeholder: 'Was soll dann geschehen?' }, (m, had) => d.work(`„${m.title}“ einfügen`, (g) => {
    const values = prefill(m.in, had, d.script?.vars), id = newId('n'), a = g.nodes.find((x) => x.id === from.id)!, port = d.ports({ type: m.type, values })?.out.find((p) => p.type === 'flow'), old = g.wires.filter((w) => w.a === from.id && w.ap === from.port); for (const n of g.nodes) if (n.x > a.x && old.length) n.x += 360;
    g.nodes.push({ id, type: m.type, x: a.x + 360, y: a.y + (old.length ? 0 : Math.max(0, (d.ports(a)?.out.filter((p) => p.type === 'flow').findIndex((p) => p.id === from.port) ?? 0) * 180)), ...(Object.keys(values).length ? { values } : {}) }); g.wires = g.wires.filter((w) => !old.includes(w)); g.wires.push({ a: from.id, ap: from.port, b: id, bp: 'in' }); if (port) for (const w of old) g.wires.push({ ...w, a: id, ap: port.id });
  }));
  /** Nimmt eine Zeile heraus und schließt die Lücke */
  const cut = (n: ScriptNode) => d.work('Zeile löschen', (g) => { const into = g.wires.filter((w) => w.b === n.id && w.bp === 'in'), out = d.ports(n)?.out.filter((p) => p.type === 'flow') ?? [], next = out.length ? g.wires.filter((w) => w.a === n.id && w.ap === out[0]!.id) : []; const own = new Set([n.id]); /* Werte, die nur dieser Baustein brauchte, gehen mit */ for (const w of g.wires) if (w.b === n.id && d.meta(g.nodes.find((x) => x.id === w.a)?.type ?? '')?.pure && g.wires.filter((x) => x.a === w.a).every((x) => x.b === n.id)) own.add(w.a);
    g.nodes = g.nodes.filter((x) => !own.has(x.id)); g.wires = g.wires.filter((w) => !own.has(w.a) && !own.has(w.b)); for (const a of into) for (const b of next) if (!g.wires.some((w) => w.a === a.a && w.ap === a.ap && w.b === b.b && w.bp === b.bp)) g.wires.push({ a: a.a, ap: a.ap, b: b.b, bp: b.bp }); });
  /** Tauscht zwei aufeinanderfolgende Zeilen */
  const swap = (g: ScriptGraph, n: ScriptNode): (() => void) | null => { const out = d.ports(n)?.out.find((p) => p.type === 'flow'), next = out && g.wires.filter((w) => w.a === n.id && w.ap === out.id), b = next?.length === 1 && next[0]!.bp === 'in' ? g.nodes.find((x) => x.id === next[0]!.b) : undefined, bo = b && d.ports(b)?.out.find((p) => p.type === 'flow'); if (!out || !b || !bo || g.wires.filter((w) => w.b === b.id && w.bp === 'in').length > 1) return null;
    return () => d.work('Zeilen tauschen', (q) => { const into = q.wires.filter((w) => w.b === n.id && w.bp === 'in'), after = q.wires.filter((w) => w.a === b.id && w.ap === bo.id), link = q.wires.find((w) => w.a === n.id && w.ap === out.id && w.b === b.id)!; for (const w of into) w.b = b.id; for (const w of after) { w.a = n.id; w.ap = out.id; } Object.assign(link, { a: b.id, ap: bo.id, b: n.id, bp: 'in' }); const x = q.nodes.find((k) => k.id === n.id)!, y = q.nodes.find((k) => k.id === b.id)!; [x.x, y.x] = [y.x, x.x]; [x.y, y.y] = [y.y, x.y]; }); };

  const set = (id: string, p: Port, v: ScriptValue, phase?: string) => d.work(p.label || 'Wert', (g) => { const n = g.nodes.find((x) => x.id === id); if (n) n.values = { ...n.values, [p.id]: v }; }, phase === 'live' || typeof v === 'number' ? `${id}.${p.id}` : undefined);
  /** Lücke im Satz: Bedienfeld oder der verbundene Wert, selbst wieder ein Satz */
  const slot = (g: ScriptGraph, n: ScriptNode, p: Port, depth: number): HTMLElement => {
    const w = g.wires.find((x) => x.b === n.id && x.bp === p.id), from = w && g.nodes.find((x) => x.id === w.a);
    if (w && from) { const pure = d.meta(from.type)?.pure; return h('span.sz-in', { title: 'Verbundener Wert' }, ...(pure && depth < 3 ? words(g, from, depth + 1) : [`${d.ports(from)?.out.find((q) => q.id === w.ap)?.label || 'Wert'} von „${d.ports(from)?.title ?? d.meta(from.type)?.title}“`]), iconButton('close', 'Wert wieder selbst eintragen', () => d.work('Verbindung lösen', (q) => { q.wires = q.wires.filter((x) => !(x.b === n.id && x.bp === p.id)); if (!q.wires.some((x) => x.a === from.id) && pure) { q.nodes = q.nodes.filter((x) => x.id !== from.id); q.wires = q.wires.filter((x) => x.b !== from.id); } }))); }
    const c = d.field(p, () => d.area?.nodes.find((x) => x.id === n.id)?.values?.[p.id] ?? p.value ?? '', (v, ph) => set(n.id, p, v, ph)), ask = (e: MouseEvent) => d.ask(at(e), { only: (m) => m.pure && m.out.some((o) => fitsTo(o.type, p.type)), placeholder: 'Welcher Wert?' }, (m, values) => d.work('Wert verbinden', (q) => { const id = newId('n'), o = d.ports({ type: m.type, values })?.out.find((x) => fitsTo(x.type, p.type)) ?? m.out[0]!, to = q.nodes.find((x) => x.id === n.id)!; q.nodes.push({ id, type: m.type, x: to.x - 40, y: to.y + 220, ...(Object.keys(values).length ? { values } : {}) }); q.wires.push({ a: id, ap: o.id, b: n.id, bp: p.id }); })), link = iconButton('link', `${p.label || 'Wert'} ausrechnen oder nachschlagen lassen`, ask);
    /* Ein einzelnes Kästchen sagt niemandem, dass hier die Bedingung hingehört */ if (p.type === 'bool' && p.id === 'cond' && (d.area?.nodes.find((x) => x.id === n.id)?.values?.[p.id] ?? p.value) !== true) return h('span.sz-slot', button('Bedingung wählen …', ask, { icon: 'plus' }));
    return h('span.sz-slot', { class: p.type === 'bool' && c ? 'yes' : '', title: p.hint ?? p.label }, c?.el ?? null, link);
  };
  const words = (g: ScriptGraph, n: ScriptNode, depth: number): (string | HTMLElement)[] => { const m = d.meta(n.type), ports = d.ports(n); if (!m || !ports) return ['Unbekannter Baustein']; /* Bei der Verzweigung stehen „dann“ und „sonst“ schon über ihren Wegen */ const say = (n.type === 'call' ? ports.title ?? m.title : m.say || m.title).replace(/, dann …( sonst …)?$/, ''); let before = ''; return say.split(/(\{\w+\})/).filter(Boolean).flatMap((t): (string | HTMLElement)[] => { const p = /^\{(\w+)\}$/.exec(t), port = p && ports.in.find((q) => q.id === p[1]), bare = !/\p{L}\s*$/u.test(before); before = t; if (!port) return [t]; const s = slot(g, n, port, depth); /* Zahlen hintereinander: Jede sagt, was sie ist */ return port.type === 'number' && bare && port.label ? [h('small.sz-name', port.label), s] : [s]; }); };

  function draw() {
    const g = d.area, top = el.scrollTop; rows.clear(); if (!g) { clear(el); return; } const seen = new Set<string>(), events = g.nodes.filter((n) => d.meta(n.type)?.event || n.type === 'fn_in').sort((a, b) => a.y - b.y || a.x - b.x);
    const line = (n: ScriptNode, lead: string): HTMLElement => {
      const m = d.meta(n.type), ports = d.ports(n), shown = new Set([...(m?.say ?? '').matchAll(/\{(\w+)\}/g)].map((x) => x[1])), rest = (ports?.in ?? []).filter((p) => p.type !== 'flow' && !shown.has(p.id)), open = closed.has(n.id), turn = m?.event ? null : swap(g, n), row = h('div.sz-row', { 'data-line': n.id, style: `--c:${GROUP[m?.group ?? 'flow'] ?? '#888'}` }, h('i', icon(ICONS[m?.group ?? 'flow'] ?? 'script')), h('div.sz-text', lead ? h('b', `${lead} `) : null, ...words(g, n, 0), rest.length ? button(open ? 'weniger' : rest.length === 1 ? '1 weitere Angabe' : `${rest.length} weitere Angaben`, () => { if (!closed.delete(n.id)) closed.add(n.id); draw(); }) : null, open ? h('div.sz-more', ...rest.map((p) => h('label', p.label || p.id, slot(g, n, p, 0)))) : null, n.note ? h('em', n.note) : null),
        h('span.sz-tools', iconButton('help', 'Was macht das?', () => d.help(n.type)), turn ? iconButton('down', 'Eine Zeile tiefer', turn) : null, iconButton('trash', 'Zeile löschen', () => cut(n)))); rows.set(n.id, row); return row;
    };
    /** Alles, was auf einen Ausgang folgt */
    const chain = (from: { id: string; port: string }): HTMLElement[] => {
      const next = g.wires.filter((w) => w.a === from.id && w.ap === from.port), out: HTMLElement[] = []; for (const w of next) { const n = g.nodes.find((x) => x.id === w.b); if (!n) continue; if (seen.has(n.id)) { out.push(h('div.sz-jump', button(`weiter bei „${d.ports(n)?.title ?? d.meta(n.type)?.title}“`, () => glow(n.id, true), { icon: 'link' }))); continue; } seen.add(n.id); out.push(...steps(n)); }
      if (!next.length) out.push(h('div.sz-add', button('dann …', (e) => insert(e, from), { icon: 'plus' }))); return out;
    };
    const steps = (n: ScriptNode): HTMLElement[] => {
      const flows = (d.ports(n)?.out ?? []).filter((p) => p.type === 'flow'), row = line(n, ''); if (flows.length <= 1) return [row, ...(flows[0] ? chain({ id: n.id, port: flows[0].id }) : [])];
      const used = (p: Port) => g.wires.some((w) => w.a === n.id && w.ap === p.id); /* Belegte Wege zuerst: So steht oben, was wirklich geschieht */ return [row, ...[...flows.filter(used), ...flows.filter((p) => !used(p))].map((p) => { const label = { yes: n.type === 'if' ? 'dann' : p.label, no: n.type === 'if' ? 'sonst' : p.label }[p.id] ?? (p.label || 'danach'); return h('div.sz-branch', h('b', `${label}:`), ...chain({ id: n.id, port: p.id })); })];
    };
    const cards = events.map((n) => { seen.add(n.id); return h('section.sz-card', { class: d.meta(n.type)?.event ? '' : 'fn' }, line(n, ''), h('div.sz-body', ...chain({ id: n.id, port: 'out' }))); }), left = g.nodes.filter((n) => !seen.has(n.id) && !d.meta(n.type)?.pure && !d.meta(n.type)?.event);
    clear(el, h('p.sz-intro', 'Von oben nach unten gelesen: Wenn etwas geschieht, dann … Klicke auf einen Wert, um ihn zu ändern. Alles hier steht genauso auf der Fläche mit den Bausteinen.'), ...cards, left.length ? h('section.sz-card.loose', h('h4', 'Noch nicht angeschlossen'), ...left.map((n) => line(n, ''))) : null,
      h('div.sz-new', button('Wenn …', (e) => d.ask(at(e), { only: (m) => m.event, placeholder: 'Wodurch beginnt es?' }, (m, values) => d.work(`„${m.title}“ einfügen`, (q) => { q.nodes.push({ id: newId('n'), type: m.type, x: 40, y: q.nodes.length ? Math.max(...q.nodes.map((k) => k.y)) + 260 : 60, ...(Object.keys(values).length ? { values } : {}) }); })), { icon: 'plus', primary: !events.length }))); el.scrollTop = top;
  }
  const glow = (id: string, show = false) => { const r = rows.get(id); if (!r) return; if (show) r.scrollIntoView({ block: 'center', behavior: 'smooth' }); r.classList.remove('live'); void r.offsetWidth; r.classList.add('live'); };
  return { el, draw, glow };
}
