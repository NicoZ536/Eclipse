/**
 * Umzug einer allein begonnenen Mission auf den Spielserver: Die Blaupausen nehmen Variablen, Merker, wartende Abläufe, Zustände und Exemplare mit.
 * Wesen, Dinge und Tore tragen drüben neue Kennungen. Übersetzt wird der Held, Dinge und Tore der Karte, alles, was die Blaupausen aufgestellt haben, und die Figuren, von denen sie wissen (../sim/scene/folk).
 * Wer schon gefallen oder verschwunden ist, bleibt ein Verweis, hinter dem niemand mehr steht: So behält eine Liste ihre Länge, und „lebt noch?“ sagt weiter nein.
 * Der Stand kommt vom Browser und wird deshalb ganz geprüft: nur bekannte Blaupausen, Bausteine und Variablen, begrenzte Mengen.
 */
import type { Gate, Interactable } from '../../contracts/sim';
import type { World } from '../../sim/World';
import type { Carry, Raw } from '../../sim/world/carry';
import { ownName } from '../../meta/own';
import { isKept } from '../shape/kept';
import { checkData, type Data, ownerOf, type ScriptValue, usedNodes } from '../shape/scripts';
import { addKnower, arrivalOf, rosterOf } from '../sim/scene/folk';
import { furnish, GATE_LOOKS } from './furnish';
import { SWITCH } from './run';
import { applies } from './owners';
import { planOf } from './plan';
import { type Env, type Job, type Later, live, type Outs, RUN_LIMITS, type ScriptState, scriptOf, stateOf } from './state';

/** Verweise in der Welt und auf der Leitung: Held, Ding und Tor der Karte, Exemplar, Aufgestelltes nach Namen, Figur, Hingestelltes, Verschwundenes. Im Gedächtnis der Bausteine stehen sie auch mitten im Text (`a:1,a:2`, `a:1|3.5|2;…`). */
const REF = /^[atgx]:\d+$/, FOREIGN = /^(?:me:0|[tgxfbd]:\d+|made:[\w@/.~#-]+|gone:[atg]:\d+)$/, EDGE = '(?<=^|[,;"[|])', INNER = new RegExp(`${EDGE}[atgx]:\\d+`, 'g'), INNER_FOREIGN = new RegExp(`${EDGE}(?:me:0|[tgxfbd]:\\d+|made:[\\w@/.~#-]+|gone:[atg]:\\d+)`, 'g');
type Turn = (ref: string) => string | null;
/** Übersetzt jeden Verweis in einem Wert; `null` lässt ihn fallen */
function turned(v: Data, turn: Turn, known: RegExp): Data {
  if (typeof v === 'string') return known.test(v) ? turn(v) ?? '' : v; if (Array.isArray(v)) return v.flatMap((x) => (typeof x === 'string' && known.test(x) ? (turn(x) ?? []) : [turned(x, turn, known)]));
  return typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, turned(x, turn, known)])) : v;
}
/** Gedächtnis eines Bausteins oder Auftrags: flache Werte, Verweise auch im Text */
const turnedMem = (m: object, turn: Turn, inner: RegExp): Record<string, ScriptValue> => Object.fromEntries(Object.entries(m).flatMap(([k, v]) => (v === undefined ? [] : [[k, typeof v === 'string' ? v.replace(inner, (x) => turn(x) ?? '') : v]])));
/** Bausteine, die Tore der Karte bewegen können. Ohne einen solchen ändert der Umzug kein Tor der Karte. */ const MOVERS = new Set(['gate', 'room_gates', 'turn', 'move', 'teleport']), HANDLERS = new Set(['thing', 'use_as', 'turn', 'move', 'teleport', 'remove']);
const uses = (w: World, kinds: ReadonlySet<string>) => live.scripts.some((s) => applies(s, w) && usedNodes(s, live.data.library).some((n) => kinds.has(n.type)));

