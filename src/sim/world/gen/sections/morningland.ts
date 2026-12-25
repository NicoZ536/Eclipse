/**
 * Abschnitte des Kapitels im Land im Morgen, je Auftrag einer (docs/MISSIONEN.md): Ort und Räume der Ziele. Mehr braucht das Portal nicht.
 * Die Grundrisse stehen in `morninglandPlans.ts` und kommen erst mit dem Kartenbau dazu: So bleibt der Titel klein. Räume: gen/regions/morningland_{story,free}.ts.
 */
import type { Site } from '../sites';

const at = (id: string, place: string, marks: string, end: string, region: Site['region'] = 'morningland'): Site => ({ id: `q_${id}`, region, map: `q_${id}`, place, marks: marks.split(' ').filter(Boolean), end });

export const MORNINGLAND: Site[] = [
  at('morning_trail', 'Auf den Feldern am Talrand', 'A C E', 'E'),
  at('morning_looms', 'Bei den Webstuben im Dorf', 'A C E', 'X'),
  at('morning_witness', 'Im Gesindehof des Sommerhauses', 'A C E', 'X'),
  at('morning_bell', 'An der Kapelle am Mühlbach', 'A C E', 'E'),
  at('morning_lantern', 'Auf dem Weg der Laternen', 'A C E', 'X'),
  at('morning_albrecht', 'Vor dem Wintergarten', '', 'X'),
  at('morning_scarecrow', 'Im hohen Korn', 'A C E', 'E'),
  at('morning_apples', 'In den alten Obstwiesen', 'A C E', 'X'),
  at('morning_dark', 'In der Senke ohne Morgen', 'A C E', 'E'),
  at('morning_sleepless', 'Auf dem Weg zur Schlafwiese', 'A C E', 'X'),
  at('morning_beacon', 'Am Aufstieg zu Reesas Hügel', 'A C E', 'E'),
  at('morning_bells', 'In den Sälen der Diener', 'A C E', 'X'),
  at('morning_names', 'Auf der Wiese der neuen Namen', 'A C E', 'E'),
  at('morning_nap', 'An den Schlafplätzen im Park', 'A C E', 'X'),
  at('morning_glass', 'Bei den vergessenen Glaswagen', 'A C E', 'X', 'ashlands'),
  at('morning_roses', 'Bei den wilden Rosen', 'A C E', 'E', 'woods'),
];
