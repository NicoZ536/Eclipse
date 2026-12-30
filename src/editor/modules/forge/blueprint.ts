/** Derselbe Ablauf als Knotenfläche. Beide Ansichten schreiben denselben Inhalt. */
import type { ScriptNode, ScriptWire } from '../../../pack/shape/scripts';
import { fits } from '../../../pack/shape/ports';
import { FLOW_NODES } from '../../../pack/shape/kit/flow';
import { type GraphNode, type GraphPort, type Loose, graph } from '../../ui/graph';
import { button, h } from '../../ui/dom';
import { LINE, type MenuItem, openMenu } from '../../ui/menu';
import { openPicker } from '../../ui/picker';
import { arrange, nextId, wireKey } from './flowmodel';
import type { ForgeNode } from './game';
import { type FlowOf, type Port, TONE, portControl } from './ports';
import { GROUP_TONE, iconOfGroup, nodeItems } from './steps';

export interface Blueprint { el: HTMLElement; /** Knöpfe für die Leiste darüber */ acts: HTMLElement[]; refresh(): void; fit(): void }
/** Zwischenablage für Bausteine, auch von einem Eintrag zum anderen */ let clip: { nodes: ScriptNode[]; wires: ScriptWire[] } | null = null;
export function blueprint(fl: FlowOf, nodes: readonly ForgeNode[], groups: Record<string, string>): Blueprint {
  const metas = new Map(nodes.map((n) => [n.type, n])), { ro } = fl.form, free = (v: number) => Math.round(v / 10) * 10, ctx = fl.form.desk.ctx;
  const flowPort = (id: string, port: string) => metas.get(fl.get().nodes.find((n) => n.id === id)?.type ?? '')?.in.find((p) => p.id === port)?.type === 'flow';
  const guard = (label: string, fn: Parameters<FlowOf['edit']>[1], merge?: string) => { if (ro) ctx.dialogs.toast('Drücke zuerst „Anpassen“, dann lässt sich der Ablauf ändern.'); else fl.edit(label, fn, merge); };
  const g = graph({
    fits, connect: (w, drop) => { const many = flowPort(w.b, w.bp); guard('Verbinden', (f) => { f.wires = f.wires.filter((x) => (!drop || wireKey(x) !== wireKey(drop)) && (many || x.b !== w.b || x.bp !== w.bp) && wireKey(x) !== wireKey(w)); f.wires.push({ ...w }); }); },
    disconnect: (l) => { const k = new Set(l.map(wireKey)); guard('Leitung lösen', (f) => { f.wires = f.wires.filter((w) => !k.has(wireKey(w))); }); },
    move: (l) => guard('Bausteine verschieben', (f) => { for (const m of l) Object.assign(f.nodes.find((n) => n.id === m.id) ?? {}, { x: free(m.x), y: free(m.y) }); }), resizeFrame() { /* Abläufe haben keine Rahmen */ }, renameFrame() { /* wie oben */ },
    ask: (c, at, loose) => add(c, at, loose), menu: (c, at, on) => openMenu(menu(c, at, on), c.x, c.y), open: (id) => void comment(id),
    key(k, at) { const l = g.selected; switch (k) { case 'delete': remove(l); return true; case 'copy': return copy(l); case 'cut': if (copy(l)) remove(l); return true; case 'paste': paste(at); return true; case 'duplicate': { const was = clip; if (copy(l)) paste({ x: at.x + 30, y: at.y + 30 }); clip = was; return true; } default: return false; } },
  });
  function add(client: { x: number; y: number }, at: { x: number; y: number }, loose: Loose | null) {
    if (ro) return void ctx.dialogs.toast('Drücke zuerst „Anpassen“, dann lässt sich der Ablauf ändern.'); if (fl.get().nodes.length >= FLOW_NODES) return void ctx.dialogs.toast(`Mehr als ${FLOW_NODES} Bausteine hat kein Ablauf.`, 'bad');
    const into = (m: ForgeNode): Port | undefined => (!loose ? undefined : loose.side === 'out' ? m.in.find((p) => fits(loose.type, p.type)) : m.out.find((p) => fits(p.type, loose.type)));
    openPicker(client, [...nodeItems(nodes.filter((m) => !m.event && (!loose || into(m))), groups), ...nodes.filter((m) => m.event && (!loose || into(m))).map((m) => ({ value: m.type, label: m.title, group: groups.event, note: m.hint, color: GROUP_TONE.event }))], (type) => {
      const m = metas.get(type)!, p = into(m); let id = ''; fl.edit(`„${m.title}“ einfügen`, (f) => { id = nextId(f); f.nodes.push({ id, type, x: free(loose?.side === 'in' ? at.x - 220 : at.x), y: free(at.y - 14) }); if (loose && p) { const w = loose.side === 'out' ? { a: loose.node, ap: loose.port, b: id, bp: p.id } : { a: id, ap: p.id, b: loose.node, bp: loose.port }; f.wires = f.wires.filter((x) => p.type === 'flow' || x.b !== w.b || x.bp !== w.bp); f.wires.push(w); } }); g.pick([id], 'need');
    }, { placeholder: loose ? 'Womit verbinden?' : 'Baustein suchen …', empty: 'Dazu passt kein Baustein.' });
  }
  const remove = (ids: readonly string[]) => { if (!ids.length) return; const k = new Set(ids); guard(ids.length > 1 ? `${ids.length} Bausteine löschen` : 'Baustein löschen', (f) => { f.nodes = f.nodes.filter((n) => !k.has(n.id)); f.wires = f.wires.filter((w) => !k.has(w.a) && !k.has(w.b)); }); };
  const copy = (ids: readonly string[]) => { const k = new Set(ids), f = fl.get(); if (!ids.length) return false; clip = structuredClone({ nodes: f.nodes.filter((n) => k.has(n.id)), wires: f.wires.filter((w) => k.has(w.a) && k.has(w.b)) }); return clip.nodes.length > 0; };
  const paste = (at: { x: number; y: number }) => { if (!clip) return; const c = clip, known = c.nodes.filter((n) => metas.has(n.type)); if (fl.get().nodes.length + known.length > FLOW_NODES) return void ctx.dialogs.toast(`Mehr als ${FLOW_NODES} Bausteine hat kein Ablauf.`, 'bad'); const x = Math.min(...known.map((n) => n.x)), y = Math.min(...known.map((n) => n.y)), made: string[] = []; guard('Bausteine einfügen', (f) => { const ids = new Map<string, string>(); for (const n of known) { const id = nextId(f); ids.set(n.id, id); made.push(id); f.nodes.push({ ...structuredClone(n), id, x: free(n.x - x + at.x), y: free(n.y - y + at.y) }); } for (const w of c.wires) if (ids.has(w.a) && ids.has(w.b)) f.wires.push({ ...w, a: ids.get(w.a)!, b: ids.get(w.b)! }); }); g.pick(made, 'need'); };
  const comment = async (id: string) => { if (ro) return; const n = fl.get().nodes.find((x) => x.id === id); if (!n) return; const t = await ctx.dialogs.prompt({ title: 'Kommentar am Baustein', label: 'Text (leer entfernt ihn)', value: n.note ?? '', check: () => '' }); if (t !== null) fl.edit('Kommentar', (f) => { const x = f.nodes.find((y) => y.id === id); if (x) { if (t) x.note = t; else delete x.note; } }); };
  const tidy = () => { guard('Aufräumen', (f) => arrange(f, (id) => g.el.querySelector<HTMLElement>(`[data-node="${id}"]`)?.offsetHeight ?? 220)); requestAnimationFrame(() => g.fit()); };
  const menu = (c: { x: number; y: number }, at: { x: number; y: number }, on: { node?: string; wire?: ScriptWire }): MenuItem[] => {
    if (on.wire) return [{ label: 'Leitung lösen', icon: 'close', run: () => guard('Leitung lösen', (f) => { f.wires = f.wires.filter((w) => wireKey(w) !== wireKey(on.wire!)); }) }];
    if (on.node) return [{ label: 'Kommentar …', icon: 'edit', run: () => void comment(on.node!) }, { label: 'Kopieren', icon: 'copy', key: 'Strg+C', run: () => void copy(g.selected) }, LINE, { label: 'Löschen', icon: 'trash', danger: true, key: 'Entf', run: () => remove(g.selected) }];
    return [{ label: 'Baustein einfügen …', icon: 'plus', key: 'Tab', run: () => add(c, at, null) }, { label: 'Einfügen', icon: 'copy', key: 'Strg+V', disabled: !clip, run: () => paste(at) }, LINE, { label: 'Alles zeigen', icon: 'maximize', key: 'F', run: () => g.fit() }, { label: 'Aufräumen', run: tidy }];
  };
  const draw = () => {
    const f = fl.get(), port = (n: ScriptNode) => (p: Port): GraphPort => ({ id: p.id, label: p.label, type: p.type, color: TONE[p.type] ?? '#b7b1bf', flow: p.type === 'flow', hint: p.hint, control: () => portControl(fl, metas, n, p, { bare: true }) });
    g.set({ wires: f.wires, frames: [], nodes: f.nodes.map((n): GraphNode => { const m = metas.get(n.type), lost = m && !m.event && !m.pure && !f.wires.some((w) => w.b === n.id && w.bp === 'in'); return { id: n.id, x: n.x, y: n.y, title: m?.title ?? n.type, color: GROUP_TONE[m?.group ?? 'flow'] ?? '#888', icon: iconOfGroup(m?.group ?? 'flow'), hint: m?.hint, in: (m?.in ?? []).map(port(n)), out: (m?.out ?? []).map(port(n)), note: n.note, error: m ? undefined : 'Diesen Baustein gibt es hier nicht.', warn: lost ? 'Hier kommt kein Ablauf an.' : undefined, sig: n.type }; }) });
  };
  draw(); const acts = [button('Baustein', (e) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); add({ x: r.left, y: r.bottom + 2 }, g.center(), null); }, { icon: 'plus', disabled: ro }), button('Aufräumen', tidy, { icon: 'layout', disabled: ro })], el = h('div.fg-graph', g.el);
  return { el, acts, refresh: () => { draw(); g.refresh(); }, fit: () => g.fit(undefined, 0.7) };
}
