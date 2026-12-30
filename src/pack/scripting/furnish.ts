/** Was Blaupausen in der Welt stehen haben: Tore und Schalter ihrer Orte, Bestandteile ihrer Exemplare. */
import { isKept } from '../shape/things';
import type { EnemyId } from '../../contracts/ids';
import type { Gate, Interactable } from '../../contracts/sim';
import { InteractableHandlers } from '../../sim/registry';
import type { World } from '../../sim/World';
import type { Part, Script, ScriptPlace } from '../shape/scripts';
import { applies, spawnInstance } from './owners';
import { partSpot, placeOf, spotOf } from './refs';
import { hide, show } from './stage';
import { lineage, scriptOf, type ScriptState, stateOf, typeScript } from './state';

/** Ereignis, an das Schalter der Blaupausen weiterleiten */ export const SWITCH = 'skript';
/** Dinge, die ein Schalter darstellen kann: Arten, die an Ereignisse weiterleiten. Keine Truhe: Beim Umzug einer Mission auf den Spielserver zählte sie als echte. */
export const SWITCH_LOOKS: readonly (readonly [string, string])[] = [['shrine', 'Schrein'], ['campfire', 'Feuer'], ['lore', 'Buch'], ['blood_altar', 'Altar'], ['cursed_shrine', 'Dunkler Schrein'], ['event', 'unsichtbar']];
export const GATE_LOOKS: readonly (readonly [string, string])[] = [['portcullis', 'Fallgitter'], ['thorns', 'Dornen'], ['veil', 'Schleier'], ['fire', 'Feuer'], ['wall', 'Mauer'], ['bridge', 'Brücke'], ['trunk', 'Baumstamm']];
const RAD = Math.PI / 180;

/** Ein Ding, das dort stehen soll */
type Want = { x: number; z: number; rot: number } & ({ kind: 'gate'; len: number; look: string; open: boolean } | { kind: 'switch'; look: string; r: number; prompt: string } | { kind: 'look'; look: string; scale: number; prompt: string; r: number } | { kind: 'creature'; look: string });
const fromPlace = (w: World, p: ScriptPlace): Want | null => {
  const s = spotOf(w.map, p); if (!s) return null; const at = { x: s.x, z: s.z, rot: (p.rot ?? 0) * RAD };
  return p.kind === 'gate' ? { ...at, kind: 'gate', len: p.len ?? 4, look: p.look ?? 'portcullis', open: !!p.open } : p.kind === 'switch' ? { ...at, kind: 'switch', look: p.look ?? 'shrine', r: p.r ?? 1, prompt: p.prompt ?? 'Benutzen' } : null;
};
function fromPart(w: World, key: string, st: ScriptState, p: Part): Want | null {
  const self = `x:${st.nr}`, s = partSpot(w, { self, key }, p), at = placeOf(w, self); if (!s || !at) return null; const base = { x: s.x, z: s.z, rot: (at.rot + (p.rot ?? 0)) * RAD };
  switch (p.kind) {
    case 'gate': return { ...base, kind: 'gate', len: p.len ?? 4, look: p.look ?? 'portcullis', open: !!p.open };
    case 'switch': return { ...base, kind: 'switch', look: p.look ?? 'shrine', r: p.r ?? 1, prompt: p.prompt ?? 'Benutzen' };
    case 'look': return { ...base, kind: 'look', look: p.look ?? 'barrel', scale: p.len ?? 1, prompt: p.prompt ?? '', r: p.r ?? 0.9 };
    case 'creature': return { ...base, kind: 'creature', look: p.look ?? 'lost' };
    default: return null;
  }
}
const fits = (w: World, id: number, p: Want): boolean => (p.kind === 'gate' ? w.state.gates.some((g) => g.id === id) : p.kind === 'creature' ? true : w.state.interactables.some((i) => i.id === id && (p.kind === 'look' ? i.kind === 'beat' && i.data.look === p.look : i.kind === p.look)));

