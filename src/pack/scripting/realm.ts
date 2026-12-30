/**
 * Die Naht zwischen Blaupausen und dem Spiel, in dem sie laufen. Ablauf (./run), Vorbereitung (./plan), Bäume (./trees), Besitzer (./owners) und Werkzeug (./kit) fragen nur hier nach
 * Bausteinen und Verweisen. Eclipse trägt seine in `./nodes` ein, ein eigenes Spiel die seinen in `src/pack/game/blueprints.ts`. So zieht ein eigenes Spiel nichts von Eclipse nach sich.
 * Auf einer Seite läuft immer nur ein Spiel; darum genügt eine einzige Eintragung.
 */
import type { Actor, LevelMap } from '../../contracts/sim';
import type { World } from '../../sim/World';
import type { Script, ScriptPlace } from '../shape/scripts';
import type { NodeDef } from './kit';
import type { Asker, Spot } from './refs';
import type { Made, Ref } from './state';

export type { Asker, Spot };
export interface Realm {
  nodes: { get(type: string): NodeDef | undefined };
  resolve(w: World, s: Script, made: Made, by: Ref, text: string, me?: Asker): Ref[]; resolveSpot(w: World, s: Script, made: Made, by: Ref, text: string, me?: Asker): Spot | null;
  actorOf(w: World, r: Ref): Actor | undefined; nameOfRef(w: World, r: Ref): string; placeOf(w: World, r: Ref): { x: number; z: number; rot: number } | null; spotOf(map: LevelMap, p: ScriptPlace): Spot | null;
  /** Gilt die Blaupause hier? */ applies(s: Pick<Script, 'on' | 'scope'>, w: World): boolean;
  /** Stellt auf, was Blaupausen in der Welt stehen haben, und hält es auf dem Stand */ furnish(w: World, scripts: readonly Script[]): void; evenOut(w: World, scripts: readonly Script[]): void; /** Räumt weg, was zu einem beendeten Exemplar gehört */ clearAway(w: World, key: string): void;
  /** Exemplare, die gleichzeitig laufen dürfen */ instances: number;
}
let now: Realm | null = null;
const realm = (): Realm => { if (!now) throw new Error('Für diese Blaupausen ist kein Spiel angemeldet.'); return now; };
export const enterRealm = (r: Realm): void => { now = r; };

export const NODES: Realm['nodes'] = { get: (type) => realm().nodes.get(type) };
export const resolve: Realm['resolve'] = (...a) => realm().resolve(...a), resolveSpot: Realm['resolveSpot'] = (...a) => realm().resolveSpot(...a), actorOf: Realm['actorOf'] = (w, r) => realm().actorOf(w, r), nameOfRef: Realm['nameOfRef'] = (w, r) => realm().nameOfRef(w, r);
export const placeOf: Realm['placeOf'] = (w, r) => realm().placeOf(w, r), spotOf: Realm['spotOf'] = (m, p) => realm().spotOf(m, p), furnish: Realm['furnish'] = (w, s) => realm().furnish(w, s), evenOut: Realm['evenOut'] = (w, s) => realm().evenOut(w, s), clearAway: Realm['clearAway'] = (w, k) => realm().clearAway(w, k), appliesHere: Realm['applies'] = (s, w) => realm().applies(s, w);
export const mostInstances = (): number => realm().instances;
