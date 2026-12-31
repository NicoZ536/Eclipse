/**
 * Patchnotes: jede veröffentlichte Fassung in wenigen kurzen Sätzen, die neueste zuerst.
 * Mit jeder neuen Fassung kommt hier oben ein Eintrag dazu; er erscheint nach dem Update einmal als Fenster und bleibt in den Einstellungen nachlesbar.
 * Hier stehen nur die letzten Fassungen, denn sie laden mit dem Titelbild; alles davor liegt in patchnotesOlder.ts. Wird die Liste länger als acht, wandert das untere Ende dorthin.
 */
import { Late } from '../core/late';

export interface PatchNote { /** fortlaufend, nie neu vergeben: daran erkennt das Spiel, was jemand schon gelesen hat */ nr: number; /** JJJJ-MM-TT */ date: string; lines: string[] }

/** die letzten Fassungen */
export const PATCH_NOTES: readonly PatchNote[] = [
  { nr: 87, date: '2026-12-31', lines: [
    'Langes Spielen: Das Spiel braucht deutlich weniger Speicher, auch nach vielen Gebietswechseln.',
    'In den meisten Gebieten steht das Bild beim Betreten kürzer still oder gar nicht mehr.',
    'Zwischengegner aus Aufträgen treten ohne Ruckler auf.',
    'Wer kurz auf dem Titelbild bleibt, ist danach schneller in der Zuflucht.',
  ] },
  { nr: 86, date: '2026-12-30', lines: [
    'Flüssiger im Kampf: Wenn Gegner, Bosse und Angriffe zum ersten Mal auftauchen, stockt es nicht.',
    'Schwere Kämpfe laufen gleichmäßiger, auch wenn das Handy nach einer Weile warm ist.',
    'Das Spiel friert nicht mehr ein, wenn beim gemeinsamen Aufbruch die Verbindung hakt.',
    'Wer besiegt ist, liegt jetzt wirklich am Boden, samt Schwert, Lanze oder Stab.',
    'Neue Gebiete, die künftig ohne großes Update erscheinen, könnt ihr auch als Gruppe betreten.',
  ] },
  { nr: 85, date: '2026-12-30', lines: [
    'Neue Inhalte kommen künftig auch ohne großes Update: Sie erscheinen von selbst im Hauptmenü.',
    'Wer dabei gerade unterwegs ist, spielt seine Runde in Ruhe zu Ende.',
  ] },
  { nr: 84, date: '2026-12-30', lines: [
    'Große Gegner haben oben mehr Platz im Bild, ihr Kopf steht nicht mehr hinter der Leiste.',
    'Im Hintergrund ist vieles für kommende Inhalte vorbereitet.',
  ] },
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