function remove(w: World, id: number): void {
  w.state.gates = w.state.gates.filter((g) => g.id !== id); w.state.interactables = w.state.interactables.filter((i) => i.id !== id); const a = w.actor(id); if (a && a.kind === 'enemy' && !a.dead) w.removeActor(id);
}
function put(w: World, id: number | undefined, p: Want): number {
  const { x, z, rot } = p;
  if (p.kind === 'creature') { if (id !== undefined) return id; return w.spawnEnemy(p.look as EnemyId, x, z, { level: (w.mem.level as number) || 1, look: 'none', roomId: w.room(x, z) }).id; }
  if (p.kind === 'gate') { let g = w.state.gates.find((o) => o.id === id); if (!g) { g = { id: w.id(), x: 0, z: 0, rot: 0, len: 4, closed: !p.open, look: 'portcullis' }; w.state.gates.push(g); } Object.assign(g, { x, z, rot, len: p.len, look: p.look as Gate['look'] }); return g.id; }
  const kind = (p.kind === 'look' ? 'beat' : InteractableHandlers.find(p.look) && !isKept(p.look) ? p.look : 'shrine') as Interactable['kind']; let t = w.state.interactables.find((o) => o.id === id);
  if (!t) { t = { id: w.id(), kind, x: 0, z: 0, rot, radius: 1, state: 0, prompt: p.prompt, hold: 0, progress: 0, roomId: w.room(x, z), data: { event: SWITCH, ...(p.kind === 'look' ? { look: p.look, scale: p.scale, role: 'part' } : {}) } }; w.state.interactables.push(t); }
  Object.assign(t, { x, z, rot, radius: p.r, ...(p.kind === 'switch' ? { prompt: p.prompt } : {}) }); return t.id;
}
const partsOf = (st: ScriptState, key: string): Part[] => { const s = scriptOf(key, st); if (!s) return []; const seen = new Set<string>(); return lineage(s).flatMap((x) => x.parts ?? []).filter((p) => !seen.has(p.id) && !!seen.add(p.id)); };

/** Bringt Tore, Schalter und Bestandteile auf den Stand der Blaupausen: Neues entsteht, Gelöschtes verschwindet, Verschobenes zieht um. */
export function furnish(w: World, scripts: readonly Script[]): void {
  const home = stateOf(w), want = new Map<string, Want>();
  for (const s of scripts) if (applies(s, w) && s.owner?.kind !== 'type') for (const p of s.places) { const o = fromPlace(w, p); if (o) want.set(`${s.id}/${p.id}`, o); }
  for (const [key, st] of Object.entries(home.state)) if (st.nr !== undefined) for (const p of partsOf(st, key)) { const o = fromPart(w, key, st, p); if (o) want.set(`${key}/${p.id}`, o); }
  for (const [key, id] of Object.entries(home.made)) { const p = want.get(key); if (p && fits(w, id, p)) continue; remove(w, id); delete home.made[key]; }
  for (const [key, p] of want) home.made[key] = put(w, home.made[key], p);
}
/** Neue Exemplare bekommen ihre Bestandteile, bewegte nehmen sie mit. Angehängtes Verhalten beginnt als eigenes Exemplar, das dem ganzen gehört. */
export function evenOut(w: World, scripts: readonly Script[]): void {
  const home = stateOf(w);
  for (const [key, st] of Object.entries(home.state)) {
    if (st.nr === undefined || st.ending) continue; const parts = partsOf(st, key); if (!parts.length) continue; const at = placeOf(w, `x:${st.nr}`); if (!at) continue;
    const mark = `${Math.round(at.x * 100)},${Math.round(at.z * 100)},${Math.round(at.rot)}`, mem = (st.mem['@parts'] ??= {}); if (mem.at === mark) continue; const first = mem.at === undefined; mem.at = mark;
    for (const p of parts) {
      if (p.kind === 'behaviour') { const s = first ? typeScript(p.look ?? '', scripts) : undefined; if (s && s.id !== st.of) try { spawnInstance(w, s, { self: `x:${st.nr}` }, scripts); } catch (e) { (home.faults ??= {})[s.id] = e instanceof Error ? e.message : String(e); } continue; }
      if (p.kind === 'light') { const l = partSpot(w, { self: `x:${st.nr}`, key }, p); if (l) show(w, 'light', { name: `${key}/${p.id}`, x: l.x, z: l.z, data: { color: p.color ?? '#ffcf80', power: 12, r: p.r ?? 8, y: 1.8, flicker: false } }); continue; }
      const o = fromPart(w, key, st, p); if (!o) continue; const id = home.made[`${key}/${p.id}`]; if (!first && id !== undefined && !fits(w, id, o)) continue; home.made[`${key}/${p.id}`] = put(w, id, o);
    }
  }
}
/** Räumt weg, was ein beendetes Exemplar hinterlassen hat */
export function clearAway(w: World, key: string): void {
  const home = stateOf(w); for (const [k, id] of Object.entries(home.made)) if (k.startsWith(`${key}/`)) { remove(w, id); delete home.made[k]; }
  for (const s of Object.values(home.stage ?? {})) if (s.what === 'light' && s.name.startsWith(`${key}/`)) hide(w, 'light', s.name);
}
