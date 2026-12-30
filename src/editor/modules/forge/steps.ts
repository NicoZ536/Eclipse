/** Ablauf als Liste von Schritten: Wann geschieht es, was geschieht, was folgt daraus. Dieselben Bausteine wie in der Blaupause, nur untereinander. */
import type { ScriptNode } from '../../../pack/shape/scripts';
import type { Control } from '../../ui/controls';
import { button, h, iconButton } from '../../ui/dom';
import { icon } from '../../ui/icons';
import { LINE, openMenu } from '../../ui/menu';
import { type PickItem, openPicker } from '../../ui/picker';
import { addStep, copyStep, dropStep, feed, follows, swapSteps } from './flowmodel';
import type { ForgeNode } from './game';
import { type FlowOf, type Port, portControl } from './ports';

export const GROUP_TONE: Record<string, string> = { event: '#c0483a', flow: '#8b8595', logic: '#5e9c6e', value: '#4f8f8a', data: '#4f8f8a', actor: '#4a77bd', world: '#a8763a', show: '#8a5cb0', reward: '#c09a3e', fight: '#c96a3a' };
const GROUP_ICON: Record<string, string> = { event: 'record', flow: 'script', logic: 'check', value: 'tag', data: 'tag', actor: 'person', world: 'cube', show: 'effect', reward: 'plus', fight: 'cut' };
export const iconOfGroup = (g: string): string => GROUP_ICON[g] ?? 'effect';
/** Was man fast immer einstellt; der Rest steht unter „Mehr“ */
const MAIN: Record<string, readonly string[]> = { k_strike: ['shape', 'r', 'arc', 'w', 'inner', 'dmg', 'at', 'origin', 'push', 'status', 'dur', 'heavy'], k_bolt: ['look', 'n', 'arc', 'dmg', 'speed', 'range', 'pierce', 'homing', 'boom', 'boomDmg', 'status', 'dur'], k_field: ['look', 'where', 'r', 'arm', 'life', 'every', 'dmg', 'heal', 'status', 'dur'], k_wave: ['kind', 'look', 'n', 'len', 'arm', 'dmg', 'status', 'dur'], k_chain: ['n', 'r', 'dmg', 'less', 'status', 'dur'], k_burst: ['where', 'r', 'dmg', 'push', 'status', 'dur', 'fx'] };
/** Fragt etwas nur, wenn es etwas ausmacht */
function shown(type: string, port: string, v: (id: string) => unknown): boolean {
  if (['dur', 'stacks', 'chance'].includes(port) && ['k_strike', 'k_bolt', 'k_field', 'k_wave', 'k_chain', 'k_burst'].includes(type)) return !!v('status'); if (['dur2', 'stacks2', 'chance2'].includes(port)) return !!v('status2');
  if (type === 'k_strike') { const s = v('shape'); if (port === 'arc') return s === 'cone'; if (port === 'w') return s === 'rect'; if (port === 'inner') return s === 'ring'; if (port === 'off') return s === 'circle' || s === 'rect'; }
  if (type === 'k_bolt') { if (port === 'arc') return Number(v('n')) > 1; if (port === 'boomDmg') return Number(v('boom')) > 0; } if (type === 'k_life') { if (port === 'phase') return v('on') === 'phase'; if (port === 'share') return v('on') === 'low'; if (port === 'every') return v('on') === 'tick'; }
  if (type === 'k_wave' && ['n', 'gap'].includes(port)) return v('kind') === 'ring'; if (port === 'r' && ['k_boost', 'k_mend', 'k_pull', 'k_find'].includes(type)) return ['ally', 'allies', 'around', 'foes'].includes(String(v('whom'))); return true;
}
export const nodeItems = (nodes: readonly ForgeNode[], groups: Record<string, string>): PickItem[] => { const order = ['fight', 'show', 'actor', 'reward', 'flow', 'logic', 'world', 'value', 'data']; return [...nodes].sort((a, b) => (order.indexOf(a.group) + 99) % 99 - (order.indexOf(b.group) + 99) % 99).map((m) => ({ value: m.type, label: m.title, group: groups[m.group], note: m.hint, words: m.words, color: GROUP_TONE[m.group] })); };

