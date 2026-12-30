/** Fehlersuche am unteren Rand: Beobachtungsliste, Protokoll und Zeitverbrauch je Blaupause. */
import { button, clear, h, iconButton } from '../../ui/dom';
import type { Desk } from './desk';
import type { Trace } from './game';

export interface Watched { script: string; graph: string; node: string; port: string; label: string }
type Tab = 'log' | 'watch' | 'cost';
const MOST = 400;
export interface Drawer { el: HTMLElement; hear(t: Trace): void; watch(w: Watched): void; tick(): void; open(tab?: Tab): void; readonly shown: boolean }
export function drawer(d: Desk, jump: (script: string, graph: string, node: string) => void, nameOf: (script: string, graph: string, node: string) => string): Drawer {
  const lines: { t: number; script: string; graph: string; node: string; text: string; tone: string }[] = [], watched: Watched[] = []; let tab: Tab = 'log', dirty = true, steps = false, costs: { id: string; name: string; ms: number; nodes: number; most: number }[] = [], lastCost = 0; const now = new Map<Watched, HTMLElement>();
  const body = h('div.dw-body'), head = h('div.dw-head', { role: 'tablist' }), el = h('div.dw', { hidden: true }, head, body);
  const write = (script: string, graph: string, node: string, text: string, tone: string, t = d.part && d.ctx.game.kit?.world?.state.time || 0) => { lines.push({ t, script, graph, node, text, tone }); if (lines.length > MOST) lines.splice(0, lines.length - MOST); dirty = true; };
  const open = (to?: Tab) => { if (to) tab = to; el.hidden = false; dirty = true; draw(); };
  const heads: [Tab, string][] = [['log', 'Protokoll'], ['watch', 'Beobachten'], ['cost', 'Zeitverbrauch']];
  function draw() {
    if (el.hidden) return; dirty = false; clear(head, ...heads.map(([id, label]) => h('button.dw-tab', { type: 'button', role: 'tab', 'aria-selected': String(id === tab), onclick: () => { tab = id; draw(); } }, label)), h('span.ed-grow'), tab === 'log' ? h('label.ed-inline', { title: 'Schreibt jeden ausgeführten Baustein mit. Viel Text, hilft aber beim Nachvollziehen.' }, (() => { const c = h<HTMLInputElement>('input', { type: 'checkbox', onchange: () => { steps = c.checked; if (d.part) d.part.trail = steps; } }); c.checked = steps; return c; })(), 'jeden Baustein') : null, tab === 'log' ? button('Leeren', () => { lines.length = 0; draw(); }) : null, iconButton('close', 'Fehlersuche schließen', () => { el.hidden = true; if (d.part) d.part.trail = false; steps = false; })); now.clear();
    if (tab === 'log') { const low = body.scrollHeight - body.scrollTop - body.clientHeight < 30; clear(body, ...(lines.length ? lines.map((l) => h('button.dw-line', { type: 'button', class: l.tone, title: 'Zum Baustein', onclick: () => jump(l.script, l.graph, l.node) }, h('time', l.t.toFixed(2).replace('.', ',')), h('b', nameOf(l.script, l.graph, l.node)), h('span', l.text))) : [h('p.sc-hint', 'Hier stehen Fehler und alles, was der Baustein „Ins Protokoll schreiben“ meldet.')])); if (low) body.scrollTop = body.scrollHeight; }
    else if (tab === 'watch') clear(body, ...(watched.length ? watched.map((w) => { const v = h('output', '–'); now.set(w, v); return h('div.dw-line', h('b', w.label), v, iconButton('search', 'Zum Baustein', () => jump(w.script, w.graph, w.node)), iconButton('trash', 'Nicht mehr beobachten', () => { watched.splice(watched.indexOf(w), 1); draw(); })); }) : [h('p.sc-hint', 'Rechtsklick auf einen Baustein, dann „Beobachten“: Seine Werte stehen hier, solange das Spiel läuft. Variablen zeigen ihren Wert schon links in der Liste.')]));
    else clear(body, ...(costs.length ? [h('div.dw-cost.top', h('b', 'Blaupause'), h('span', 'je Schritt'), h('span', 'Bausteine'), h('span', 'höchstens')), ...costs.map((c) => h('div.dw-cost', h('b', c.name), h('span', `${c.ms.toFixed(3).replace('.', ',')} ms`), h('span', String(Math.round(c.nodes * 10) / 10).replace('.', ',')), h('span', String(c.most)), h('i', { style: `--k:${Math.min(1, c.ms / 2)}` })))] : [h('p.sc-hint', 'Sobald Blaupausen im Spiel laufen, steht hier, wie viel Rechenzeit jede braucht. Ein Schritt des Spiels hat rund 16 ms für alles zusammen.')]));
  }
  return {
    el, open, get shown() { return !el.hidden; },
    hear(t) { if (t.kind === 'note') write(t.script, t.graph, t.node, t.text, '', t.time); else if (t.kind === 'fault') { write(t.script, '', t.node, t.text, 'bad'); } else if (t.kind === 'step' && steps) write(t.script, t.graph, t.node, 'läuft', 'dim'); },
    watch(w) { if (!watched.some((x) => x.script === w.script && x.node === w.node && x.port === w.port && x.graph === w.graph)) watched.push(w); open('watch'); },
    tick() {
      if (el.hidden) return; if (tab === 'cost' && performance.now() - lastCost > 900) { lastCost = performance.now(); costs = Object.entries(d.part?.costs() ?? {}).map(([id, c]) => ({ id, name: d.data.scripts.find((s) => s.id === id)?.name ?? id, ...c })).sort((a, b) => b.ms - a.ms); dirty = true; }
      if (dirty) draw(); if (tab === 'watch') for (const [w, e] of now) { const s = d.data.scripts.find((x) => x.id === w.script), flat = s && d.part ? d.part.flats(s, w.graph, w.node)[0] : undefined; e.textContent = (s && flat && d.part!.valueAt(s, flat, w.port, w.script === d.script?.id ? d.key : undefined)) || '–'; }
    },
  };
}
