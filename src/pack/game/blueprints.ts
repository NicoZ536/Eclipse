/**
 * Verbindet eine eigene Welt mit den Blaupausen: Aus Karten werden Blaupausen, eigene kommen dazu, und der gemeinsame Ablauf (src/pack/scripting/run) führt alle aus.
 * Dinge sind Besitzer der Art `object`: Jedes Exemplar im Spielfeld hat seine eigene Fassung mit eigenen Variablen und Merkern.
 */
import type { World } from '../../sim/World';
import { type OwnerKind, setOwnerKind } from '../scripting/owners';
import { enterRealm } from '../scripting/realm';
import { runScripts } from '../scripting/run';
import { live } from '../scripting/state';
import type { GameData } from '../shape/game';
import { compileGame } from '../shape/game/cards';
import type { Script, ScriptsData } from '../shape/scripts';
import { OWN_NODES, QUIET } from './nodes';
import { bodyOf, resolveOwn, spotOwn } from './refs';
import type { OwnEvent, OwnWorld } from './world';

const own = (w: World): OwnWorld => w as unknown as OwnWorld;
/** Bausteine, die sich zwischen zwei Abläufen etwas merken */ const REMEMBERS = new Set(['once', 'cooldown', 'toggle', 'count', 'setvar', 'addvar', 'chance', 'tree']);
const light = new WeakMap<Script, boolean>();
/** Hört diese Blaupause nur zu und merkt sich nichts? Dann braucht ein Exemplar nur zu laufen, wenn ihm etwas geschieht: Tausend Münzen kosten so nichts. */
function listens(s: Script): boolean { let v = light.get(s); if (v === undefined) light.set(s, (v = !s.vars.length && !s.machines?.length && !s.extends && s.nodes.every((n) => { const d = OWN_NODES.get(n.type); return !d?.when || QUIET.has(n.type) ? !REMEMBERS.has(n.type) && !d?.step : false; }))); return v; }
const THINGS: OwnerKind = {
  kind: 'object', find: (w, id, s) => (listens(s) ? [] : own(w).state.actors.filter((b) => b.thing === id).map((b) => `a:${b.id}`)),
  happens: (w, id, events, s) => { if (!listens(s) || !events.length) return []; const met = new Set<number>(); for (const e of events as unknown as OwnEvent[]) for (const n of [e.actorId, e.other]) if (n && own(w).body(n)?.thing === id) met.add(n); return [...met].map((n) => ({ self: `a:${n}` })); },
};
/** Ab hier laufen Blaupausen in eigenen Spielen */
export function enterOwnRealm(): void {
  setOwnerKind(THINGS); setOwnerKind({ kind: 'creature' }); setOwnerKind({ kind: 'ability' }); setOwnerKind({ kind: 'quest' });
  enterRealm({
    nodes: OWN_NODES, resolve: (w, _s, _made, by, text, me) => resolveOwn(own(w), by, text, me?.self), resolveSpot: (w, _s, _made, by, text, me) => spotOwn(own(w), by, text, me?.self), actorOf: (w, r) => bodyOf(own(w), r) as never, nameOfRef: (w, r) => own(w).nameOf(r),
    placeOf: (w, r) => { const b = bodyOf(own(w), r); return b ? { x: b.x, z: b.z, rot: b.rot } : null; }, spotOf: () => null, applies: (s) => s.on, furnish() {}, evenOut() {}, clearAway() {}, instances: 1500,
  });
}
/** Welche Dinge hören auf „Benutzt“? Nur sie zeigen der Figur die Taste. */
const usable = (l: readonly Script[]): ReadonlySet<string> => new Set(l.filter((s) => s.on).flatMap((s) => s.nodes.filter((n) => n.type === 'used').flatMap((n) => (n.values?.kind ? [String(n.values.kind)] : s.owner?.kind === 'object' ? [s.owner.id] : []))));
/** Lässt Karten und eigene Blaupausen in dieser Welt laufen. Eine Blaupause mit Fehler hält an und meldet, warum; der Rest läuft weiter. */
export function runGame(w: OwnWorld, game: Readonly<GameData>, more: Readonly<ScriptsData> = { scripts: [] }): void {
  enterOwnRealm(); const scripts = [...compileGame(game), ...more.scripts], data: ScriptsData = { ...more, scripts }; w.usable = usable(scripts); w.scripts = (x, dt) => { live.data = data; live.scripts = scripts; runScripts(x as unknown as World, scripts, dt); };
}
