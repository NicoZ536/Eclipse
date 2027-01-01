/**
 * Patchnotes: jede veröffentlichte Fassung in wenigen kurzen Sätzen, die neueste zuerst.
 * Mit jeder neuen Fassung kommt hier oben ein Eintrag dazu; er erscheint nach dem Update einmal als Fenster und bleibt in den Einstellungen nachlesbar.
 * Hier stehen nur die letzten Fassungen, denn sie laden mit dem Titelbild; alles davor liegt in patchnotesOlder.ts. Wird die Liste länger als acht, wandert das untere Ende dorthin.
 */
import { Late } from '../core/late';

export interface PatchNote { /** fortlaufend, nie neu vergeben: daran erkennt das Spiel, was jemand schon gelesen hat */ nr: number; /** JJJJ-MM-TT */ date: string; lines: string[] }

/** die letzten Fassungen */
export const PATCH_NOTES: readonly PatchNote[] = [
  { nr: 97, date: '2027-01-01', lines: [
    'Schadenszahlen liegen im Kampf nicht mehr übereinander, Zustandszeichen sind gut zu erkennen.',
    'Seelenrufer heilen sich jetzt mit jedem eigenen Treffer ein wenig.',
    'Der Wanderhändler zeigt euch seine Ware gleich nach dem Gespräch.',
    'In der Zuflucht stockt es nach dem Laden und nach einem Boss deutlich weniger.',
    '„Alle Gegner besiegt“ erscheint nicht mehr mitten im Kampf.',
  ] },
  { nr: 96, date: '2027-01-01', lines: [
    'Fällt der letzte Held im selben Moment wie der Boss, zählt das jetzt als Sieg.',
    'Nach dem Sieg kann euch auf dem Heimweg nichts mehr verletzen.',
    'Ist euer Gepäck übervoll, sagt euch das Spiel jetzt zuverlässig Bescheid.',
    'In kleinen Fenstern am PC überlappen Pause und Gepäck nicht mehr.',
  ] },
  { nr: 95, date: '2027-01-01', lines: [
    'Durch den Gang hinter einem Boss seid ihr schneller im nächsten Gebiet.',
    'Der Anfangsfilm läuft flüssiger.',
    'Besuchte Gebiete laden künftig auch nach einem Update meist so schnell wie vorher.',
    'Lange Namen brechen in allen Menüs an der richtigen Stelle um.',
  ] },
  { nr: 94, date: '2027-01-01', lines: [
    'Nach dem Laden und beim Laufen durch dichten Wald ruckelt es seltener.',
    'Auf flachen Handybildschirmen zeigen Tasche, Händler und Schmiede mehr auf einmal.',
    'Ein Doppeltipp bei Freunden nimmt nur noch eine Anfrage an.',
    'Namen von Gebieten und Bossen liegen nicht mehr über der Bossleiste.',
    'Tippt ihr im Kampf auf den Stern, seht ihr jetzt alle eure Segen.',
  ] },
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
