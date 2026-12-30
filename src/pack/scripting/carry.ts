/**
 * Umzug einer allein begonnenen Mission auf den Spielserver: Die Blaupausen nehmen Variablen, Merker, wartende Abläufe, Zustände und Exemplare mit.
 * Wesen, Dinge und Tore tragen drüben neue Kennungen. Übersetzt wird, was es dort wieder gibt: der Held, Dinge und Tore der Karte und alles, was die Blaupausen selbst aufgestellt haben.
 * Gegner entstehen drüben neu; Verweise auf sie entfallen, und das Exemplar eines Gegners beginnt mit ihm von vorn.
 * Der Stand kommt vom Browser und wird deshalb ganz geprüft: nur bekannte Blaupausen, Bausteine und Variablen, begrenzte Mengen.
 */
import type { World } from '../../sim/World';
import type { Carry, Raw } from '../../sim/world/carry';
import { ownName } from '../../meta/own';
import { checkData, type Data, ownerOf, type ScriptValue } from '../shape/scripts';
import { furnish } from './furnish';
import { applies } from './owners';
import { planOf } from './plan';
import { type Env, type Job, type Later, live, type Outs, RUN_LIMITS, type ScriptState, scriptOf, stateOf } from './state';

const REF = /^[atgx]:\d+$/, FOREIGN = /^(?:me|t|g|x|made):/;
type Turn = (ref: string) => string | null;
/** Übersetzt jeden Verweis in einem Wert; `null` lässt ihn fallen */
function turned(v: Data, turn: Turn, known: RegExp): Data {
  if (typeof v === 'string') return known.test(v) ? turn(v) ?? '' : v; if (Array.isArray(v)) return v.flatMap((x) => (typeof x === 'string' && known.test(x) ? (turn(x) ?? []) : [turned(x, turn, known)]));
  return typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, turned(x, turn, known)])) : v;
}
/** Merker der Bausteine sind Texte wie `a:1,a:2` oder `1|3.5|2;…`: Darin stehen Kennungen, die drüben nicht mehr stimmen. Solche beginnen neu. */
const holdsRefs = (v: unknown) => typeof v === 'string' && /(?:^|[,;"[|])[atgx]:\d/.test(v);

function give(w: World, heroId: number): Raw | null {
  const home = stateOf(w), { state, made, shared, stage } = home; if (!Object.keys(state).length) return null;
  const mapThings = w.map.interactables.length, mapGates = w.map.gates.length, own = new Map(Object.entries(made).map(([k, id]) => [id, k]));
  const out: Turn = (ref) => { const id = Number(ref.slice(2)); if (ref.startsWith('x:')) return ref; if (ref.startsWith('a:')) return id === heroId ? 'me:0' : own.has(id) ? `made:${own.get(id)}` : null; if (own.has(id)) return `made:${own.get(id)}`; const l = ref.startsWith('t:') ? w.state.interactables : w.state.gates, n = l.findIndex((o) => o.id === id); return n >= 0 && n < (ref.startsWith('t:') ? mapThings : mapGates) ? `${ref[0]}:${n}` : null; };
  const pack = (v: unknown) => turned(v as Data, out, REF), states: Record<string, unknown> = {};
  for (const [key, st] of Object.entries(state)) {
    const script = scriptOf(key, st); if (!script || st.dead || st.ending) continue; const self = st.self ? out(st.self) : undefined; if (st.self && !self) continue; /* hing an einem Gegner */
    const mem = Object.fromEntries(Object.entries(st.mem).map(([n, m]) => [n, Object.fromEntries(Object.entries(m).filter(([, v]) => v !== undefined && !holdsRefs(v)))]).filter(([n, m]) => n !== '@parts' && Object.keys(m!).length));
    const task = <T extends { by: string; o?: Env }>(t: T) => ({ ...t, by: t.by ? out(t.by) ?? '' : '', ...(t.o ? { o: pack(t.o) } : {}) });
    states[key] = { ...(st.of ? { of: st.of, nr: st.nr } : {}), ...(self ? { self } : {}), vars: pack(st.vars), mem, later: st.later.map(task), jobs: st.jobs.filter((j) => !Object.values(j.d).some((v) => holdsRefs(v))).map(task), ...(st.data ? { data: pack(st.data) } : {}), ...(st.pos ? { pos: st.pos } : {}), ...(st.once ? { once: true } : {}), ...(st.machines ? { machines: st.machines } : {}), ...(st.begun ? { begun: true } : {}) };
  }
  const auto = Object.fromEntries(Object.entries(home.auto ?? {}).flatMap(([mark, key]) => { const at = mark.indexOf('|'), who = mark.slice(at + 1), to = REF.test(who) ? out(who) : who; return to === null ? [] : [[`${mark.slice(0, at)}|${to}`, key]]; }));
  return { states, auto, nr: home.nr ?? 0, ...(shared ? { shared: pack(shared) } : {}), ...(home.rules ? { rules: { vals: home.rules.vals, clock: home.rules.clock, peace: !!home.rules.peace } } : {}), stage: Object.values(stage ?? {}).filter((s) => !s.data?.follow).slice(0, 200).map((s) => ({ ...s, ...(s.playerId === undefined ? {} : { playerId: 0 }) })), ...(w.mem.skriptZiel ? { goal: w.mem.skriptZiel } : {}) };
}

const obj = (v: unknown): Raw => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : {}), num = (v: unknown, lo: number, hi: number): v is number => typeof v === 'number' && v >= lo && v <= hi;
const list = (v: unknown, max: number): Raw[] => (Array.isArray(v) ? v.slice(0, max).map(obj) : []);
/** Prüft einen Wert; Unbrauchbares fällt weg */ const safe = (v: unknown): Data | undefined => { try { return checkData(v, 'Ein Wert'); } catch { return undefined; } };
const flat = (v: unknown): Record<string, ScriptValue> => Object.fromEntries(Object.entries(obj(v)).slice(0, 40).filter(([k, x]) => /^[\w@/.!~#-]{1,80}$/.test(k) && k !== '__proto__' && (typeof x === 'boolean' || (typeof x === 'number' && Number.isFinite(x)) || (typeof x === 'string' && x.length <= 4000)))) as Record<string, ScriptValue>;

function take(w: World, heroId: number, raw: Raw, time: number): void {
  if (!Object.keys(obj(raw.states)).length) return; const home = stateOf(w), states: [string, ScriptState][] = [], later: (() => void)[] = [];
  const back: Turn = (ref) => { if (ref === 'me:0') return `a:${heroId}`; if (ref.startsWith('made:')) { const id = home.made[ref.slice(5)]; return id === undefined ? null : `${w.actor(id) ? 'a' : w.state.gates.some((g) => g.id === id) ? 'g' : 't'}:${id}`; } if (ref.startsWith('x:')) return ref; const n = Number(ref.slice(2)), o = ref.startsWith('t:') ? (n < w.map.interactables.length ? w.state.interactables[n] : undefined) : n < w.map.gates.length ? w.state.gates[n] : undefined; return o ? `${ref[0]}:${o.id}` : null; };
  const read = (v: unknown): Data => { const x = safe(v); return x === undefined ? '' : turned(x, back, FOREIGN); }, outs = (v: unknown): Outs => { const x = read(obj(v)); return typeof x === 'object' && !Array.isArray(x) ? x : {}; };
  for (const [key, value] of Object.entries(obj(raw.states)).slice(0, RUN_LIMITS.instances)) {
    const r = obj(value), id = typeof r.of === 'string' ? r.of : key, script = live.scripts.find((s) => s.id === id); if (!script || !applies(script, w)) continue; const single = ['level', 'game'].includes(ownerOf(script).kind); if (single !== (key === id) || (!single && (key !== `${id}#${r.nr}` || !num(r.nr, 1, 1e7)))) continue;
    const plan = planOf(script), known = new Map(plan.script.vars.map((v) => [v.name, v])), st: ScriptState = { vars: {}, mem: {}, out: {}, stack: [], later: [], jobs: [], ...(single ? {} : { of: id, nr: r.nr as number }) }; for (const v of known.values()) st.vars[v.name] = structuredClone(v.value);
    if (r.begun === true) st.begun = true; else if (!single) st.inbox = [{ type: 'begin', by: '', out: {} }]; if (r.once === true) st.once = true; const pos = obj(r.pos); if (num(pos.x, -50, w.map.w + 50) && num(pos.z, -50, w.map.h + 50)) st.pos = { x: pos.x, z: pos.z, rot: num(pos.rot, -1e5, 1e5) ? pos.rot : 0 };
    states.push([key, st]);
    /* Erst wenn alle Exemplare stehen und ihre Bestandteile haben, lassen sich Verweise auflösen */
    later.push(() => {
      if (typeof r.self === 'string') { const self = back(r.self); if (self) st.self = self; } if (r.data) st.data = outs(r.data);
      for (const [k, v] of Object.entries(obj(r.vars))) { const own = k.includes(':') ? plan.calls.get(k.slice(0, k.indexOf(':')))?.fn.vars.find((x) => x.name === k.slice(k.indexOf(':') + 1)) : known.get(k), x = own && read(v); if (!own || x === undefined) continue; const good = own.type === 'number' ? typeof x === 'number' : own.type === 'bool' ? typeof x === 'boolean' : own.type === 'object' || own.type === 'list' ? Array.isArray(x) : own.type === 'table' || own.type === 'struct' ? typeof x === 'object' && !Array.isArray(x) : typeof x === 'string'; if (good) st.vars[k] = x; }
      for (const [n, m] of Object.entries(obj(r.mem)).slice(0, RUN_LIMITS.flat)) if (plan.nodes.has(n)) st.mem[n] = flat(m);
      const seen = new Set<string>(), task = (t: Raw) => { const n = plan.nodes.get(String(t.n)); if (!n) return null; const env = Object.fromEntries(Object.entries(obj(t.o)).filter(([k]) => plan.nodes.has(k)).map(([k, v]) => [k, outs(v)])), by = typeof t.by === 'string' && FOREIGN.test(t.by) ? back(t.by) ?? '' : ''; return { n, by, o: env }; };
      for (const t of list(r.later, RUN_LIMITS.later)) { const x = task(t), p = String(t.p); if (!x || !num(t.t, 0, time + 3700) || !x.n.ports.out.some((q) => q.id === p && q.type === 'flow')) continue; const mark = `${x.n.id}.${p}/${x.by}/${t.t}`; if (seen.has(mark)) continue; seen.add(mark); st.later.push({ n: x.n.id, p, by: x.by, t: t.t, o: x.o } satisfies Later); }
      for (const t of list(r.jobs, RUN_LIMITS.jobs)) { const x = task(t); if (x?.n.def.step && !st.jobs.some((j) => j.n === x.n.id && j.by === x.by)) st.jobs.push({ n: x.n.id, by: x.by, d: flat(t.d), o: x.o } satisfies Job); }
      for (const m of plan.script.machines ?? []) { const x = obj(obj(r.machines)[m.id]); if (m.states.some((s) => s.id === x.s)) (st.machines ??= {})[m.id] = { s: String(x.s), t: num(x.t, 0, time) ? x.t : time }; }
    });
  }
  for (const [key, st] of states) home.state[key] = st; home.nr = Math.max(home.nr ?? 0, ...states.map(([, st]) => st.nr ?? 0)); furnish(w, live.scripts); for (const f of later) f(); for (const [, st] of states) if (st.nr !== undefined && st.begun) { /* Bestandteile stehen schon; angehängtes Verhalten reist selbst mit */ (st.mem['@parts'] ??= {}).at = ''; }
  for (const [mark, key] of Object.entries(obj(raw.auto)).slice(0, 2000)) { const at = mark.indexOf('|'), id = mark.slice(0, at), who = mark.slice(at + 1), script = live.scripts.find((s) => s.id === id), to = FOREIGN.test(who) ? back(who) : script?.placed?.some((p) => p.id === who) || who === '' ? who : null; if (script && to !== null && typeof key === 'string' && key.startsWith(`${id}#`)) (home.auto ??= {})[`${id}|${to}`] = key; }
  const shared = read(obj(raw.shared)); if (typeof shared === 'object' && !Array.isArray(shared) && Object.keys(shared).length) home.shared = Object.fromEntries(Object.entries(shared).slice(0, 200));
  if (raw.rules) { const r = obj(raw.rules); home.rules = { vals: Object.fromEntries(Object.entries(obj(r.vals)).slice(0, 80).filter(([k, x]) => ownName(k) && (typeof x === 'boolean' || (typeof x === 'number' && Number.isFinite(x)) || (typeof x === 'string' && x.length <= 200)))) as Record<string, ScriptValue>, clock: r.clock === 1 || r.clock === -1 ? r.clock : 0, ...(r.peace === true ? { peace: true } : {}) }; }
  for (const s of list(raw.stage, 200)) { const { what, name } = s, data = safe(s.data ?? {}); if (typeof what !== 'string' || !['loop', 'light', 'weather', 'hud', 'zoom', 'fade'].includes(what) || typeof name !== 'string' || name.length > 60 || !data || typeof data !== 'object' || Array.isArray(data)) continue; const playerId = s.playerId === undefined ? undefined : heroId; (home.stage ??= {})[`${what}/${playerId ?? ''}/${name}`] = { what, name, data, ...(num(s.x, -100, 1e4) && num(s.z, -100, 1e4) ? { x: s.x, z: s.z } : {}), ...(num(s.v, 0, 60) ? { v: s.v } : {}), ...(playerId === undefined ? {} : { playerId }) }; }
  /* Das Gerät baut die Welt neu auf und hat davon noch nichts */ home.shownTo = [];
  const goal = obj(raw.goal); if (typeof goal.text === 'string' && goal.text.length <= 120) w.mem.skriptZiel = { text: goal.text, ...(num(goal.x, -50, w.map.w + 50) && num(goal.z, -50, w.map.h + 50) ? { x: goal.x, z: goal.z } : {}) };
}
export const scriptCarry: Carry = { id: 'skripte', mem: ['skripte', 'skriptZiel', 'skriptNr', 'own'], give: (w, a) => give(w, a.id), take: (w, a, raw, time) => take(w, a.id, raw, time) };