/** Figuren, von denen Blaupausen wissen, und die höchste Stufe, in der sie Gegner rufen */
addKnower('skripte', {
  ids(w) { const { state, made, shared, raised } = stateOf(w), text = JSON.stringify([Object.entries(state).filter(([key, st]) => !st.dead && scriptOf(key, st)), shared, raised]); return [...[...text.matchAll(/\ba:(\d+)/g)].map((m) => Number(m[1])), ...Object.values(made)]; },
  top(w) { const base = (w.mem.level as number) || 1; return Math.max(0, ...live.scripts.filter((s) => applies(s, w)).flatMap((s) => [...((s.parts ?? []).some((p) => p.kind === 'creature') ? [base] : []), ...usedNodes(s, live.data.library).flatMap((n) => (n.type === 'spawn' ? [n.wired.has('level') ? 100 : Math.max(base, Number(n.values?.level ?? 0))] : n.type === 'ally' || n.type === 'summon' ? [100] : []))])); },
});
type Body = Pick<Interactable, 'x' | 'z' | 'rot' | 'state' | 'prompt' | 'hold' | 'radius'>;
const bodyOf = ({ x, z, rot, state, prompt, hold, radius }: Interactable): Body => ({ x, z, rot, state, prompt, hold, radius }), gateOfRaw = ({ x, z, rot, len, look, closed }: Gate) => ({ x, z, rot, len, look, closed });

function give(w: World, heroId: number): Raw | null {
  const home = stateOf(w), { state, made, shared, stage } = home; if (!Object.keys(state).length) return null; const { interactables, gates } = w.state;
  const mapThings = w.map.interactables.length, mapGates = w.map.gates.length, own = new Map(Object.entries(made).map(([k, id]) => [id, k])), folk = new Map(rosterOf(w).map((a, n) => [a.id, n])), built = (home.built ?? []).filter((id) => !own.has(id) && (interactables.some((i) => i.id === id) || gates.some((g) => g.id === id))), spot = new Map(built.map((id, n) => [id, n]));
  const out: Turn = (ref) => {
    const id = Number(ref.slice(2)); if (ref.startsWith('x:')) return ref; if (own.has(id)) return `made:${own.get(id)}`; if (ref.startsWith('a:')) return id === heroId ? 'me:0' : folk.has(id) ? `f:${folk.get(id)}` : `gone:${ref}`;
    if (spot.has(id)) return `b:${spot.get(id)}`; const l = ref.startsWith('t:') ? interactables : gates, k = l.findIndex((o) => o.id === id), n = k < 0 ? -1 : id - 1 - (ref.startsWith('t:') ? 0 : mapThings); return n >= 0 && n < (ref.startsWith('t:') ? mapThings : mapGates) ? `${ref[0]}:${n}` : `gone:${ref}`;
  };
  const pack = (v: unknown) => turned(v as Data, out, REF), states: Record<string, unknown> = {}, packMem = (m: object) => turnedMem(m, out, INNER);
  for (const [key, st] of Object.entries(state)) {
    const script = scriptOf(key, st); if (!script) continue; const head = st.of ? { of: st.of, nr: st.nr } : {}; if (st.dead) { if (!st.of) states[key] = { dead: st.dead.slice(0, 300) }; continue; } const self = st.self ? out(st.self) : undefined;
    const mem = Object.fromEntries(Object.entries(st.mem).map(([n, m]) => [n, packMem(m)]).filter(([n, m]) => n !== '@parts' && Object.keys(m!).length)), task = <T extends { by: string; o?: Env }>({ o, ...t }: T) => ({ ...t, by: t.by ? out(t.by) ?? '' : '', ...(o ? { o: pack(o) } : {}) });
    states[key] = { ...head, ...(self ? { self } : {}), vars: pack(st.vars), mem, out: pack(st.out), stack: st.stack.map(({ via: _, ...t }) => task(t)), later: st.later.map(task), jobs: st.jobs.map((j) => ({ ...task(j), d: packMem(j.d) })), ...(st.inbox?.length ? { inbox: st.inbox.map((s) => ({ type: s.type, by: s.by ? out(s.by) ?? '' : '', out: pack(s.out) })) } : {}), ...(st.data ? { data: pack(st.data) } : {}), ...(st.pos ? { pos: st.pos } : {}), ...(st.once ? { once: true } : {}), ...(st.machines ? { machines: st.machines } : {}), ...(st.begun ? { begun: true } : {}), ...(st.ending ? { ending: true } : {}) };
  }
  const auto = Object.fromEntries(Object.entries(home.auto ?? {}).flatMap(([mark, key]) => { const at = mark.indexOf('|'), who = mark.slice(at + 1), to = REF.test(who) ? out(who) : who; return to === null ? [] : [[`${mark.slice(0, at)}|${to}`, key]]; }));
  const at = (id: number, name: string): Raw[] => { const t = interactables.find((i) => i.id === id), g = gates.find((q) => q.id === id); return t ? [{ at: name, ...bodyOf(t) }] : g ? [{ at: name, ...gateOfRaw(g) }] : []; }, creature = (k: string, id: number) => { const a = w.actor(id); return !interactables.some((i) => i.id === id) && !gates.some((g) => g.id === id) ? [[k, a && folk.has(id) ? folk.get(id)! : -1]] : []; };
  return { states, auto, nr: home.nr ?? 0, ...(shared ? { shared: pack(shared) } : {}), ...(home.raised.length ? { raised: home.raised.map((r) => ({ name: r.name, by: r.by ? out(r.by) ?? '' : '', ...(r.to ? { to: r.to.flatMap((x) => out(x) ?? []) } : {}), ...(r.out ? { out: pack(r.out) } : {}) })) } : {}), ...(home.rules ? { rules: { vals: home.rules.vals, clock: home.rules.clock, peace: !!home.rules.peace } } : {}), stage: Object.values(stage ?? {}).slice(0, 200).map((s) => ({ ...s, ...(s.data ? { data: pack(s.data) } : {}), ...(s.playerId === undefined ? {} : { playerId: 0 }) })), ...(w.mem.skriptZiel ? { goal: w.mem.skriptZiel } : {}),
    /* Hingestelltes: ganz; Tore, Dinge und Bestandteile, die es drüben schon gibt: ihre Lage und ihr Zustand */ built: built.flatMap((id): Raw[] => { const t = interactables.find((i) => i.id === id), g = gates.find((q) => q.id === id); return t ? [{ look: t.data.look, scale: t.data.scale, ...bodyOf(t) }] : g ? [{ gate: true, ...gateOfRaw(g) }] : []; }),
    set: [...Object.entries(made).flatMap(([k, id]) => at(id, `made:${k}`)), ...(home.touched ?? []).flatMap((id) => { const thing = id <= mapThings, n = id - 1 - (thing ? 0 : mapThings), name = `${thing ? 't' : 'g'}:${n}`; if (n < 0 || (!thing && n >= mapGates)) return []; const l = at(id, name); return l.length ? l : thing ? [{ at: name, off: true }] : []; })], creatures: Object.fromEntries(Object.entries(made).flatMap(([k, id]) => creature(k, id))) };
}

