/**
 * Patchnotes: jede veröffentlichte Fassung in wenigen kurzen Sätzen, die neueste zuerst.
 * Mit jeder neuen Fassung kommt hier oben ein Eintrag dazu; er erscheint nach dem Update einmal als Fenster und bleibt in den Einstellungen nachlesbar.
 * Hier stehen nur die letzten Fassungen, denn sie laden mit dem Titelbild; alles davor liegt in patchnotesOlder.ts. Wird die Liste länger als acht, wandert das untere Ende dorthin.
 */
import { Late } from '../core/late';

export interface PatchNote { /** fortlaufend, nie neu vergeben: daran erkennt das Spiel, was jemand schon gelesen hat */ nr: number; /** JJJJ-MM-TT */ date: string; lines: string[] }

/** die letzten Fassungen */
export const PATCH_NOTES: readonly PatchNote[] = [
  { nr: 81, date: '2026-12-29', lines: [
    'Geweih und Schädel des Hohlen Hirschs bewegen sich jetzt als ein Stück.',
    'Karhaz hat im Anfangsfilm seinen Hammer zurück und umfasst ihn auch im Kampf richtig.',
    'Corvin wirft seine Münze aus der offenen Hand.',
    'Neunzehn Figuren, die schräg am Helden vorbeisahen, schauen jetzt geradeaus.',
    'Das Dornentier hat kein fünftes Bein mehr.',
  ] },
  { nr: 80, date: '2026-12-29', lines: [
    'Große Fehlersuche: Jede Figur, Karte, Seite und jeder Auftrag wurde einzeln geprüft.',
    'Der Kopf des Hohlen Hirschs ist nicht mehr verzogen, Waffen und Kleidung sitzen überall fester.',
    'Nichts steht mehr ineinander, und Warnflächen zeigen genau, wo es gefährlich wird.',
    'Alle Aufträge sind mit jeder Klasse und zu viert durchgespielt und ausgeglichen.',
    'Klänge und Umgebung sind neu abgemischt, das Spiel braucht weniger Speicher.',
  ] },
  { nr: 79, date: '2026-12-29', lines: [
    'Neun neue Filme erzählen, wie aus Hütern Feinde wurden und was nach den Kapiteln geschieht.',
    'Kuschel und Gizmo haben ihren eigenen kleinen Film in der Zuflucht.',
    'In der Gruppe seht ihr Filme gemeinsam; übersprungen wird erst, wenn alle zustimmen.',
    'Der Gefallene Wächter und Tjark führen ihre Waffen sauberer.',
  ] },
  { nr: 78, date: '2026-12-29', lines: [
    'Alle vier Klassen bewegen sich neu: eigene Schläge, Zauber und Haltungen mit spürbarem Gewicht.',
    'Alle Bosse, Wärter und Hauptleute haben eigene Bewegungen, viele kämpfen später anders weiter.',
    'Neue Wahrzeichen, von der Druckerei bis zur Weinpresse, machen Orte unverwechselbar.',
    'Lange Röcke drehen bei Schlägen richtig mit, und Baldur bleibt hinter seinem Tor.',
  ] },
  { nr: 77, date: '2026-12-29', lines: [
    'Aschelande, Wüste und Land im Morgen: Jeder Raum ist jetzt ein eigener Ort mit Geschichte.',
    'Freie Expeditionen führen in jedem Gebiet durch viele neue, jedes Mal andere Orte.',
    'Begleiter helfen euch auf, ohne dabei selbst im Feuer zu sterben.',
    'Maera, Ragna und sechs Bildnisse in den Häusern sind überarbeitet.',
    'Schwere Schläge kommen bei Helden und Bossen spürbar aus der Hüfte.',
  ] },
  { nr: 76, date: '2026-12-29', lines: [
    'Wer spricht, hat jetzt eigene Augen und einen eigenen Mund, blinzelt und bewegt die Lippen.',
    'Über Reesas Augen schiebt sich kein heller Rand mehr, und Corvin ist überarbeitet.',
    'Viele Karten sind neu gebaut: eigene Orte, Umrisse und Wahrzeichen statt gleicher Räume.',
    'Figuren, Umhänge und Waffen sind von allen Seiten geschlossen, Schultern sitzen fester.',
    'An engen Stellen bleibt niemand mehr hängen, und die Beute eines Diebs ist immer erreichbar.',
  ] },
  { nr: 75, date: '2026-12-28', lines: [
    'Gegner erscheinen nicht mehr in Objekten oder in Lücken, aus denen sie nicht herauskommen.',
    'Eingesteckte Aufzeichnungen verschwinden und liegen nicht mehr weiter da.',
    'Durch Aldrics Schild könnt ihr von hinten nicht mehr hindurchsehen.',
    'Schwere Hämmer schwingen sauber über den Kopf, und Gegner wenden aus dem Lauf ohne Ruck.',
    'Bäume tragen dichteres Laub, und das Lichtpferd setzt im Galopp richtig auf.',
  ] },
  { nr: 74, date: '2026-12-28', lines: [
    'Fast alle Handschuhe, Beinteile und Stiefel sind neu geformt, dazu weitere Umhänge und Ringe.',
    'Viele Objekte sind neu: Statuen, Altäre, Treppen, Tische, Bäume mit vollem Laub.',
    'Umhänge und Köcher liegen frei auf Haar und Mantel und stecken nicht mehr darin.',
    'Gegner halten Schilde und Geräte vor dem Körper und über dem Boden.',
    'Wölfe, Hirsche und andere Vierbeiner wenden aus dem Lauf ohne Ruck.',
  ] },
];
export const olderNotes = new Late('Patchnotes', async () => (await import('./patchnotesOlder')).OLDER_NOTES);
export const LATEST_NOTE = PATCH_NOTES[0]!.nr;
/** Was seit dem letzten Lesen dazukam. Ein Stand von vor den Patchnotes bekommt nur die neueste, nicht die ganze Geschichte. */
export const unreadNotes = (seen: number | undefined, notes: readonly PatchNote[] = PATCH_NOTES): readonly PatchNote[] => (seen === undefined ? notes.filter((n) => n.nr === LATEST_NOTE) : notes.filter((n) => n.nr > seen));
