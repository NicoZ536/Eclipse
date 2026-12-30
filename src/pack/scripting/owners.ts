/**
 * Besitzer und ihre Exemplare. Eine Blaupause für Welt, Gebiet oder Spielregeln läuft einmal; alles andere läuft je Figur, Ding oder Einsatz mit eigenen Variablen.
 *
 * Für andere Pakete:
 *   startOwner(w, { kind: 'ability', id: 'x_feuerball' }, { self: 'a:12', by: 'a:12', data: { stufe: 3 } })   beginnt Exemplare aller Blaupausen dieses Besitzers
 *   signal(w, { self: 'a:12' }, 'getroffen', { by: 'a:3', out: { n: 20 } })                                    stellt einen Ereignisbaustein (`signal: true`) zu
 *   stopOwner(w, { self: 'a:12' })                                                                             beendet sie; vorher läuft noch „Ende“
 *   setOwnerKind({ kind: 'item', find: … })                                                                    Exemplare, die sich von selbst ergeben
 */
import { isKept } from '../shape/things';
import type { SimEvent } from '../../contracts/sim';
import type { World } from '../../sim/World';
import { type Data, type Owner, ownerId, type OwnerKindId, ownerOf, type Script, type ScriptPlace } from '../shape/scripts';
import { appliesHere, mostInstances, placeOf, spotOf } from './realm';
import { isType, lineage, live, type Outs, type Ref, RUN_LIMITS, scriptOf, type ScriptState, type Signal, stateOf } from './state';

/** Gilt die Blaupause in dieser Welt? */
export const applies = (s: Pick<Script, 'on' | 'scope'>, w: World): boolean => appliesHere(s, w);
/** Regel für Eclipse: Gebiet, Auftrag, genau diese Karte */
export function appliesInEclipse(s: Pick<Script, 'on' | 'scope'> & { id?: string }, w: World): boolean {
  /* Karten der Spielregeln gelten auf Reisen, nicht in der Zuflucht */ if (s.id?.startsWith('k-') && w.state.run.phase === 'hub') return false;
  const { region, quest, seed } = s.scope, m = w.state.spec;
  return s.on && (!region || region === m.regionId) && (!quest || quest === m.quest?.id) && (seed === undefined || seed === m.seed) && (!m.scene || region === m.regionId);
}

/** Einsatz, der jetzt beginnt */ export interface Happening { self: Ref; by?: Ref; data?: Outs }
export interface OwnerKind {
  kind: OwnerKindId;
  /** Wer jetzt gerade ein Exemplar haben soll. Wer nicht mehr dabei ist, dessen Exemplar endet. */ find?(w: World, id: string, s: Script): readonly Ref[];
  /** Einsätze, die in diesem Schritt begannen; sie enden von selbst, sobald nichts mehr zu tun ist */ happens?(w: World, id: string, events: readonly SimEvent[], s: Script): readonly Happening[];
}
const kinds = new Map<OwnerKindId, OwnerKind>();
/** Meldet an, wie Exemplare eines Besitzers entstehen; ersetzt eine frühere Anmeldung */ export const setOwnerKind = (k: OwnerKind): void => { kinds.set(k.kind, k); };
/** Besitzer, für die eine Blaupause wirklich beginnt. Andere bietet der Editor erst an, wenn ein Paket sie anmeldet (auch ohne `find` und `happens`, falls es `startOwner` selbst aufruft). */
export const startable = (kind: OwnerKindId): boolean => kind === 'level' || kind === 'game' || kind === 'type' || kinds.has(kind);
setOwnerKind({ kind: 'creature', find: (w, id) => w.state.actors.filter((a) => a.defId === id && !a.dead).map((a) => `a:${a.id}`) });
setOwnerKind({ kind: 'object', find: (w, id) => w.state.interactables.filter((i) => i.kind === id && !isKept(i.kind)).map((i) => `t:${i.id}`) });
setOwnerKind({ kind: 'quest', find: (w, id) => (w.state.spec.quest?.id === id ? [''] : []) });
setOwnerKind({ kind: 'ability', happens: (_w, id, events) => events.flatMap((e) => (e.type === 'cast' && e.phase === 'active' && e.ability === id ? [{ self: `a:${e.actorId}`, by: `a:${e.actorId}` }] : [])) });