const obj = (v: unknown): Raw => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : {}), num = (v: unknown, lo: number, hi: number): v is number => typeof v === 'number' && v >= lo && v <= hi;
const list = (v: unknown, max: number): Raw[] => (Array.isArray(v) ? v.slice(0, max).map(obj) : []);
/** Prüft einen Wert; Unbrauchbares fällt weg */ const safe = (v: unknown): Data | undefined => { try { return checkData(v, 'Ein Wert'); } catch { return undefined; } };
const flat = (v: unknown): Record<string, ScriptValue> => Object.fromEntries(Object.entries(obj(v)).slice(0, 40).filter(([k, x]) => /^[\w@/.!~#-]{1,80}$/.test(k) && k !== '__proto__' && (typeof x === 'boolean' || (typeof x === 'number' && Number.isFinite(x)) || (typeof x === 'string' && x.length <= 4000)))) as Record<string, ScriptValue>;

const inMap = (w: World, r: Raw) => num(r.x, -50, w.map.w + 50) && num(r.z, -50, w.map.h + 50) && num(r.rot, -1e5, 1e5), words = (v: unknown, max: number): v is string => typeof v === 'string' && v.length <= max;
/** Trägt Lage und Zustand eines Dings ein; was nicht stimmt, bleibt, wie es ist */
function dressThing(w: World, t: Interactable, r: Raw): void { if (inMap(w, r)) { t.x = r.x as number; t.z = r.z as number; t.rot = r.rot as number; } if (words(r.prompt, 200)) t.prompt = r.prompt; if (num(r.hold, 0, 20)) t.hold = r.hold; if (num(r.radius, 0.1, 30)) t.radius = r.radius; if (r.state === 1 || r.state === 2 || (r.state === 0 && t.state !== 2)) t.state = r.state; }
function dressGate(w: World, g: Gate, r: Raw): void { if (inMap(w, r)) { g.x = r.x as number; g.z = r.z as number; g.rot = r.rot as number; } if (typeof r.closed === 'boolean') g.closed = r.closed; }

function take(w: World, heroId: number, raw: Raw, time: number): void {
  if (!Object.keys(obj(raw.states)).length) return; const home = stateOf(w), states: [string, ScriptState][] = [], later: (() => void)[] = [], gone = new Map<string, number>(), built: (Interactable | Gate)[] = [];
  /* Hingestelltes zuerst: Darauf zeigen Variablen */ if (uses(w, new Set(['put_thing', 'put_gate']))) for (const r of list(raw.built, 400)) { if (!inMap(w, r)) { built.push({ id: w.id() } as Gate); continue; } const x = r.x as number, z = r.z as number, rot = r.rot as number; if (r.gate === true) { const look = GATE_LOOKS.find(([id]) => id === r.look)?.[0] ?? 'portcullis', g: Gate = { id: w.id(), x, z, rot, len: num(r.len, 0.5, 30) ? r.len : 4, closed: r.closed === true, look: look as Gate['look'] }; w.state.gates.push(g); built.push(g); } else { const t = w.addInteractable({ kind: 'beat', x, z, rot, radius: 0.9, state: 0, prompt: '', hold: 0, roomId: w.room(x, z), data: { event: SWITCH, look: words(r.look, 60) ? r.look : 'barrel', scale: num(r.scale, 0.1, 5) ? r.scale : 1, role: 'part' } }); dressThing(w, t, r); built.push(t); } } if (built.length) home.built = built.map((o) => o.id);
  const nobody = (ref: string) => { let id = gone.get(ref); if (id === undefined) { if (gone.size >= 2000) return null; gone.set(ref, (id = w.id())); } return `${ref[5]}:${id}`; };
  const back: Turn = (ref) => {
    if (ref === 'me:0') return `a:${heroId}`; if (ref.startsWith('x:')) return ref; if (ref.startsWith('gone:')) return nobody(ref); const n = Number(ref.slice(2));
    if (ref.startsWith('made:')) { const id = home.made[ref.slice(5)]; return id === undefined ? null : `${w.state.gates.some((g) => g.id === id) ? 'g' : w.state.interactables.some((i) => i.id === id) ? 't' : 'a'}:${id}`; }
    if (ref.startsWith('f:')) { const id = arrivalOf(w, n); return id === undefined ? nobody(`gone:a:${n}`) : `a:${id}`; } if (ref.startsWith('b:')) { const o = built[n]; return o ? `${w.state.gates.includes(o as Gate) ? 'g' : 't'}:${o.id}` : null; }
    const o = ref.startsWith('t:') ? (n < w.map.interactables.length ? w.state.interactables[n] : undefined) : n < w.map.gates.length ? w.state.gates[n] : undefined; return o ? `${ref[0]}:${o.id}` : null;
  }, memory = (v: unknown) => turnedMem(flat(v), back, INNER_FOREIGN);
  const read = (v: unknown): Data => { const x = safe(v); return x === undefined ? '' : turned(x, back, FOREIGN); }, outs = (v: unknown): Outs => { const x = read(obj(v)); return typeof x === 'object' && !Array.isArray(x) ? x : {}; };
  for (const [key, value] of Object.entries(obj(raw.states)).slice(0, RUN_LIMITS.instances)) {
    const r = obj(value); if (words(r.dead, 300) && live.scripts.some((s) => s.id === key)) { home.state[key] = { vars: {}, mem: {}, out: {}, stack: [], later: [], jobs: [], dead: r.dead }; (home.faults ??= {})[key] = r.dead; continue; } const id = typeof r.of === 'string' ? r.of : key, script = live.scripts.find((s) => s.id === id); if (!script || !applies(script, w)) continue; const single = ['level', 'game'].includes(ownerOf(script).kind); if (single !== (key === id) || (!single && (key !== `${id}#${r.nr}` || !num(r.nr, 1, 1e7)))) continue;
    const plan = planOf(script), known = new Map(plan.script.vars.map((v) => [v.name, v])), st: ScriptState = { vars: {}, mem: {}, out: {}, stack: [], later: [], jobs: [], ...(single ? {} : { of: id, nr: r.nr as number }) }; for (const v of known.values()) st.vars[v.name] = structuredClone(v.value);
    if (r.begun === true) st.begun = true; else if (!single) st.inbox = [{ type: 'begin', by: '', out: {} }]; if (r.once === true) st.once = true; if (r.ending === true && !single) st.ending = true; const pos = obj(r.pos); if (num(pos.x, -50, w.map.w + 50) && num(pos.z, -50, w.map.h + 50)) st.pos = { x: pos.x, z: pos.z, rot: num(pos.rot, -1e5, 1e5) ? pos.rot : 0 };
    states.push([key, st]);
    /* Erst wenn alle Exemplare stehen und ihre Bestandteile haben, lassen sich Verweise auflösen */
    later.push(() => {
      if (typeof r.self === 'string') { const self = back(r.self); if (self) st.self = self; } if (r.data) st.data = outs(r.data);
      for (const [k, v] of Object.entries(obj(r.vars))) { const own = k.includes(':') ? plan.calls.get(k.slice(0, k.indexOf(':')))?.fn.vars.find((x) => x.name === k.slice(k.indexOf(':') + 1)) : known.get(k), x = own && read(v); if (!own || x === undefined) continue; const good = own.type === 'number' ? typeof x === 'number' : own.type === 'bool' ? typeof x === 'boolean' : own.type === 'object' || own.type === 'list' ? Array.isArray(x) : own.type === 'table' || own.type === 'struct' ? typeof x === 'object' && !Array.isArray(x) : typeof x === 'string'; if (good) st.vars[k] = x; }
      for (const [n, m] of Object.entries(obj(r.mem)).slice(0, RUN_LIMITS.flat)) if (plan.nodes.has(n)) st.mem[n] = memory(m);
      for (const [n, o] of Object.entries(obj(r.out)).slice(0, RUN_LIMITS.flat)) if (plan.nodes.has(n)) st.out[n] = outs(o);
      const seen = new Set<string>(), task = (t: Raw) => { const n = plan.nodes.get(String(t.n)); if (!n) return null; const env = Object.fromEntries(Object.entries(obj(t.o)).filter(([k]) => plan.nodes.has(k)).map(([k, v]) => [k, outs(v)])), by = typeof t.by === 'string' && FOREIGN.test(t.by) ? back(t.by) ?? '' : ''; return { n, by, o: env }; };
      for (const t of list(r.later, RUN_LIMITS.later)) { const x = task(t), p = String(t.p); if (!x || !num(t.t, 0, time + 3700) || !x.n.ports.out.some((q) => q.id === p && q.type === 'flow')) continue; const mark = `${x.n.id}.${p}/${x.by}/${t.t}`; if (seen.has(mark)) continue; seen.add(mark); st.later.push({ n: x.n.id, p, by: x.by, t: t.t, o: x.o } satisfies Later); }
      for (const t of list(r.jobs, RUN_LIMITS.jobs)) { const x = task(t); if (x?.n.def.step && !st.jobs.some((j) => j.n === x.n.id && j.by === x.by)) st.jobs.push({ n: x.n.id, by: x.by, d: memory(t.d), o: x.o } satisfies Job); }
      for (const t of list(r.stack, 500)) { const x = task(t), p = String(t.p); if (x && (p === '$again' || x.n.ports.in.some((q) => q.id === p && q.type === 'flow'))) st.stack.push({ n: x.n.id, p, by: x.by, o: x.o }); }
      for (const t of list(r.inbox, 200)) if (plan.events.some((n) => n.type === t.type)) (st.inbox ??= []).push({ type: String(t.type), by: typeof t.by === 'string' && FOREIGN.test(t.by) ? back(t.by) ?? '' : '', out: outs(t.out) });
      for (const m of plan.script.machines ?? []) { const x = obj(obj(r.machines)[m.id]); if (m.states.some((s) => s.id === x.s)) (st.machines ??= {})[m.id] = { s: String(x.s), t: num(x.t, 0, time) ? x.t : time }; }
    });
  }
  for (const [key, st] of states) home.state[key] = st; home.nr = Math.max(home.nr ?? 0, ...states.map(([, st]) => st.nr ?? 0));
  /* Wesen unter den Bestandteilen stehen schon; gefallene kommen nicht zurück */ const parts = new Set(states.map(([key]) => key)); for (const [k, n] of Object.entries(obj(raw.creatures)).slice(0, 400)) if (parts.has(k.slice(0, k.indexOf('/'))) && Number.isInteger(n)) home.made[k] = arrivalOf(w, n as number) ?? w.id();
  furnish(w, live.scripts); const gates = uses(w, MOVERS), things = uses(w, HANDLERS); for (const r of list(raw.set, 800)) { const ref = typeof r.at === 'string' && /^(?:made:|[tg]:)/.test(r.at) && FOREIGN.test(r.at) ? back(r.at) : null; if (!ref) continue; const id = Number(ref.slice(2)), mine = String(r.at).startsWith('made:'), g = mine || gates ? w.state.gates.find((q) => q.id === id) : undefined, t = mine || things ? w.state.interactables.find((i) => i.id === id && !isKept(i.kind)) : undefined; if (ref.startsWith('g:') && g) dressGate(w, g, r); else if (ref.startsWith('t:') && t) { if (r.off === true) w.state.interactables = w.state.interactables.filter((i) => i !== t); else dressThing(w, t, r); } else continue; if (!mine) (home.touched ??= []).push(id); }
  for (const f of later) f(); for (const [, st] of states) if (st.nr !== undefined && st.begun) { /* Bestandteile stehen schon; angehängtes Verhalten reist selbst mit */ (st.mem['@parts'] ??= {}).at = ''; }
  for (const [mark, key] of Object.entries(obj(raw.auto)).slice(0, 2000)) { const at = mark.indexOf('|'), id = mark.slice(0, at), who = mark.slice(at + 1), script = live.scripts.find((s) => s.id === id), to = FOREIGN.test(who) ? back(who) : script?.placed?.some((p) => p.id === who) || who === '' ? who : null; if (script && to !== null && typeof key === 'string' && key.startsWith(`${id}#`)) (home.auto ??= {})[`${id}|${to}`] = key; }
  const shared = read(obj(raw.shared)); if (typeof shared === 'object' && !Array.isArray(shared) && Object.keys(shared).length) home.shared = Object.fromEntries(Object.entries(shared).slice(0, 200));
  for (const r of list(raw.raised, 1000)) if (words(r.name, 60)) home.raised.push({ name: r.name, by: typeof r.by === 'string' && FOREIGN.test(r.by) ? back(r.by) ?? '' : '', ...(Array.isArray(r.to) ? { to: r.to.slice(0, 400).flatMap((x) => (typeof x === 'string' && FOREIGN.test(x) ? back(x) ?? [] : [])) } : {}), ...(r.out ? { out: outs(r.out) } : {}) });
  if (raw.rules) { const r = obj(raw.rules); home.rules = { vals: Object.fromEntries(Object.entries(obj(r.vals)).slice(0, 80).filter(([k, x]) => ownName(k) && (typeof x === 'boolean' || (typeof x === 'number' && Number.isFinite(x)) || (typeof x === 'string' && x.length <= 200)))) as Record<string, ScriptValue>, clock: r.clock === 1 || r.clock === -1 ? r.clock : 0, ...(r.peace === true ? { peace: true } : {}) }; }
  for (const s of list(raw.stage, 200)) { const { what, name } = s, data = read(s.data ?? {}); if (typeof what !== 'string' || !['loop', 'light', 'weather', 'hud', 'zoom', 'fade'].includes(what) || typeof name !== 'string' || name.length > 60 || !data || typeof data !== 'object' || Array.isArray(data)) continue; const playerId = s.playerId === undefined ? undefined : heroId; (home.stage ??= {})[`${what}/${playerId ?? ''}/${name}`] = { what, name, data, ...(num(s.x, -100, 1e4) && num(s.z, -100, 1e4) ? { x: s.x, z: s.z } : {}), ...(num(s.v, 0, 60) ? { v: s.v } : {}), ...(playerId === undefined ? {} : { playerId }) }; }
  /* Das Gerät baut die Welt neu auf und hat davon noch nichts */ home.shownTo = [];
  const goal = obj(raw.goal); if (typeof goal.text === 'string' && goal.text.length <= 120) w.mem.skriptZiel = { text: goal.text, ...(num(goal.x, -50, w.map.w + 50) && num(goal.z, -50, w.map.h + 50) ? { x: goal.x, z: goal.z } : {}) };
}
export const scriptCarry: Carry = { id: 'skripte', mem: ['skripte', 'skriptZiel', 'skriptNr', 'own'], give: (w, a) => give(w, a.id), take: (w, a, raw, time) => take(w, a.id, raw, time) };
