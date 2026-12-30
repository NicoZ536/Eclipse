/**
 * Was Etappen und Sonderregeln beim Umzug einer Mission mitnehmen (./handover). Jede Regel meldet sich hier mit einem Eintrag an, der neben ihr steht,
 * und nennt die Merker, für die er geradesteht. Was sich ableitet oder drüben neu beginnen darf, steht mit Grund in tests/carry.tables.ts.
 * tests/stages.carry.test.ts zieht je Gebiet einen halb gespielten Lauf um und scheitert an jedem Merker, der in keiner der beiden Listen steht.
 */
import type { Actor, Interactable, InteractableKind, RunState } from '../../contracts/sim';
import type { World } from '../World';
import { beamCarry } from './beam';
import { climbCarry } from './climb';
import { coldCarry } from './cold';
import { doorCarry } from './doors';
import { earlyCarry } from './early';
import { huntCarry } from './hunts';
import { jobCarry } from './hunts/jobs';
import { lightCarry } from './light';
import { noiseCarry } from './noise';
import { seaCarry } from './sea/handover';

export type Raw = Record<string, unknown>;
export interface Carry {
  /** Name im übertragenen Stand */ id: string;
  /** Felder in `run`, in `w.mem` und im `mem` der Figur, für die dieser Eintrag sorgt */ run?: readonly (keyof RunState)[]; mem?: readonly string[]; hero?: readonly string[];
  /** Dinge mit mehr Zuständen als unbenutzt und verbraucht. Gerufen für jedes abweichende Ding an einem erreichten Ort, `raw` ist ungeprüft. */
  things?: Partial<Record<InteractableKind, (w: World, i: Interactable, raw: Raw, owner: Actor) => void>>;
  /** Weitere Felder solcher Dinge, die über die Leitung müssen (Zustand und Ort gehen immer mit) */ more?: Partial<Record<InteractableKind, (i: Interactable, was: Pick<Interactable, 'rot' | 'data'>) => Raw | null>>;
  /** Browser: liest nur. null = hier gibt es nichts mitzunehmen */ give(w: World, a: Actor): Raw | null;
  /** Server: prüft und trägt ein. Räume, Dinge und Tore stehen schon, Beute und Ort der Figur folgen. Läuft auch ohne Angaben, dann mit `{}`. */ take(w: World, a: Actor, raw: Raw, time: number): void;
}
/** Reihenfolge ist Teil der Regel. Das Inhaltspaket hängt seinen Eintrag hinten an (`addCarry`), ohne Inhalt bleibt es bei diesen. */
export const CARRIES: Carry[] = [coldCarry, doorCarry, huntCarry, jobCarry, beamCarry, climbCarry, seaCarry, noiseCarry, lightCarry, earlyCarry];

export const addCarry = (c: Carry): void => { const i = CARRIES.findIndex((x) => x.id === c.id); if (i < 0) CARRIES.push(c); else CARRIES[i] = c; };

export function giveStages(w: World, a: Actor): Raw { const out: Raw = {}; for (const c of CARRIES) { const v = c.give(w, a); if (v) out[c.id] = v; } return out; }
export function takeStages(w: World, a: Actor, raw: Raw, time: number): void { for (const c of CARRIES) { const v = raw[c.id]; c.take(w, a, v && typeof v === 'object' ? (v as Raw) : {}, time); } }
/** Zusätzliche Felder eines Dings; null, wenn es keine besonderen hat oder nichts abweicht */
export function moreOf(i: Interactable, was: Pick<Interactable, 'rot' | 'data'>): Raw | null { for (const c of CARRIES) { const f = c.more?.[i.kind]; if (f) return f(i, was); } return null; }
/** Richtet ein besonderes Ding ein. false = gewöhnliches Ding, um das sich ./handover selbst kümmert */
export function takeThing(w: World, i: Interactable, raw: Raw, owner: Actor): boolean { for (const c of CARRIES) { const f = c.things?.[i.kind]; if (f) { f(w, i, raw, owner); return true; } } return false; }