const single = (s: Script) => { const k = ownerOf(s).kind; return k === 'level' || k === 'game'; };
const fresh = (s: Script, scripts: readonly Script[]): ScriptState => ({ vars: Object.fromEntries([...lineage(s, scripts)].reverse().flatMap((x) => x.vars.map((v) => [v.name, structuredClone(v.value)]))), mem: {}, out: {}, stack: [], later: [], jobs: [] });

export interface StartOptions { self?: Ref; by?: Ref; data?: Outs; /** abweichende Anfangswerte */ vars?: Record<string, Data>; pos?: { x: number; z: number; rot?: number }; /** endet, sobald nichts mehr zu tun ist */ once?: boolean }
/** Legt ein Exemplar an. Wirft, wenn es zu viele sind. */
export function spawnInstance(w: World, s: Script, o: StartOptions = {}, scripts: readonly Script[] = live.scripts): { ref: Ref; key: string; st: ScriptState } {
  const home = stateOf(w); if (Object.keys(home.state).length >= mostInstances()) throw new Error(`Mehr als ${mostInstances()} Exemplare sind in einer Szene nicht möglich.`);
  const nr = (home.nr = (home.nr ?? 0) + 1), key = `${s.id}#${nr}`, st: ScriptState = { ...fresh(s, scripts), of: s.id, nr }, known = new Set(Object.keys(st.vars));
  if (o.self) st.self = o.self; if (o.data) st.data = structuredClone(o.data); if (o.pos) st.pos = { x: o.pos.x, z: o.pos.z, rot: o.pos.rot ?? 0 }; if (o.once) st.once = true;
  for (const [k, v] of Object.entries(o.vars ?? {})) if (known.has(k)) st.vars[k] = structuredClone(v);
  st.inbox = [{ type: 'begin', by: o.by ?? o.self ?? `x:${nr}`, out: o.data ?? {} }]; home.state[key] = st; return { ref: `x:${nr}`, key, st };
}
/** Blaupausen dieses Besitzers, die hier gelten */
export const scriptsOf = (w: World, owner: Owner, scripts: readonly Script[] = live.scripts): Script[] => scripts.filter((s) => { const o = ownerOf(s); return o.kind === owner.kind && ownerId(o) === ownerId(owner) && applies(s, w) && !(s.id in (stateOf(w).faults ?? {})); });
/** Beginnt je Blaupause dieses Besitzers ein Exemplar und nennt die Verweise. Leer = es gibt keine Blaupause dafür. */
export function startOwner(w: World, owner: Owner, o: StartOptions = {}): Ref[] {
  try { return scriptsOf(w, owner).map((s) => spawnInstance(w, s, { ...o, once: o.once ?? (owner.kind === 'ability' || owner.kind === 'item') }).ref); } catch (e) { console.error(e instanceof Error ? e.message : e); return []; }
}
/** Welche Exemplare gemeint sind: nach Verweis, nach dem, dem sie gehören, oder nach Besitzer */ export interface Target { ref?: Ref; self?: Ref; owner?: Owner }
export function instances(w: World, t: Target = {}): { ref: Ref; key: string; st: ScriptState; script: Script }[] {
  return Object.entries(stateOf(w).state).flatMap(([key, st]) => {
    const script = scriptOf(key, st), ref = st.nr === undefined ? '' : `x:${st.nr}`; if (!script || st.ending || (t.ref !== undefined && t.ref !== ref) || (t.self !== undefined && t.self !== st.self && t.self !== ref)) return [];
    if (t.owner) { const o = ownerOf(script); if (o.kind !== t.owner.kind || (o.kind === 'type' ? !isType(script, ownerId(t.owner)) : ownerId(o) !== ownerId(t.owner))) return []; } return [{ ref, key, st, script }];
  });
}
/** Stellt einen Ereignisbaustein mit `signal: true` zu; er läuft im nächsten Schritt der Blaupausen. Gibt die Zahl der erreichten Exemplare zurück. */
export function signal(w: World, t: Target, type: string, o: { by?: Ref; out?: Outs } = {}): number { const l = instances(w, t), s: Signal = { type, by: o.by ?? '', out: o.out ?? {} }; for (const { st } of l) { const box = (st.inbox ??= []); if (box.length < 200) box.push(structuredClone(s)); } return l.length; }
/** Beendet Exemplare: Ihr Ereignis „Ende“ läuft noch, was danach wartet, entfällt. Blaupausen für Welt und Spielregeln enden nie. */
export function stopOwner(w: World, t: Target): void { for (const { st } of instances(w, t)) if (st.nr !== undefined) finish(st); }
export function finish(st: ScriptState): void { if (st.ending) return; st.ending = true; st.later = []; st.jobs = []; (st.inbox ??= []).push({ type: 'finish', by: st.self ?? '', out: {} }); }
/** Beginnt eine Blaupause von Hand, für die Fehlersuche */
export function begin(w: World, s: Script, key: string): ScriptState | null { if (single(s)) return (stateOf(w).state[key] ??= fresh(s, live.scripts)); return null; }

