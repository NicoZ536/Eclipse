/** Bausteine für Drehbücher. */
import type { Jolt } from './camera';
import type { Cue, Cut, SetId } from './script';

/** Schnittfolge aus Dauern: die Anfänge ergeben sich */
export function cutList(rows: [id: string, shot: number, set: SetId, dur: number, jolts?: Jolt[]][]): Cut[] { let at = 0; return rows.map(([id, shot, set, dur, jolts]) => { const c: Cut = { id, shot, set, at: Math.round(at * 1000) / 1000, dur, ...(jolts ? { jolts } : {}) }; at += dur; return c; }); }

/** Schritte: Zeitpunkte, an denen ein Fuß in der Bewegung aufsetzt; links und rechts klingen verschieden schwer */
export const steps = (snd: string, gain: number, rate: number, at: number[]): Cue[] => at.map((t, i) => ({ at: t, snd, gain: gain * (i % 2 ? 0.85 : 1), rate: rate * (1 + ((i * 7) % 5) * 0.012) }));
