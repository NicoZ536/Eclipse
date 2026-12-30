/**
 * Anmeldung des Kartenbaus. Er wiegt mit allen Gebieten und Aufträgen über 400 kB; im Browser rechnet ihn der Helfer (app/charts.worker), der Titel lädt ihn darum nicht mit.
 * Spielserver, Entwicklung und Tests binden mit `./generator` alles auf einmal ein (beim Entwickeln tut es tools/bau.ts, `makerAtHand`). Der Helfer und, wenn er ausfällt, die gebaute Seite laden den Kern
 * (`./builder`) und je Karte nur deren Teile (app/maps).
 */
import type { LevelMap, MapSpec } from '../../contracts/sim';

let make: ((spec: MapSpec) => LevelMap) | null = null, whole: (spec: MapSpec) => boolean = () => false;
/** `can`: Sind alle Teile dieser Karte da? */
export const setMaker = (f: (spec: MapSpec) => LevelMap, can: (spec: MapSpec) => boolean) => { make = f; whole = can; };
/** Kann dieser Faden diese Karte gerade selbst bauen? */
export const canMake = (spec: MapSpec) => !!make && whole(spec);
/** Eingespielter Inhalt (src/pack/live) legt an jede fertige Karte letzte Hand an. Ohne Inhalt immer null. */
let touch: ((map: LevelMap, spec: MapSpec) => void) | null = null;
export const setTouch = (f: typeof touch) => { touch = f; };
export const touched = (map: LevelMap, spec: MapSpec): LevelMap => { touch?.(map, spec); return map; };
export function makeLevel(spec: MapSpec): LevelMap { if (!make) throw new Error('Der Kartenbau ist nicht geladen (sim/world/generator).'); return make(spec); }
