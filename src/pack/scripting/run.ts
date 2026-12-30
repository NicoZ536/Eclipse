/**
 * Blaupausen in einer Welt von Eclipse: Der Ablauf selbst steht in `./engine`, hier kommen die Bausteine und Verweise dieses Spiels dazu, ebenso Tore und Schalter der Skripte.
 * Es läuft nur dort, wo die Welt wirklich rechnet, also allein im Browser und in der Gruppe auf dem Spielserver. Die Mitspieler bekommen Zustand und Ereignisse wie alles andere.
 */
import { DialogHandlers, InteractableHandlers } from '../../sim/registry';
import { addEvent, eventDef } from '../../sim/world/events/registry';
import type { World } from '../../sim/World';
import type { Script, ScriptPlace } from '../shape/scripts';
import * as engine from './engine';
import { NODES } from './nodes';
import { type Ref, actorOf, resolve, resolveSpot, spotOf } from './refs';
export { BUDGET, debug, forget, stateOf, type Env, type ScriptState, type ScriptWorld, type Task, type Watcher } from './engine';
import { type Env, stateOf } from './engine';

/** Gilt das Skript in dieser Welt? */
export function applies(s: Script, w: World): boolean { const { region, quest, seed } = s.scope, m = w.state.spec; return s.on && (!region || region === m.regionId) && (!quest || quest === m.quest?.id) && (seed === undefined || seed === m.seed) && (!m.scene || region === m.regionId); }

export const HOST: engine.ScriptHost = { node: (type) => NODES.get(type), applies, resolve, resolveSpot, actorOf };
export const runScripts = (w: World, scripts: readonly Script[], dt: number): void => engine.runScripts(HOST, w, scripts, dt);
export const stepScript = (w: World, s: Script) => engine.stepScript(HOST, w, s), resumeScript = (w: World, s: Script): void => engine.resumeScript(HOST, w, s), peek = (w: World, s: Script, id: string) => engine.peek(HOST, w, s, id), fire = (w: World, s: Script, id: string, by: Ref): void => engine.fire(HOST, w, s, id, by);

// ---------------------------------------------------------------- Tore und Schalter der Skripte
const SWITCH = 'skript';
const RAD = Math.PI / 180;
/** Meldet Schalter und Gesprächsantworten an. Der Eintrag steht in keinem Gebiet zur Auswahl und ändert daher keine Karte. */
export function register(scripts: () => readonly Script[]): void {
  if (!eventDef(SWITCH)) addEvent({ id: SWITCH, name: 'Skript', room: 'event', weight: 0, regions: [], place() {}, canUse: (_w, i) => i.state !== 2, use: () => { /* das Ereignis „Objekt benutzt“ hört mit */ } });
  if (!DialogHandlers.find(SWITCH)) DialogHandlers.add(SWITCH, (w, _pid, option, data: { s: string; n: string; by: Ref; o?: Env }) => { const s = scripts().find((x) => x.id === data.s), st = s && stateOf(w).state[s.id]; if (s && st && !st.dead && ['a', 'b', 'c'].includes(option)) st.later.push({ n: data.n, p: option, by: data.by, ...(data.o ? { o: data.o } : {}), t: w.state.time }); });
}
/** Dinge, die ein Schalter darstellen kann: Arten, die an Ereignisse weiterleiten. Keine Truhe: Beim Umzug einer Mission auf den Spielserver zählte sie als echte. */
export const SWITCH_LOOKS: readonly (readonly [string, string])[] = [['shrine', 'Schrein'], ['campfire', 'Feuer'], ['lore', 'Buch'], ['blood_altar', 'Altar'], ['cursed_shrine', 'Dunkler Schrein'], ['event', 'unsichtbar']];
export const GATE_LOOKS: readonly (readonly [string, string])[] = [['portcullis', 'Fallgitter'], ['thorns', 'Dornen'], ['veil', 'Schleier'], ['fire', 'Feuer'], ['wall', 'Mauer'], ['bridge', 'Brücke'], ['trunk', 'Baumstamm']];
/** Bringt die Tore und Schalter der Welt auf den Stand der Skripte: Neues entsteht, Gelöschtes verschwindet, Verschobenes zieht um. */
export function furnish(w: World, scripts: readonly Script[]): void {
  const home = stateOf(w), want = new Map<string, ScriptPlace>(); for (const s of scripts) if (applies(s, w)) for (const p of s.places) if ((p.kind === 'gate' || p.kind === 'switch') && spotOf(w.map, p)) want.set(`${s.id}/${p.id}`, p);
  for (const [key, id] of Object.entries(home.made)) { const p = want.get(key), gate = w.state.gates.find((g) => g.id === id), thing = w.state.interactables.find((i) => i.id === id); if (p && ((p.kind === 'gate' && gate) || (p.kind === 'switch' && thing?.kind === (p.look ?? 'shrine')))) continue; w.state.gates = w.state.gates.filter((g) => g !== gate); w.state.interactables = w.state.interactables.filter((i) => i !== thing); delete home.made[key]; }
  for (const [key, p] of want) {
    const s = spotOf(w.map, p)!, rot = (p.rot ?? 0) * RAD; let id = home.made[key];
    if (p.kind === 'gate') { let g = w.state.gates.find((x) => x.id === id); if (!g) { g = { id: w.id(), x: 0, z: 0, rot: 0, len: 4, closed: !p.open, look: 'portcullis' }; w.state.gates.push(g); id = g.id; } Object.assign(g, { x: s.x, z: s.z, rot, len: p.len ?? 4, look: p.look ?? 'portcullis' }); }
    else { const kind = (InteractableHandlers.find(p.look ?? '') ? p.look : 'shrine') as 'shrine'; let t = w.state.interactables.find((x) => x.id === id); if (!t) { t = { id: w.id(), kind, x: 0, z: 0, rot: 0, radius: 1, state: 0, prompt: '', hold: 0, progress: 0, roomId: w.room(s.x, s.z), data: { event: SWITCH } }; w.state.interactables.push(t); id = t.id; } Object.assign(t, { x: s.x, z: s.z, rot, radius: p.r ?? 1, prompt: p.prompt ?? 'Benutzen' }); }
    home.made[key] = id!;
  }
}
