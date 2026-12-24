/** Bausteine für Drehbücher. */
import type { Jolt } from './camera';
import type { Caption, Cue, Cut, SetId, Spoken } from './script';

/** Schnittfolge aus Dauern: die Anfänge ergeben sich */
export function cutList(rows: [id: string, shot: number, set: SetId, dur: number, jolts?: Jolt[]][]): Cut[] { let at = 0; return rows.map(([id, shot, set, dur, jolts]) => { const c: Cut = { id, shot, set, at: Math.round(at * 1000) / 1000, dur, ...(jolts ? { jolts } : {}) }; at += dur; return c; }); }

/** Schritte: Zeitpunkte, an denen ein Fuß in der Bewegung aufsetzt; links und rechts klingen verschieden schwer */
export const steps = (snd: string, gain: number, rate: number, at: number[]): Cue[] => at.map((t, i) => ({ at: t, snd, gain: gain * (i % 2 ? 0.85 : 1), rate: rate * (1 + ((i * 7) % 5) * 0.012) }));

/** Gesprochenes mit Untertiteln: Datei, Einsatz und Länge (s), dann je Satz sein Beginn in der Aufnahme und der Wortlaut. Ein Satz bleibt stehen, bis der nächste kommt, am Ende noch `LINGER` s. */
export type Line = [name: string, at: number, dur: number, ...said: [from: number, text: string][]];
const LINGER = 0.6, cs = (t: number) => Math.round(t * 100) / 100;
export function speak(lines: Line[]): { voice: Spoken[]; captions: Caption[] } {
  const all = lines.flatMap(([, at, dur, ...said]) => said.map(([from, text]) => ({ from: cs(at + from - 0.08), end: at + dur + LINGER, text })));
  return { voice: lines.map(([name, at, dur]) => ({ name, at, dur })), captions: all.map(({ from, end, text }, i) => ({ from, to: cs(Math.min(end, (all[i + 1]?.from ?? Infinity) - 0.05)), text })) };
}
