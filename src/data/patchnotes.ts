/**
 * Patchnotes: jede veröffentlichte Fassung in wenigen kurzen Sätzen, die neueste zuerst.
 * Mit jeder neuen Fassung kommt hier oben ein Eintrag dazu; er erscheint nach dem Update einmal als Fenster und bleibt in den Einstellungen nachlesbar.
 * Hier stehen nur die letzten Fassungen, denn sie laden mit dem Titelbild; alles davor liegt in patchnotesOlder.ts. Wird die Liste länger als acht, wandert das untere Ende dorthin.
 */
import { Late } from '../core/late';

export interface PatchNote { /** fortlaufend, nie neu vergeben: daran erkennt das Spiel, was jemand schon gelesen hat */ nr: number; /** JJJJ-MM-TT */ date: string; lines: string[] }

/** die letzten Fassungen */
export const PATCH_NOTES: readonly PatchNote[] = [
  { nr: 93, date: '2027-01-01', lines: [
    'Im dichten Wald verdecken Bäume euren Helden nicht mehr.',
    'In großen Kämpfen und an Gewässern hat die Grafik weniger zu tun.',
    'Der Spielserver braucht deutlich weniger Speicher.',
  ] },
  { nr: 92, date: '2026-12-31', lines: [
    'Weniger Arbeit für die Grafik: Das Spiel rechnet je Bild rund ein Viertel weniger.',
    'Bodenzonen, Warnflächen und Kuppeln im Kampf brauchen rund ein Drittel weniger Rechenarbeit.',
    'Das Bild bleibt dabei, wie es war.',
  ] },
  { nr: 91, date: '2026-12-31', lines: [
    'Die Grafik schreibt je Bild ein Drittel weniger Daten und stockt seltener bei neuen Gegnern.',
    'Kommt ihr in ein Gebiet zurück, liegen seine Gebäude und Requisiten schon auf dem Gerät bereit.',
    'Safari mit Adressleiste: Segen, Gepäck, Schmiede und Pause sind jetzt ganz lesbar.',
    'Auch mit großer Schrift passen Werte, Händler, Heiligtum und Gespräche auf flache Bildschirme.',
    'Verlorene Seelen sind beim Zuschlagen am Rücken nicht mehr offen.',
  ] },
  { nr: 90, date: '2026-12-31', lines: [
    'iPhone: Bewegungen laufen gleichmäßiger, nach schweren Kämpfen wird das Bild schneller scharf.',
    'Safari mit Adressleiste: Gepäck, Händler, Schmiede und Portal passen ganz auf den Bildschirm.',
    'Zu zweit am Handy liegt die Sprechtaste nicht mehr auf Trank und Spezialgegenstand.',
    'Safari: Legendäre Rahmen und Fenster sehen jetzt so aus wie in anderen Browsern.',
    'Der Leistungstest erklärt vorher, was passiert, und lässt sich jederzeit abbrechen.',
  ] },
  { nr: 89, date: '2026-12-31', lines: [
    'Nach dem Laden gehen Zuflucht und Karten weicher auf, die ersten Schritte ruckeln weniger.',
    'Safari: Lebensleisten, Schadenszahlen und kleine Karte kosten im Kampf weniger Leistung.',
    'Beute am Boden wird neben dem Spiel vorbereitet und bremst die ersten Sekunden nicht mehr.',
  ] },
  { nr: 88, date: '2026-12-31', lines: [
    'Safari: Karten entstehen jetzt neben dem Spiel, Laden und Loslaufen ruckeln weniger.',
    'Das Spiel braucht noch einmal spürbar weniger Arbeitsspeicher, vor allem in der Zuflucht.',
    'Safari: Beim Rollen in Menüs schauen keine Zeilenreste mehr über den Rand.',
    'Der Einladungslink lässt sich auch in Safari am Mac kopieren.',
    'Der Hohle Hirsch hat keine schwarzen Flecken mehr auf den Schultern.',
  ] },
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
