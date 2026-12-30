import { toText } from '../../../../pack/scripting/kit';
import { inherit, planOf } from '../../../../pack/scripting/plan';
import { debug, fire, forget, peek, resumeScript, stateOf, stepScript, type Task } from '../../../../pack/scripting/run';
import { SAY } from '../../../../pack/scripting/say';
import { checkOwnScript } from '../../../../pack/game/check';
import { OWN_LISTS, OWN_NODES, OWN_TARGETS } from '../../../../pack/game/nodes';
import type { OwnWorld } from '../../../../pack/game/world';
import type { Script } from '../../../../pack/shape/scripts';
import type { World } from '../../../../sim/World';
import type { NodeMeta, Running, ScriptingPart, Trace } from '../../scripting/game';

const GROUP_TITLES: Record<string, string> = { event: 'Ereignisse', game: 'Spielregeln', flow: 'Ablauf', logic: 'Bedingung und Rechnen', value: 'Werte lesen', data: 'Text, Listen und Tabellen', actor: 'Dinge und Figuren', world: 'Spielfeld', show: 'Bild, Klang, Text', own: 'Eigene Bausteine' };
/** Bausteine, Prüfung und Fehlersuche des Blaupausen-Fensters für ein eigenes Spiel; dieselbe Schnittstelle, die auch Eclipse anbietet */
export function ownPart(world: () => OwnWorld | null, freeze: (on: boolean) => void, sections: () => Readonly<Record<string, unknown>>): ScriptingPart {
  /** Ohne eigenen Satz liest sich ein Baustein als sein Titel mit allen Angaben */ const plain = (title: string, ins: NodeMeta['in']) => `${title}${ins.filter((p) => p.type !== 'flow').map((p) => ` {${p.id}}`).join('')}`;
  const nodes: NodeMeta[] = [...OWN_NODES.values()].map((d) => ({ type: d.type, title: d.title, group: d.group, hint: d.hint, words: d.words ?? '', in: d.in, out: d.out, event: !!d.when || !!d.signal, pure: !!d.value, say: d.say ?? (SAY[d.type]?.[0] && [...SAY[d.type]![0].matchAll(/\{(\w+)\}/g)].every((m) => d.in.some((p) => p.id === m[1])) ? SAY[d.type]![0] : plain(d.title, d.in)), example: d.example ?? '', dynamic: !!d.ports })), stops = new Set<string>(); let ear: ((t: Trace) => void) | null = null, trail = false, costAt = 0; const spent = new Map<string, { ms: number; nodes: number; most: number }>();
  const listen = () => { debug.watch = ear || stops.size ? {
    before(script, t: Task, place, key) { if (trail) ear?.({ kind: 'step', script: place.script || script, graph: place.graph, node: place.node, key }); if (!stops.has(`${place.script || script}/${place.node}`)) return false; freeze(true); ear?.({ kind: 'halt', script, node: place.node, graph: place.graph, flat: t.n, key }); return true; },
    passed(script, _wire, place, key, to) { ear?.({ kind: 'wire', to, script: place.script || script, wire: place.wire, graph: place.graph, key }); }, fault(script, node, text) { ear?.({ kind: 'fault', script, node, text }); }, note(script, key, place, text) { ear?.({ kind: 'note', script, key, node: place.node, graph: place.graph, text, time: world()?.state.time ?? 0 }); },
    spent(script, _key, ms, n) { let c = spent.get(script); if (!c) spent.set(script, (c = { ms: 0, nodes: 0, most: 0 })); c.ms += ms; c.nodes += n; c.most = Math.max(c.most, n); },
  } : null; };
  const now = () => world() as unknown as World | null, must = () => { const w = now(); if (!w) throw new Error('Probiere das Spielfeld erst aus, dann lässt sich die Blaupause steuern.'); return w; };
  const mine = (w: World, s: Script) => Object.entries(stateOf(w).state).filter(([k, st]) => k === s.id || st.of === s.id);
  /** Stand eines Exemplars: das gewünschte, sonst das angehaltene, sonst das erste */ const keyOf = (w: World, s: Script, key?: string): string => { const l = mine(w, s); return (l.find(([k]) => k === key) ?? l.find(([, st]) => st.halt) ?? l.find(([, st]) => st.dead) ?? l[0])?.[0] ?? s.id; };
  const items = (id: string, s: Script | null) => OWN_LISTS.get(id)?.items({ registry: null as never, script: s ?? ({ vars: [] } as never), data: (sections().scripts ?? { scripts: [] }) as never, sections: sections() }) ?? null, names = new Map(OWN_TARGETS);
  return {
    startable: (kind) => ['game', 'object', 'level', 'type'].includes(kind), nodes, groups: GROUP_TITLES, gateLooks: [], switchLooks: [], stops, scene: () => [], gates: () => [], things: () => [], here: () => null, literal: () => null, show() {}, grab() {}, get trail() { return trail; }, set trail(v) { trail = v; },
    list: (id) => items(id, null)?.map((x) => ({ value: x.id, label: x.name })) ?? [], check: (s, all) => checkOwnScript(s, all),
    ports: (n, s, data, fn) => { const d = OWN_NODES.get(n.type); return d ? (d.ports ? d.ports(n, { script: inherit(s, data.scripts), data, ...(fn ? { fn } : {}) }) : d) : null; },
    choices(id, own, data) {
      const s = inherit(own, data.scripts), fns = (l: typeof s.functions, group: string) => (l ?? []).map((f) => ({ id: f.id, name: f.name, group, ...(f.hint ? { note: f.hint } : {}) }));
      switch (id) {
        case 'functions': return [...fns(s.functions, 'Dieser Blaupause'), ...fns(data.library, 'Bausteinsammlung')]; case 'types': return data.scripts.flatMap((x) => (x.owner?.kind === 'type' ? [{ id: x.owner.id, name: x.name }] : [])); case 'structs': return (data.structs ?? []).map((x) => ({ id: x.id, name: x.name })); case 'enums': return (data.enums ?? []).flatMap((e) => e.options.map((o) => ({ id: `${e.id}/${o.id}`, name: o.name, group: e.name })));
        case 'timelines': return s.timelines ?? []; case 'trees': return s.trees ?? []; case 'machines': return s.machines ?? []; case 'states': return (s.machines ?? []).flatMap((m) => m.states.map((x) => ({ id: `${m.id}/${x.id}`, name: x.name, group: m.name }))); default: { const l = items(id, s); return l ? [...l] : null; }
      }
    },
    listen(fn) { ear = fn; listen(); },
    instances(s): Running[] { const w = now(); return w ? mine(w, s).slice(0, 100).map(([key, st]) => ({ key, label: st.self ? world()!.nameOf(st.self) : 'Spiel', dead: st.dead ?? null })) : []; },
    costs() { const at = world()?.state.tick ?? 0, steps = Math.max(1, at - costAt); costAt = at; const out = Object.fromEntries([...spent].map(([k, c]) => [k, { ms: c.ms / steps, nodes: c.nodes / steps, most: c.most }])); spent.clear(); return out; },
    valueAt(s, flat, port, key) { const w = now(), v = w ? peek(w, s, flat, keyOf(w, s, key)) : null; return v?.out[port] ?? v?.in[port] ?? ''; }, flats: (s, graph, node) => [...planOf(s).nodes.values()].filter((n) => n.place.graph === graph && n.place.node === node).map((n) => n.id),
    machines(s, key) { const w = now(), st = w ? stateOf(w).state[keyOf(w, s, key)] : undefined; return Object.fromEntries(Object.entries(st?.machines ?? {}).map(([m, x]) => [m, x.s])); },
    status(s, want) { const w = now(), key = w ? keyOf(w, s, want) : s.id, st = w ? stateOf(w).state[key] : undefined; return { here: !!w && s.on, running: !!st, dead: st?.dead ?? (w ? stateOf(w).faults?.[s.id] : undefined) ?? null, at: st?.halt ? st.stack[st.stack.length - 1]?.n ?? null : null, waiting: st ? st.later.length + st.jobs.length : 0, vars: Object.fromEntries(s.vars.map((v) => { const x = st?.vars[v.name] ?? v.value; return [v.name, Array.isArray(x) && !x.length ? 'niemand' : w ? toText(w, x) : '']; })) }; },
    peek: (s, n, key) => { const w = now(); return w ? peek(w, s, n, keyOf(w, s, key)) : null; },
    step: (s, key) => { const w = must(); listen(); const next = stepScript(w, s, keyOf(w, s, key))?.n ?? null; if (next === null && !Object.values(stateOf(w).state).some((x) => x.halt)) freeze(false); return next; },
    resume: (s, key) => { const w = now(); if (!w) return; const k = keyOf(w, s, key); resumeScript(w, s, k); freeze(!!stateOf(w).state[k]?.halt); },
    fire(s, n, key) { const w = must(), p = world()!.heroes[0]; fire(w, s, n, p ? `a:${p.id}` : '', keyOf(w, s, key)); }, restart: (s) => { forget(must(), s.id); freeze(false); },
    nameOf(text) { if (names.has(text)) return names.get(text)!; const g = sections().game as { things: { id: string; name: string }[]; levels: { name: string; items: { id: string; name?: string; thing: string }[]; paths: { id: string; name: string }[] }[] }, [head, rest = ''] = text.split(/:(.*)/s); if (head === 'kind') return `alle: ${g.things.find((t) => t.id === rest)?.name ?? rest}`; if (head === 'item') { const i = g.levels.flatMap((l) => l.items).find((x) => x.id === rest); return i?.name ?? g.things.find((t) => t.id === i?.thing)?.name ?? rest; } if (head === 'path') return `Anfang von „${g.levels.flatMap((l) => l.paths).find((p) => p.id === rest)?.name ?? rest}“`; return text === 'start' ? 'Startplatz' : text; },
  };
}
