/** Laufzeit der Heimatbasis: Trainingspuppen und Neuigkeiten der Bewohner. */
import type { World } from '../World';
export function initHub(w: World) { w.state.run.objective = 'Reise durch das Portal'; }
export function updateHub(_w: World, _dt: number) {}
