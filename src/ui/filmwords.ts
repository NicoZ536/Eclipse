/** Worte rund um das gemeinsame Ansehen eines Films. */
import type { FilmVotes } from '../app/filmCrew';

const LIST = (l: readonly string[]) => (l.length < 2 ? l[0] ?? '' : `${l.slice(0, -1).join(', ')} und ${l.at(-1)}`);
/** Wartezeichen vor dem ersten Bild */
export const waitFor = (who: readonly string[]) => (who.length ? `Warte auf ${LIST(who)} …` : 'Einen Moment …');
/** Hinweis neben dem Ring, Zusatzzeile und Knopf für Vorleseprogramme. `null`: allein, dann genügt das eigene Halten. */
export function tipFor(v: FilmVotes | null): { tip: string; more: string; button: string } {
  if (!v) return { tip: 'Halten zum Überspringen', more: '', button: 'Film überspringen' };
  if (!v.yes) return { tip: 'Halten zum Überspringen', more: 'Alle müssen zustimmen', button: 'Film überspringen' };
  return { tip: `Überspringen: ${v.yes} von ${v.n}`, more: v.mine ? 'Halten nimmt es zurück' : 'Halten stimmt zu', button: v.mine ? 'Doch nicht überspringen' : 'Film überspringen' };
}
