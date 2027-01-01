/** Wörter in vielen Textzeilen auf einmal ersetzen: reine Rechnung, das Fenster dazu steht in ./texts */
import { TEXT_LIMITS, holesFault } from '../../../pack/shape/texts';

export interface ReplaceOptions { /** Groß- und Kleinschreibung zählt */ strict: boolean; /** nur ganze Wörter */ whole: boolean }
export interface Swap { /** Original, nach dem die Zeile heißt */ key: string; from: string; to: string; /** Warum diese Zeile nicht geht; '' = alles gut */ fault: string }
const plain = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Alle Zeilen, in denen `find` vorkommt, mit ihrem neuen Wortlaut. `now` ist der Text, der in der gewählten Sprache gilt. */
export function swapsFor(lines: readonly { key: string; now: string }[], find: string, into: string, o: ReplaceOptions): Swap[] {
  if (!find.trim()) return []; const word = '[\\p{L}\\p{N}_]', re = new RegExp(o.whole ? `(?<!${word})${plain(find)}(?!${word})` : plain(find), o.strict ? 'gu' : 'giu');
  return lines.flatMap(({ key, now }): Swap[] => {
    const to = now.replace(re, (hit) => (o.strict ? into : likeCase(hit, into))); if (to === now) return []; const holes = to.trim() ? holesFault(key, to) : null;
    return [{ key, from: now, to, fault: !to.trim() ? 'Die Zeile wäre leer' : to.length > TEXT_LIMITS.text ? 'Die Zeile würde zu lang' : holes ?? '' }];
  });
}
/** Ohne Rücksicht auf die Schreibung gesucht, behält der Anfang seine: „Gold“ und „gold“ werden „Münzen“ und „münzen“ */
function likeCase(hit: string, into: string): string { const a = hit[0]!, b = into[0]; if (!b || hit.toLowerCase() === hit.toUpperCase()) return into; if (hit.length > 1 && hit === hit.toUpperCase()) return into.toUpperCase(); return (a === a.toUpperCase() ? b.toUpperCase() : b.toLowerCase()) + into.slice(1); }