/** Alle Exemplare, die jetzt laufen, in fester Reihenfolge: Blaupausen wie im Projekt, darin nach Alter. Legt an, was sich von selbst ergibt, und beendet, was seinen Besitzer verlor. */
export function muster(w: World, scripts: readonly Script[], events: readonly SimEvent[]): { script: Script; key: string; st: ScriptState }[] {
  const home = stateOf(w), out: { script: Script; key: string; st: ScriptState }[] = [], byScript = new Map<string, [string, ScriptState][]>(); for (const e of Object.entries(home.state)) if (e[1].of) { const l = byScript.get(e[1].of); if (l) l.push(e); else byScript.set(e[1].of, [e]); }
  for (const script of scripts) {
    if (!applies(script, w)) continue; const { kind } = ownerOf(script), id = ownerId(ownerOf(script)), had = byScript.get(script.id) ?? [], dead = script.id in (home.faults ?? {});
    if (single(script)) { out.push({ script, key: script.id, st: (home.state[script.id] ??= fresh(script, scripts)) }); continue; }
    const auto = (home.auto ??= {}), make = (mark: string | null, o: StartOptions) => { if (dead || (mark !== null && mark in auto)) return; try { const n = spawnInstance(w, script, o, scripts); had.push([n.key, n.st]); if (mark !== null) auto[mark] = n.key; } catch (e) { (home.faults ??= {})[script.id] = e instanceof Error ? e.message : String(e); } };
    if (kind === 'type') for (const p of script.placed ?? []) { const at = applies({ on: true, scope: p.scope }, w) ? spotOf(w.map, { ...p, kind: 'point' } as ScriptPlace) : null; if (at) make(`${script.id}|${p.id}`, { pos: { x: at.x, z: at.z, rot: p.rot ?? 0 }, vars: p.vars }); }
    const k = kinds.get(kind); if (k?.find) {
      const now = k.find(w, id, script), here = new Set(now); for (const self of now) make(`${script.id}|${self}`, { self });
      for (const [key, st] of had) if (st.self !== undefined && auto[`${script.id}|${st.self}`] === key && !here.has(st.self)) { finish(st); delete auto[`${script.id}|${st.self}`]; }
    }
    for (const h of k?.happens?.(w, id, events, script) ?? []) make(null, { ...h, once: true });
    /* Was an etwas hing, das es nicht mehr gibt, endet mit ihm */ for (const [, st] of had) if (st.self && kind === 'type' && !placeOf(w, st.self)) finish(st);
    for (const [key, st] of had) out.push({ script, key, st });
  }
  return out;
}
