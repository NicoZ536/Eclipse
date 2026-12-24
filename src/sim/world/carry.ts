/**
 * Was die nachgelieferten Etappen beim Umzug einer Mission mitnehmen (./handover): Jagd, Aufträge, Hitze, Höhe des Aufstiegs, Boot und Signalfeuer.
 * Eine begonnene Jagd geht an denselben Orten weiter, eine beendete bleibt beendet. Hinter einer Tür und auf der Verfolgung zieht niemand um (./quiet).
 */
import type { Actor } from '../../contracts/sim';
import type { World } from '../World';
import { giveHeat, takeHeat } from './beam';
import { giveClimb, takeClimb } from './climb';
import { chosenHunt, giveHunt, takeHunt } from './hunts';
import { giveJobs, takeJobs } from './hunts/jobs';
import { giveSea, takeSea } from './sea';

type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : {}), count = (v: unknown, max: number) => (typeof v === 'number' && Number.isInteger(v) && v > 0 ? Math.min(max, v) : 0);

export function giveStages(w: World, a: Actor): Raw | undefined {
  const r = w.state.run, out: Raw = {
    ...(r.tracks ? { tracks: r.tracks } : null), ...(r.hunted ? { hunted: true } : null), ...(giveHunt(w) ? { hunt: giveHunt(w) } : null),
    ...(r.jobs?.length ? { jobs: giveJobs(w) } : null), ...(r.beam ? { heat: giveHeat(w, a) } : null), ...(r.climb ? { climb: giveClimb(w) } : null), ...(r.sea ? { sea: giveSea(w) } : null),
  };
  return Object.keys(out).length ? out : undefined;
}
/** Der Browser ist nicht vertrauenswürdig: Eine Jagd zählt nur, wenn sie am Brett hing. */
export function takeStages(w: World, a: Actor, raw: Raw, time: number): void {
  const r = w.state.run;
  const id = chosenHunt(w), tracks = id ? count(raw.tracks, 2) : 0; if (tracks) r.tracks = tracks;
  if (id && raw.hunted === true && time > 60) { r.hunted = true; r.tracks ??= 2; r.hunt = { id, step: 'done', read: 2, goal: null }; }
  if (id && !r.hunted) takeHunt(w, raw.hunt);
  takeJobs(w, raw.jobs); if (r.beam) takeHeat(w, a, obj(raw.heat), time); if (r.climb) takeClimb(w, obj(raw.climb), time); if (r.sea) takeSea(w, obj(raw.sea), time);
}
