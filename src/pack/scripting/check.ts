/** Prüft Blaupausen: Bausteine, Leitungen, Verweise, Funktionen, Automaten, Bäume und Vererbung. Der Editor zeigt die Befunde am Baustein samt Vorschlag, das Einspielen verweigert bei Fehlern. */
import type * as registry from '../../sim/registry';
import type { Finding } from '../section';
import { type Data, ownerId, ownerOf, type Script, type ScriptGraph, type ScriptsData, type TreeNode, type VarType } from '../shape/scripts';
import { fits, LISTS, NODES, OWN_CLIP, type Port, portsOf, SIM_LISTS } from './nodes';
import { functionOf, inherit, planOf } from './plan';
import { lineage } from './state';

/** Behebung, die der Editor mit einem Klick ausführt */
export type Fix =
  | { kind: 'reset'; port: string; label: string } | { kind: 'value'; port: string; value: string | number | boolean; label: string } | { kind: 'remove'; label: string } | { kind: 'unwire'; port: string; label: string }
  | { kind: 'variable'; name: string; label: string } | { kind: 'insert'; type: string; label: string };
export interface NodeFinding extends Finding { node?: string; /** Funktion, Baum oder Automat, worin es steht; fehlt = Hauptablauf */ graph?: string; /** Was hilft */ hint?: string; fix?: Fix }

type Registry = typeof registry;
/** Kennungen, die eine Liste zulässt; null = hier nicht bekannt (Klänge, Effekte, Filme) */
export function listIds(r: Registry, port: Port, s: Script, data: ScriptsData = { scripts: [] }): readonly string[] | null {
  switch (port.list) {
    case 'enemies': return r.Enemies.ids(); case 'elites': return r.EliteMods.ids(); case 'statuses': return r.Statuses.ids(); case 'abilities': return r.Abilities.ids(); case 'regions': return r.Regions.ids();
    case 'elements': case 'resources': case 'rarities': return (SIM_LISTS as Record<string, readonly string[]>)[port.list]!;
    case 'vars': return s.vars.map((v) => v.name); case 'zones': return [...s.places.filter((p) => p.kind === 'zone').map((p) => `place:${p.id}`), ...(s.parts ?? []).filter((p) => p.kind === 'zone').map((p) => `part:${p.id}`)];
    case 'functions': return [...(s.functions ?? []), ...(data.library ?? [])].map((f) => f.id); case 'types': return data.scripts.flatMap((x) => (x.owner?.kind === 'type' ? [x.owner.id] : [])); case 'structs': return (data.structs ?? []).map((x) => x.id);
    case 'timelines': return (s.timelines ?? []).map((x) => x.id); case 'trees': return (s.trees ?? []).map((x) => x.id); case 'states': return (s.machines ?? []).flatMap((m) => m.states.map((x) => `${m.id}/${x.id}`)); case 'machines': return (s.machines ?? []).map((m) => m.id);
    case 'enums': return (data.enums ?? []).flatMap((e) => e.options.map((o) => `${e.id}/${o.id}`));
  }
  const own = port.list ? LISTS.get(port.list) : undefined; if (own?.foreign) return null; if (own) return own.items({ registry: r, script: s, data, sections: {} }).map((x) => x.id);
  return port.options?.map(([v]) => v) ?? null;
}
/** Selbst angelegtes steht in einem anderen Abschnitt; ob es ihn gibt, prüft ./links am ganzen Projekt */ const OWNED = new Set(['enemies', 'statuses', 'abilities', 'callable', 'tokens']);
export const isOwn = (p: Pick<Port, 'list'>, v: string): boolean => !!p.list && OWNED.has(p.list) && v.startsWith('x_');
/** Angaben, ohne die ein Baustein nichts tun kann */
const NEED: Record<string, string> = { vars: 'Hier fehlt die Variable.', zones: 'Hier fehlt die Zone.', scenes: 'Hier fehlt die Angabe, was starten soll.', films: 'Hier fehlt die Angabe, welcher Film laufen soll.' };
/** Leitungen, die mit einem Zwischenschritt doch passen */
function bridge(from: string, to: string): Fix | undefined {
  if (to === 'number' && from === 'text') return { kind: 'insert', type: 'to_number', label: '„Text in Zahl“ dazwischensetzen' };
  if (to === 'number' && (from === 'object' || from === 'list')) return { kind: 'insert', type: 'list_size', label: '„Anzahl der Einträge“ dazwischensetzen' };
  if (to === 'bool' && from === 'text') return { kind: 'insert', type: 'text_is', label: '„Text ist“ dazwischensetzen' };
  return undefined;
}
const inKind = (type: VarType, v: Data): boolean => (type === 'number' ? typeof v === 'number' : type === 'bool' ? typeof v === 'boolean' : type === 'list' ? Array.isArray(v) || v === '' : type === 'table' || type === 'struct' ? (typeof v === 'object' && !Array.isArray(v)) || v === '' : typeof v === 'string' || (type === 'object' && Array.isArray(v)));

