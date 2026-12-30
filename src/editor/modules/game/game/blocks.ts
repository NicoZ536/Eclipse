import { toText } from '../../../../pack/scripting/kit';
import { debug, fire, forget, peek, resumeScript, stateOf, stepScript, type Task } from '../../../../pack/scripting/run';
import { checkOwnScript } from '../../../../pack/game/check';
import { OWN_LISTS, OWN_NODES, OWN_TARGETS } from '../../../../pack/game/nodes';
import type { OwnWorld } from '../../../../pack/game/world';
import type { Script } from '../../../../pack/shape/scripts';
import type { World } from '../../../../sim/World';
import type { NodeMeta, ScriptingPart, Trace } from '../../scripting/game';

const GROUP_TITLES: Record<string, string> = { event: 'Ereignisse', game: 'Spielregeln', flow: 'Ablauf', logic: 'Bedingung und Rechnen', value: 'Werte lesen', data: 'Text, Listen und Tabellen', actor: 'Dinge und Figuren', world: 'Spielfeld', show: 'Bild, Klang, Text', own: 'Eigene Bausteine' };
/** Bausteine, Prüfung und Fehlersuche des Blaupausen-Fensters für ein eigenes Spiel; dieselbe Schnittstelle, die auch Eclipse anbietet */
export function ownPart(world: () => OwnWorld | null, freeze: (on: boolean) => void, sections: () => Readonly<Record<string, unknown>>): ScriptingPart {
  const nodes: NodeMeta[] = [...OWN_NODES.values()].map((d) => ({ type: d.type, title: d.title, group: d.group, hint: d.hint, words: d.words ?? '', in: d.in, out: d.out, event: !!d.when || !!d.signal, pure: !!d.value })), stops = new Set<string>(); let ear: ((t: Trace) => void) | null = null;
  const listen = () => { debug.watch = ear || stops.size ? { before(script, t: Task) { if (!stops.has(`${script}/${t.n}`)) return false; freeze(true); ear?.({ kind: 'halt', script, node: t.n }); return true; }, passed(script, wire) { ear?.({ kind: 'wire', script, wire }); }, fault(script, node, text) { ear?.({ kind: 'fault', script, node, text }); } } : null; };
  const now = () => world() as unknown as World | null, must = () => { const w = now(); if (!w) throw new Error('Probiere das Spielfeld erst aus, dann lässt sich die Blaupause steuern.'); return w; };
  /** Stand eines Exemplars: das angehaltene, sonst das erste */ const keyOf = (w: World, s: Script): string => { const l = Object.entries(stateOf(w).state).filter(([k, st]) => k === s.id || st.of === s.id); return (l.find(([, st]) => st.halt) ?? l.find(([, st]) => st.dead) ?? l[0])?.[0] ?? s.id; };
  const names = new Map(OWN_TARGETS);
  return {
    nodes, groups: GROUP_TITLES, gateLooks: [], switchLooks: [], stops, scene: () => [], gates: () => [], things: () => [], here: () => null, literal: () => null, show() {}, grab() {},
    list: (id) => OWN_LISTS.get(id)?.items({ registry: null as never, script: { vars: [] } as never, data: (sections().scripts ?? { scripts: [] }) as never, sections: sections() }).map((x) => ({ value: x.id, label: x.name })) ?? [], check: (s, all) => checkOwnScript(s, all),
    listen(fn) { ear = fn; listen(); },
    status(s) { const w = now(), key = w ? keyOf(w, s) : s.id, st = w ? stateOf(w).state[key] : undefined; return { here: !!w && s.on, running: !!st, dead: st?.dead ?? (w ? stateOf(w).faults?.[s.id] : undefined) ?? null, at: st?.halt ? st.stack[st.stack.length - 1]?.n ?? null : null, waiting: st ? st.later.length + st.jobs.length : 0, vars: Object.fromEntries(s.vars.map((v) => { const x = st?.vars[v.name] ?? v.value; return [v.name, Array.isArray(x) && !x.length ? 'niemand' : w ? toText(w, x) : '']; })) }; },
    peek: (s, n) => { const w = now(); return w ? peek(w, s, n, keyOf(w, s)) : null; }, step: (s) => { const w = must(); listen(); return stepScript(w, s, keyOf(w, s))?.n ?? null; }, resume: (s) => { const w = now(); if (w) resumeScript(w, s, keyOf(w, s)); freeze(!!w && !!stateOf(w).state[keyOf(w, s)]?.halt); },
    fire(s, n) { const w = must(), p = world()!.heroes[0]; fire(w, s, n, p ? `a:${p.id}` : '', keyOf(w, s)); }, restart: (s) => { forget(must(), s.id); freeze(false); },
    nameOf(text) { if (names.has(text)) return names.get(text)!; const g = sections().game as { things: { id: string; name: string }[]; levels: { name: string; items: { id: string; name?: string; thing: string }[]; paths: { id: string; name: string }[] }[] }, [head, rest = ''] = text.split(/:(.*)/s); if (head === 'kind') return `alle: ${g.things.find((t) => t.id === rest)?.name ?? rest}`; if (head === 'item') { const i = g.levels.flatMap((l) => l.items).find((x) => x.id === rest); return i?.name ?? g.things.find((t) => t.id === i?.thing)?.name ?? rest; } if (head === 'path') return `Anfang von „${g.levels.flatMap((l) => l.paths).find((p) => p.id === rest)?.name ?? rest}“`; return text === 'start' ? 'Startplatz' : text; },
  };
}
