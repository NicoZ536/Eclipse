/** Verbindet eine eigene Welt mit den Blaupausen: Aus Karten werden Blaupausen, eigene kommen dazu, und der gemeinsame Ablauf (src/pack/scripting/engine) führt alle aus. */
import type { World } from '../../sim/World';
import * as engine from '../scripting/engine';
import type { Made, Ref } from '../scripting/refs';
import { compileGame } from '../shape/game/cards';
import type { GameData } from '../shape/game';
import type { Script } from '../shape/scripts';
import { OWN_NODES } from './nodes';
import { bodyOf, linkedOf, resolveOwn, spotOwn } from './refs';
import type { OwnWorld } from './world';

const own = (w: World): OwnWorld => w as unknown as OwnWorld;
export const OWN_HOST: engine.ScriptHost = {
  node: (type) => OWN_NODES.get(type), applies: (s) => s.on, actorOf: (w, r) => bodyOf(own(w), r) as never,
  resolve: (w, _s, _made: Made, by: Ref, text) => resolveOwn(own(w), by, text), resolveSpot: (w, _s, _made: Made, by: Ref, text) => spotOwn(own(w), by, text),
  linked: (w, self) => linkedOf(own(w), self),
  owners: (w, s) => (s.owner?.kind === 'type' ? own(w).state.actors.filter((b) => b.thing === (s.owner as { id: string }).id).map((b) => `a:${b.id}`) : null),
};
/** Welche Dinge hören auf „Benutzt“? Nur sie zeigen der Figur die Taste. */
const usable = (l: readonly Script[]): ReadonlySet<string> => new Set(l.filter((s) => s.on).flatMap((s) => s.nodes.filter((n) => n.type === 'used').flatMap((n) => (n.values?.kind ? [String(n.values.kind)] : s.owner?.kind === 'type' ? [s.owner.id] : []))));
/** Lässt Karten und eigene Blaupausen in dieser Welt laufen. Eine Blaupause mit Fehler hält an und meldet, warum; der Rest läuft weiter. */
export function runGame(w: OwnWorld, game: Readonly<GameData>, more: readonly Script[] = []): void {
  const all = [...compileGame(game), ...more]; w.usable = usable(all); w.scripts = (x, dt) => engine.runScripts(OWN_HOST, x as unknown as World, all, dt);
}