export function checkLinks(own: Script, r: Registry, data: ScriptsData = { scripts: [own] }): NodeFinding[] {
  const out: NodeFinding[] = [], s = inherit(own, data.scripts), push = (level: Finding['level'], text: string, more: Partial<NodeFinding> = {}) => { out.push({ level, text, ...more }); };
  if (s.scope.region && !r.Regions.find(s.scope.region) && s.scope.region !== 'hub') push('error', `Das Gebiet „${s.scope.region}“ gibt es nicht.`);
  // Expeditionen würfeln ihre Karte jedes Mal neu; nur die Zuflucht ist immer dieselbe.
  const moving = 'Im normalen Spiel ist jede Karte neu gewürfelt, dort läuft es so gut wie nie.';
  if (s.scope.region !== 'hub') {
    if (s.scope.seed !== undefined) push('warn', `Gilt nur auf der Karte mit Startwert ${s.scope.seed}. ${moving} Wähle bei „gilt“ ein Gebiet oder einen Auftrag.`);
    else for (const p of s.places) if (p.base === 'map') push('warn', `Der Ort „${p.name}“ steht an einer festen Stelle der Karte, das Skript gilt aber auf verschiedenen Karten. Stelle seinen Bezug auf Startplatz oder Bossarena.`);
  }
  for (const p of own.placed ?? []) if (p.base === 'map' && p.scope.region !== 'hub') push('warn', `Das Exemplar „${p.name}“ steht an einer festen Stelle der Karte. ${moving} Stelle seinen Bezug auf Startplatz oder Bossarena.`);
  const o = ownerOf(own); if (own.extends) { const up = lineage(own, data.scripts); if (up.length < 2) push('error', `Der Elternbaustein „${own.extends}“ fehlt.`, { hint: 'Wähle bei „erbt von“ einen anderen oder keinen.' }); }
  if (o.kind === 'creature' && !r.Enemies.find(ownerId(o))) push('error', `Den Gegner „${ownerId(o)}“ gibt es nicht.`); if (o.kind === 'ability' && !r.Abilities.find(ownerId(o))) push('error', `Die Fähigkeit „${ownerId(o)}“ gibt es nicht.`);
  for (const p of own.parts ?? []) if (p.kind === 'creature' && !r.Enemies.find(p.look ?? 'lost')) push('error', `Bestandteil „${p.name}“: Den Gegner „${p.look}“ gibt es nicht.`); else if (p.kind === 'behaviour' && !data.scripts.some((x) => x.owner?.kind === 'type' && x.owner.id === p.look)) push('error', `Bestandteil „${p.name}“: Der angehängte Baustein fehlt.`);
  for (const v of own.vars) if (!inKind(v.type, v.value)) push('error', `Die Variable „${v.name}“ hat einen Anfangswert, der nicht zu ihrer Art passt.`);

  const graph = (g: ScriptGraph, id: string | undefined, vars: readonly string[]) => {
    const fn = id ? functionOf(s, data, id) : undefined, ctx = { script: s, data, ...(fn ? { fn } : {}) }, at = id ? { graph: id } : {}, nodes = new Map(g.nodes.map((n) => [n.id, { n, p: portsOf(n, ctx) }])), fed = new Set(g.wires.map((w) => `${w.b}.${w.bp}`));
    const say = (level: Finding['level'], node: string, text: string, more: Partial<NodeFinding> = {}) => push(level, text, { node, ...at, ...more });
    for (const n of g.nodes) {
      const d = NODES.get(n.type), ports = nodes.get(n.id)!.p; if (!d || !ports) { say('error', n.id, `Die Bausteinart „${n.type}“ gibt es nicht.`, { fix: { kind: 'remove', label: 'Baustein entfernen' } }); continue; } const title = ports.title ?? d.title;
      if (n.type === 'call' && !functionOf(s, data, String(n.values?.fn ?? ''))) { say('error', n.id, n.values?.fn ? `${title}: Die Funktion gibt es nicht mehr.` : 'Eigene Funktion: Hier fehlt die Funktion.', { fix: { kind: 'remove', label: 'Baustein entfernen' } }); continue; }
      if (d.owners && !d.owners.includes(o.kind)) say('warn', n.id, `${title}: Dieser Baustein ist für eine andere Art von Blaupause gedacht und tut hier nichts.`);
      if (d.run && ports.in.some((p) => p.type === 'flow') && !ports.in.some((p) => p.type === 'flow' && fed.has(`${n.id}.${p.id}`))) say('warn', n.id, `${title}: Hier kommt kein Ablauf an.`, { hint: 'Ziehe eine Leitung von einem Ereignis oder Baustein davor an seinen linken oberen Anschluss.' });
      if (d.when && n.type !== 'fn_in' && !g.wires.some((w) => w.a === n.id && w.ap === 'out')) say('warn', n.id, `${title}: Auf dieses Ereignis folgt nichts.`, { hint: 'Ziehe vom weißen Pfeil rechts eine Leitung zum ersten Baustein, der etwas tun soll.' });
      for (const p of ports.in) {
        if (p.type === 'flow' || fed.has(`${n.id}.${p.id}`)) continue; const v = n.values?.[p.id] ?? p.value ?? '', name = `${title}, ${p.label || 'Auswahl'}`, reset: Fix = { kind: 'reset', port: p.id, label: 'Auf die Vorgabe zurücksetzen' };
        if (typeof v === 'string' && v) {
          const ids = p.list === 'vars' ? vars : listIds(r, p, s, data), free = v.startsWith('scene:') || (n.type === 'anim' && v.startsWith(OWN_CLIP)) || isOwn(p, v);
          if (ids && !ids.includes(v) && !free) say('error', n.id, `${name}: „${v}“ gibt es nicht.`, p.list === 'vars' ? { fix: { kind: 'variable', name: v, label: `Variable „${v}“ anlegen` } } : { fix: reset });
          const m = /^(place|part):(.*)$/.exec(v); if (m && !(m[1] === 'place' ? s.places : s.parts ?? []).some((q) => q.id === m[2])) say('error', n.id, `${title}, ${p.label || 'Ort'}: Den Ort gibt es nicht mehr.`, { fix: reset });
          if (v.startsWith('enemy:') && !v.startsWith('enemy:x_') && !r.Enemies.find(v.slice(6))) say('error', n.id, `${title}: Den Gegner „${v.slice(6)}“ gibt es nicht.`, { fix: reset });
        } else if (v === '' && (p.need || NEED[p.list ?? ''])) say('error', n.id, `${title}: ${p.need ?? NEED[p.list!]}`);
        if (typeof v === 'number' && ((p.min !== undefined && v < p.min) || (p.max !== undefined && v > p.max))) say('error', n.id, `${title}, ${p.label}: ${v} liegt außerhalb von ${p.min ?? '−∞'} bis ${p.max ?? '∞'}.`, { fix: { kind: 'value', port: p.id, value: Math.min(p.max ?? v, Math.max(p.min ?? v, v)), label: 'Auf den nächsten erlaubten Wert stellen' } });
      }
    }
    for (const w of g.wires) {
      const a = nodes.get(w.a)?.p, b = nodes.get(w.b)?.p, pa = a?.out.find((p) => p.id === w.ap), pb = b?.in.find((p) => p.id === w.bp); if (!a || !b) continue; const cut: Fix = { kind: 'unwire', port: w.bp, label: 'Leitung lösen' };
      if (!pa || !pb) say('error', w.b, 'Eine Leitung führt an einen Anschluss, den es nicht gibt.', { fix: cut }); else if (!fits(pa.type, pb.type)) say('error', w.b, `„${pa.label}“ passt nicht an „${pb.label}“.`, { fix: bridge(pa.type, pb.type) ?? cut });
    }
  };
  const names = s.vars.map((v) => v.name); graph(own, undefined, names);
  for (const f of own.functions ?? []) checkFn(f.id, names);
  function checkFn(id: string, outer: readonly string[]) {
    const f = functionOf(own, data, id)!, at = { graph: id }; graph(f, id, [...f.vars.map((v) => v.name), ...outer]);
    if (!f.pure && !f.nodes.some((n) => n.type === 'fn_in')) push('error', `Funktion „${f.name}“: Ihr Eingang fehlt.`, at); if (f.nodes.filter((n) => n.type === 'fn_in').length > 1) push('error', `Funktion „${f.name}“: Es darf nur einen Eingang geben.`, at);
    if (f.out.length && !f.nodes.some((n) => n.type === 'fn_out')) push('warn', `Funktion „${f.name}“: Ohne „Ergebnis der Funktion“ kommen ihre Ausgänge nie an.`, at);
    if (f.pure) for (const n of f.nodes) if (NODES.get(n.type)?.run && n.type !== 'fn_out' && !(n.type === 'call' && functionOf(s, data, String(n.values?.fn))?.pure)) push('error', `Funktion „${f.name}“ rechnet nur einen Wert aus. „${NODES.get(n.type)!.title}“ kann darin nichts tun.`, { ...at, node: n.id });
  }
  for (const m of own.machines ?? []) for (const l of m.links) {
    const say = (t: string) => push('error', `Automat „${m.name}“: ${t}`, { graph: m.id, node: l.id });
    if (l.when.kind === 'var' && !names.includes(l.when.name)) say(l.when.name ? `Die Variable „${l.when.name}“ gibt es nicht.` : 'Einem Übergang fehlt die Variable.'); if (l.when.kind === 'fn') { const f = functionOf(s, data, l.when.fn); if (!f) say('Die Funktion eines Übergangs gibt es nicht.'); else if (!f.pure || !f.out.length) say(`„${f.name}“ muss eine Funktion ohne Ablauf sein, die Ja oder Nein ergibt.`); }
  }
  for (const t of own.trees ?? []) {
    const visit = (n: TreeNode) => {
      const say = (text: string) => push('error', `Baum „${t.name}“: ${text}`, { graph: t.id, node: n.id }), d = n.type ? NODES.get(n.type) : undefined; if (['do', 'cond', 'guard'].includes(n.kind)) { if (!n.type) say('Einem Ast fehlt, was er tun oder prüfen soll.'); else if (!d) say(`Die Bausteinart „${n.type}“ gibt es nicht.`); else if (n.kind === 'do' && !d.run) say(`„${d.title}“ tut nichts, der Ast braucht eine Handlung.`); else if (n.kind !== 'do' && d.run && n.type !== 'call') say(`„${d.title}“ ist keine Bedingung.`); }
      if (['select', 'sequence', 'parallel', 'random', 'repeat', 'not'].includes(n.kind) && !n.kids?.length) push('warn', `Baum „${t.name}“: Ein Ast hat nichts unter sich.`, { graph: t.id, node: n.id }); n.kids?.forEach(visit);
    }; visit(t.root);
  }
  const { error } = planOf(own, data); if (error) push('error', error); return out;
}
/** Prüft die Bausteinsammlung für sich, mit einer leeren Blaupause drumherum */
export function checkLibrary(data: ScriptsData, r: Registry): NodeFinding[] {
  if (!data.library?.length) return []; const shell: Script = { id: 'sammlung', name: 'Bausteinsammlung', on: true, scope: {}, nodes: [], wires: [], frames: [], vars: [], places: [], functions: data.library }; return checkLinks(shell, r, { ...data, scripts: [...data.scripts, shell] });
}
