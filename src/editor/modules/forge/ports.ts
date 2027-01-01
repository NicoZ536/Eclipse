/** Bedienfeld für einen Anschluss: dieselben Felder in der Schrittliste und in der Blaupause. */
import { spoken } from '../audio/choices';
import type { Flow } from '../../../pack/shape/kit/flow';
import type { ScriptNode, ScriptValue } from '../../../pack/shape/scripts';
import { fits } from '../../../pack/shape/ports';
import { type Control, colorInput, numberInput, selectInput } from '../../ui/controls';
import { h } from '../../ui/dom';
import { type PickItem, pickInput } from '../../ui/picker';
import { type Form, ownClips, ownFiles } from './fields';
import { before, feed } from './flowmodel';
import type { FlowKind, ForgeNode } from './game';

export type Port = ForgeNode['in'][number];
/** Zugriff auf den Ablauf eines Eintrags */
export interface FlowOf { form: Form; kind: FlowKind; get(): Flow; edit(label: string, fn: (f: Flow) => void, merge?: string): void }
export const TONE: Record<string, string> = { flow: '#f4efe2', number: '#8fd0a0', bool: '#e08b7d', text: '#d79ad8', object: '#79b0f0', place: '#f0c766', any: '#b7b1bf', color: '#f08fc0', enum: '#b9d36a', item: '#e0a35c', list: '#6fd0d0', table: '#8fa4e0', struct: '#c9a0ff' };
/** Was in einem Ablauf „Auslöser“ heißt, ist hier der, der handelt */
const WHO: readonly (readonly [string, string])[] = [['trigger', 'der Handelnde'], ['players', 'alle Helden'], ['near_player', 'nächster anderer Held'], ['companions', 'Begleiter'], ['near_enemy', 'nächster Gegner'], ['enemies', 'alle Gegner'], ['boss', 'der Boss']], WHERE: readonly (readonly [string, string])[] = [['start', 'Startplatz'], ['arena', 'Kampfplatz']];
const LISTED: Record<string, true> = { statuses: true, elements: true, abilities: true, enemies: true, regions: true, rarities: true, resources: true };

export function portItems(fl: FlowOf, node: ScriptNode, p: Port): PickItem[] | null {
  const { part, desk } = fl.form, empty: PickItem[] = p.value === '' ? [{ value: '', label: p.hint?.replace(/^leer = /, '') ?? (p.type === 'object' ? 'niemand' : 'keines') }] : [];
  if (p.list === 'vars') return fl.get().vars.map((v) => ({ value: v.name, label: v.name }));
  if (p.type === 'object' || p.type === 'place') return [...empty, ...[...WHO, ...(p.type === 'place' ? WHERE : [])].map(([value, label]) => ({ value, label, group: 'Allgemein' })), ...(p.type === 'object' ? part.list('enemies').map((x) => ({ value: `enemy:${x.value}`, label: `alle: ${x.label}`, group: 'Gegnerart' })) : [])];
  if (p.list) return spoken(desk.ctx, p.list, [...empty, ...(p.list === 'sounds' ? ownFiles(desk, 'sound') : []), ...(LISTED[p.list] ? part.list(p.list as 'statuses') : part.choices(p.list))]);
  if (p.id === 'clip' && p.options) return [...ownClips(desk), ...p.options.map(([value, label]) => ({ value, label, group: 'Bewegungen des Spiels' }))]; void node;
  return p.options && p.options.length > 7 ? p.options.map(([value, label]) => ({ value, label })) : null;
}
const valueOf = (fl: FlowOf, id: string, p: Port): ScriptValue => fl.get().nodes.find((n) => n.id === id)?.values?.[p.id] ?? p.value ?? '';
export function setPort(fl: FlowOf, title: string, id: string, p: Port, v: ScriptValue, merge = false): void {
  fl.edit(`${title}: ${p.label || 'Wert'}`, (f) => { const n = f.nodes.find((x) => x.id === id); if (!n) return; const values = { ...n.values, [p.id]: v }; if (v === (p.value ?? '')) delete values[p.id]; if (Object.keys(values).length) n.values = values; else delete n.values; f.wires = f.wires.filter((w) => w.b !== id || w.bp !== p.id); }, merge ? `${id}.${p.id}` : undefined);
}
/** Ausgänge davor, die hier passen: Ziel des Zaubers, Getroffener, Menge … */
function sources(fl: FlowOf, metas: ReadonlyMap<string, ForgeNode>, id: string, p: Port): PickItem[] { return before(fl.get(), id).flatMap((n) => (metas.get(n.type)?.out ?? []).filter((o) => o.type !== 'flow' && fits(o.type, p.type)).map((o) => ({ value: `=${n.id}.${o.id}`, label: o.label, group: `aus „${metas.get(n.type)!.title}“` }))); }

export function portControl(fl: FlowOf, metas: ReadonlyMap<string, ForgeNode>, node: ScriptNode, p: Port, o: { /** Leitungen stehen im Bild; hier keine anbieten */ bare?: boolean } = {}): Control | null {
  if (p.type === 'flow') return null; const id = node.id, title = metas.get(node.type)?.title ?? 'Baustein', { ro } = fl.form, get = () => valueOf(fl, id, p), put = (v: ScriptValue, merge = false) => setPort(fl, title, id, p, v, merge), history = fl.form.desk.ctx.history;
  if (p.type === 'number') return numberInput({ get: () => Number(get()) || 0, set: ro ? undefined : (v, ph) => { history.dragging(ph === 'live'); put(v, true); }, min: p.min, max: p.max, step: p.step ?? 1, unit: p.unit, label: p.label });
  if (p.type === 'bool') { const c = h<HTMLInputElement>('input', { type: 'checkbox', disabled: ro, 'aria-label': p.label, onchange: () => put(c.checked) }), refresh = () => { c.checked = !!get() && get() !== 'false'; }; refresh(); return { el: c, refresh }; }
  if (p.type === 'color') return colorInput(() => String(get()) || '#f2c766', ro ? undefined : (v) => put(v, true), p.label);
  const items = portItems(fl, node, p);
  if (items) {
    const from = (): PickItem[] => (o.bare || ro ? [] : sources(fl, metas, id, p)), wire = () => fl.get().wires.find((w) => w.b === id && w.bp === p.id), all = () => [...from(), ...portItems(fl, node, p)!];
    return pickInput({ items: all, get: () => { const w = wire(); return w && !o.bare ? `=${w.a}.${w.ap}` : String(get()); }, name: (v) => all().find((x) => x.value === v)?.label ?? '', set: ro ? undefined : (v) => { const m = /^=([^.]+)\.(.+)$/.exec(v); if (m) fl.edit(`${title}: ${p.label}`, (f) => feed(f, id, p.id, { id: m[1]!, port: m[2]! })); else put(v); }, label: p.label || 'Auswahl', empty: p.need ?? 'wählen …' });
  }
  if (p.options) return selectInput(p.options.map(([value, label]) => ({ value, label })), () => String(get()), ro ? undefined : (v) => put(v), p.label || 'Auswahl');
  const i = h<HTMLInputElement>(p.long ? 'textarea.ed-in' : 'input.ed-in', { ...(p.long ? { rows: 2 } : { type: 'text' }), readonly: ro, 'aria-label': p.label, maxlength: '2000', onchange: () => { const v = i.value; put(p.type === 'any' && v.trim() !== '' && Number.isFinite(Number(v.replace(',', '.'))) ? Number(v.replace(',', '.')) : v); } }), refresh = () => { if (document.activeElement !== i) i.value = String(get()); }; refresh(); return { el: i, refresh };
}
