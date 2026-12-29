/**
 * Patchnotes: jede veröffentlichte Fassung in wenigen kurzen Sätzen, die neueste zuerst.
 * Mit jeder neuen Fassung kommt hier oben ein Eintrag dazu; er erscheint nach dem Update einmal als Fenster und bleibt in den Einstellungen nachlesbar.
 * Hier stehen nur die letzten Fassungen, denn sie laden mit dem Titelbild; alles davor liegt in patchnotesOlder.ts. Wird die Liste länger als acht, wandert das untere Ende dorthin.
 */
import { Late } from '../core/late';

export interface PatchNote { /** fortlaufend, nie neu vergeben: daran erkennt das Spiel, was jemand schon gelesen hat */ nr: number; /** JJJJ-MM-TT */ date: string; lines: string[] }

/** die letzten Fassungen */
export const PATCH_NOTES: readonly PatchNote[] = [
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
  { nr: 73, date: '2026-12-28', lines: [
    'Rund 100 weitere Ausrüstungsteile sind neu geformt, vor allem Brustteile, Amulette und Ringe.',
    'Neue Kisten, Fässer, Laternen, Fackeln, Felsen, Tannen und Brückengeländer in der Welt.',
    'Gegner stehen im Kampf sicherer, und ihre Hände greifen Waffen genauer.',
  ] },
  { nr: 72, date: '2026-12-28', lines: [
    'Über 200 Ausrüstungsteile sind neu geformt: Nebenhände, Helme, Schultern, Stiefel, Schmuck.',
    'Die ersten neuen Objekte stehen in der Welt: Tannen, Säulen, Statuen, Fässer, Grabsteine.',
    'Gefaltete Arme und Beine springen bei Gegnern und Bossen nicht mehr um.',
    'Brannoc hält seinen Hammer richtig, und Rollen und Kehrtwenden wirken sauberer.',
  ] },
  { nr: 71, date: '2026-12-28', lines: [
    'Aldric hat ein neues Aussehen: grauer Bart, Pelzkragen, klarer Blick.',
    'Augen und Gesichter von über 40 Figuren sind jetzt auch von weiter weg gut zu erkennen.',
    'Der Eintreiber der Mühle ist neu gestaltet.',
    'Neue Formen für mehrere Runenfoki und Zauberbücher.',
    'Figuren und Waffen erscheinen beim Laden deutlich schneller.',
  ] },
  { nr: 70, date: '2026-12-27', lines: [
    'Über 140 Waffen und Schilde sind neu geformt, in der Hand, am Boden und im Gepäck.',
    'Fast alle Gegner und Bosse sind überarbeitet: sauberes Gesicht, saubere Farben, fester Griff.',
    'Waffen fallen mit ihrem Träger zu Boden, Ketten schwingen nach, Mäntel weichen den Beinen aus.',
    'Finn hält jetzt wirklich die Hand seiner Großmutter.',
    'Auf dem Smartphone sind Joystick und Tasten nach dem Laden jetzt immer da.',
  ] },
];
export const olderNotes = new Late('Patchnotes', async () => (await import('./patchnotesOlder')).OLDER_NOTES);
export const LATEST_NOTE = PATCH_NOTES[0]!.nr;
/** Was seit dem letzten Lesen dazukam. Ein Stand von vor den Patchnotes bekommt nur die neueste, nicht die ganze Geschichte. */
export const unreadNotes = (seen: number | undefined, notes: readonly PatchNote[] = PATCH_NOTES): readonly PatchNote[] => (seen === undefined ? notes.filter((n) => n.nr === LATEST_NOTE) : notes.filter((n) => n.nr > seen));