export function stepsView(fl: FlowOf, nodes: readonly ForgeNode[], groups: Record<string, string>, open: Set<string>): Control {
  const metas = new Map(nodes.map((n) => [n.type, n])), controls: Control[] = [], { ro } = fl.form, f = fl.get(), drawn = new Set<string>(), events = nodes.filter((n) => n.event);
  const choose = (e: MouseEvent, items: PickItem[], pick: (v: string) => void, placeholder: string) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); openPicker({ x: r.left, y: r.bottom + 2 }, items, pick, { placeholder }); };
  const plus = (from: { id: string; port: string }, label: string) => (ro ? null : button(label, (e) => choose(e, nodeItems(nodes.filter((n) => !n.event && !n.pure), groups), (t) => fl.edit(`„${metas.get(t)!.title}“ hinzufügen`, (x) => { addStep(x, t, from); }), 'Was soll geschehen?'), { icon: 'plus' }));
  const field = (n: ScriptNode, p: Port): HTMLElement | null => {
    const wire = f.wires.find((w) => w.b === n.id && w.bp === p.id), src = wire && f.nodes.find((x) => x.id === wire.a), meta = src && metas.get(src.type), c = portControl(fl, metas, n, p); if (!c) return null; controls.push(c);
    /* Wahlfelder zeigen ihre Quelle selbst; bei Zahlen und Texten steht sie daneben */ const chip = wire && !c.el.matches('.pk-btn') ? h('span.fg-from', { title: 'Der Wert kommt aus einem anderen Baustein' }, `aus „${meta?.title ?? 'Baustein'}“`, ro ? null : iconButton('close', 'Verbindung lösen und selbst eintragen', () => fl.edit(`${p.label}: Verbindung lösen`, (x) => feed(x, n.id, p.id, null)), { cls: 'small' })) : null;
    return h('div.ed-field', { 'data-key': `${n.id}.${p.id}`, title: p.hint }, h('span.ed-lab', { title: p.hint ?? p.label }, p.label || 'Auswahl'), chip ?? c.el);
  };
  const body = (n: ScriptNode, meta: ForgeNode): HTMLElement | null => {
    const value = (id: string) => n.values?.[id] ?? meta.in.find((p) => p.id === id)?.value ?? '', main = MAIN[n.type], ports = meta.in.filter((p) => p.type !== 'flow' && (shown(n.type, p.id, value) || f.wires.some((w) => w.b === n.id && w.bp === p.id))), wide = open.has(`more.${n.id}`), first = main && !wide ? ports.filter((p) => main.includes(p.id) || (n.values?.[p.id] !== undefined && n.values[p.id] !== (p.value ?? ''))) : ports, rest = ports.length - first.length;
    if (!ports.length) return null; return h('div.fg-fields', ...first.map((p) => field(n, p)), main && (rest > 0 || wide) ? h('div.ed-field.act', h('button.fg-more', { type: 'button', onclick: (e: MouseEvent) => { if (!open.delete(`more.${n.id}`)) open.add(`more.${n.id}`); (e.currentTarget as HTMLElement).dispatchEvent(new CustomEvent('fg-redraw', { bubbles: true })); } }, wide ? 'Weniger zeigen' : `Mehr einstellen (${rest})`)) : null);
  };
  const menu = (e: MouseEvent, n: ScriptNode, from: { id: string; port: string } | null, i: number, count: number) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(), t = metas.get(n.type)?.title ?? 'Schritt'; openMenu([...(from && i > 0 ? [{ label: 'Früher', icon: 'up', run: () => fl.edit('Schritte umordnen', (x) => swapSteps(x, from.id, from.port, i, i - 1)) }] : []), ...(from && i < count - 1 ? [{ label: 'Später', icon: 'down', run: () => fl.edit('Schritte umordnen', (x) => swapSteps(x, from.id, from.port, i, i + 1)) }] : []), ...(from ? [{ label: 'Verdoppeln', icon: 'copy', run: () => fl.edit(`„${t}“ verdoppeln`, (x) => { copyStep(x, n.id); }) }] : []), LINE, { label: 'Entfernen', icon: 'trash', danger: true, run: () => fl.edit(`„${t}“ entfernen`, (x) => dropStep(x, n.id, !from)) }], r.left, r.bottom + 2); };
  const step = (n: ScriptNode, from: { id: string; port: string }, i: number, count: number, depth: number): HTMLElement => {
    const meta = metas.get(n.type); if (drawn.has(n.id)) return h('p.fg-note', `weiter bei „${meta?.title ?? n.type}“`); drawn.add(n.id);
    if (!meta) return h('div.fg-step.bad', h('header', h('b', n.type), h('small', 'Diesen Baustein gibt es hier nicht.'), ro ? null : iconButton('trash', 'Entfernen', () => fl.edit('Baustein entfernen', (x) => dropStep(x, n.id)))));
    const outs = meta.out.filter((p) => p.type === 'flow' && p.id !== 'out'), next = meta.out.some((p) => p.id === 'out') ? follows(f, n.id, 'out') : [];
    const card = h('div.fg-step', { 'data-step': n.id, 'data-type': n.type, style: `--tone:${GROUP_TONE[meta.group] ?? '#888'}` }, h('header', icon(iconOfGroup(meta.group)), h('b', { title: meta.hint }, meta.title), h('small', meta.hint), ro ? null : iconButton('more', `${meta.title}: umordnen, verdoppeln, entfernen`, (e) => menu(e, n, from, i, count))), body(n, meta),
      ...outs.map((p) => { const l = follows(f, n.id, p.id); return h('div.fg-branch', { 'data-out': p.id }, h('span.fg-when', p.label || p.id), ...l.map((x, j) => step(x, { id: n.id, port: p.id }, j, l.length, depth + 1)), plus({ id: n.id, port: p.id }, l.length ? 'Noch ein Schritt' : 'Schritt')); }));
    if (!next.length && (ro || !meta.out.some((p) => p.id === 'out'))) return card; return h('div.fg-run', card, ...next.map((x, j) => h('div.fg-then', h('span.fg-when', 'danach'), step(x, { id: n.id, port: 'out' }, j, next.length, depth))), next.length ? null : h('div.fg-then.add', plus({ id: n.id, port: 'out' }, 'danach')));
  };
  const heads = f.nodes.filter((n) => metas.get(n.type)?.event), el = h('div.fg-flow', ...heads.map((n) => {
    const meta = metas.get(n.type)!, l = follows(f, n.id, 'out'); drawn.add(n.id);
    return h('section.fg-event', { 'data-step': n.id, 'data-type': n.type }, h('header', icon('record'), h('b', { title: meta.hint }, meta.title), h('small', meta.hint), ro ? null : iconButton('trash', `„${meta.title}“ mit allem dahinter entfernen`, () => fl.edit(`„${meta.title}“ entfernen`, (x) => dropStep(x, n.id, true)))), body(n, meta), ...l.map((x, i) => step(x, { id: n.id, port: 'out' }, i, l.length, 0)), l.length || ro ? null : h('p.fg-none', 'Hier geschieht noch nichts.'), plus({ id: n.id, port: 'out' }, l.length ? 'Noch ein Schritt' : 'Schritt hinzufügen'));
  }));
  if (!heads.length) el.append(h('p.fg-none', ro ? 'Dieser Eintrag hat keinen eigenen Ablauf.' : 'Noch kein Ablauf. Wähle, wann etwas geschehen soll.')); const loose = f.nodes.filter((n) => !drawn.has(n.id) && !metas.get(n.type)?.pure);
  if (loose.length) el.append(h('p.fg-note.warn', `${loose.length === 1 ? 'Ein Baustein hängt' : `${loose.length} Bausteine hängen`} an nichts und tut deshalb nichts. In der Blaupause kannst du ihn verbinden oder löschen.`));
  if (!ro && events.length) el.append(button('Weiterer Zeitpunkt', (e) => choose(e, events.map((n) => ({ value: n.type, label: n.title, note: n.hint })), (t) => fl.edit(`„${metas.get(t)!.title}“ hinzufügen`, (x) => { addStep(x, t, null); }), 'Wann soll etwas geschehen?'), { icon: 'plus', title: 'Ein weiteres Ereignis, auf das etwas folgt' }));
  return { el, refresh: () => { for (const c of controls) c.refresh(); } };
}
