/**
 * Anmeldung des Kartenbaus. Er wiegt mit allen Gebieten und Aufträgen über 200 kB; im Browser rechnet ihn der Helfer (app/charts.worker), der Titel lädt ihn darum nicht mit.
 * Spielserver und Helfer binden `./generator` ein, beim Entwickeln und in Tests tut es tools/bau.ts (`makerAtHand`); die gebaute Seite holt ihn nur, wenn der Helfer ausfällt (app/charts, `mapMaker`).
 */
import type { LevelMap, MapSpec } from '../../contracts/sim';

let make: ((spec: MapSpec) => LevelMap) | null = null;
export const setMaker = (f: (spec: MapSpec) => LevelMap) => { make = f; };
/** Kann dieser Faden gerade selbst Karten bauen? */
export const canMake = () => !!make;
export function makeLevel(spec: MapSpec): LevelMap { if (!make) throw new Error('Der Kartenbau ist nicht geladen (sim/world/generator).'); return make(spec); }
