/**
 * Patchnotes: jede veröffentlichte Fassung in wenigen kurzen Sätzen, die neueste zuerst.
 * Mit jeder neuen Fassung kommt hier oben ein Eintrag dazu; er erscheint nach dem Update einmal als Fenster und bleibt in den Einstellungen nachlesbar.
 * Hier stehen nur die letzten Fassungen, denn sie laden mit dem Titelbild; alles davor liegt in patchnotesOlder.ts. Wird die Liste länger als acht, wandert das untere Ende dorthin.
 */
import { Late } from '../core/late';

export interface PatchNote { /** fortlaufend, nie neu vergeben: daran erkennt das Spiel, was jemand schon gelesen hat */ nr: number; /** JJJJ-MM-TT */ date: string; lines: string[] }

/** die letzten Fassungen */
export const PATCH_NOTES: readonly PatchNote[] = [
  { nr: 83, date: '2026-12-30', lines: [
    'Beim Laden steht das Spiel nicht mehr still, und die Zuflucht ist beim ersten Start früher da.',
    'Der Pferdeschwanz der Magierin schwingt frei und steckt nicht mehr im Umhang.',
    'Viele Bewohner haben sauberere Gesichter: keine Flecken, keine Splitter, ruhigere Augenlider.',
    'Hände liegen fester an Stäben und Geräten, Röcke stoßen seltener durch die Beine.',
    'Schaut ein Kater weg, wendet er sich beim Streicheln zu euch um.',
  ] },
  { nr: 82, date: '2026-12-30', lines: [
    'Das Spiel zeichnet viel sparsamer: weniger Ruckeln, weniger Wärme, dasselbe Bild.',
    'Auf dem Telefon bleibt der Bildtakt gleichmäßig und richtet sich nach eurem Gerät.',
    'Röcke, Umhänge, Bärte und Zöpfe schwingen jetzt bei allen Figuren mit.',
    'Das Spiel startet schneller, und Karten sind früher fertig.',
    'Über dem Land im Morgen fliegen Schwalben.',
  ] },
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
];
export const olderNotes = new Late('Patchnotes', async () => (await import('./patchnotesOlder')).OLDER_NOTES);
export let LATEST_NOTE = PATCH_NOTES[0]!.nr;
/** Neuigkeiten veröffentlichter Fassungen: Ihre Nummern liegen zwischen zwei Ausgaben des Programms (83,1 nach 83), so bleibt die Reihenfolge auch nach dem nächsten Programm-Update. */
export function addNotes(more: readonly PatchNote[]): void {
  const have = new Set(PATCH_NOTES.map((n) => n.nr)), list = PATCH_NOTES as PatchNote[]; for (const n of more) if (typeof n?.nr === 'number' && Number.isFinite(n.nr) && !have.has(n.nr) && Array.isArray(n.lines) && /^\d{4}-\d\d-\d\d$/.test(n.date)) list.push({ nr: n.nr, date: n.date, lines: n.lines.map(String) });
  list.sort((a, b) => b.nr - a.nr); LATEST_NOTE = list[0]!.nr;
}
/** Was seit dem letzten Lesen dazukam. Ein Stand von vor den Patchnotes bekommt nur die neueste, nicht die ganze Geschichte. */
export const unreadNotes = (seen: number | undefined, notes: readonly PatchNote[] = PATCH_NOTES): readonly PatchNote[] => (seen === undefined ? notes.filter((n) => n.nr === LATEST_NOTE) : notes.filter((n) => n.nr > seen));
