/**
 * Patchnotes: jede veröffentlichte Fassung in wenigen kurzen Sätzen, die neueste zuerst.
 * Mit jeder neuen Fassung kommt hier oben ein Eintrag dazu; er erscheint nach dem Update einmal als Fenster und bleibt in den Einstellungen nachlesbar.
 * Hier stehen nur die letzten Fassungen, denn sie laden mit dem Titelbild; alles davor liegt in patchnotesOlder.ts. Wird die Liste länger als acht, wandert das untere Ende dorthin.
 */
import { Late } from '../core/late';

export interface PatchNote { /** fortlaufend, nie neu vergeben: daran erkennt das Spiel, was jemand schon gelesen hat */ nr: number; /** JJJJ-MM-TT */ date: string; lines: string[] }

/** die letzten Fassungen */
export const PATCH_NOTES: readonly PatchNote[] = [
  { nr: 104, date: '2027-01-02', lines: [
    'Kurze Hänger beim Laufen, nach der Ankunft und zu Beginn eines Kampfes sind deutlich kleiner.',
    'Was ihr in Aufträgen zerstört, öffnet, mitnehmt oder löscht, sieht danach auch so aus.',
    'Diebe tragen ihre Beute sichtbar auf dem Rücken, und schlafende Wächter liegen wirklich.',
    'In vielen Aufträgen passen Ding und Text jetzt zusammen, vom Zahnrad bis zum Eisschlitten.',
    'In der Dunklen Stunde geschieht nun an jedem Riss etwas Eigenes, nicht nur am ersten.',
  ] },
  { nr: 103, date: '2027-01-02', lines: [
    'Gefangene im Käfig hängen jetzt mit an einem Kran, statt dass der Käfig über ihnen schwebt.',
    'Kisten, Fässer und Säcke kommen sichtbar am Seil herunter oder aus einem Schacht herauf.',
    'Räder, Brunnen und Boote sinken beim Kurbeln nicht mehr in den Boden.',
    'Wind, Regen und Schnee blenden weich aus, ohne farbige Strahlen zu ziehen.',
  ] },
  { nr: 102, date: '2027-01-02', lines: [
    'Laub, Regen und Nebel reißen nicht mehr quer durchs Bild, wenn ein Kampf beginnt oder endet.',
    'Beim Gehen blitzen keine dunklen Kreuze mehr auf, und Schatten sind auch oben im Bild da.',
    'Zeltböden, Tischtücher und Segel flackern nicht mehr.',
    'Füße, Ketten, Seelenlichter und Runentafeln springen in Kämpfen nicht mehr hin und her.',
    'Figuren belasten den Grafikchip weniger, vor allem in großen Kämpfen.',
  ] },
  { nr: 101, date: '2027-01-02', lines: [
    'Der Grafikchip zeichnet weniger Dreiecke: Große Bäume und Bauten nur noch, wo man sie sieht.',
    'Schatten von Figuren und Gegenständen kosten nur noch gut die Hälfte.',
    'In langen Kämpfen kosten erloschene Funken und Splitter kaum noch Leistung.',
  ] },
  { nr: 100, date: '2027-01-02', lines: [
    'Der Boden wird vorab gezeichnet: Der Grafikchip hat in jedem Bild deutlich weniger zu rechnen.',
    'In Gefechten gehen Funken, Warnflächen und Geschosse sparsamer an den Grafikchip.',
    'Einzelne Aussetzer machen das Bild nicht mehr unschärfer, und der Bildtakt bleibt ruhiger.',
    'Beim Herumlaufen entstehen Personen und Gefangene auf der Karte ohne kurzes Anhalten.',
  ] },
  { nr: 99, date: '2027-01-01', lines: [
    'Beim Laufen wartet das Spiel auf iPhones nicht mehr mitten im Bild auf den Grafikchip.',
    'Die Heldenwahl stockt beim ersten Öffnen weniger.',
    'Gemeinsam geht es nach einem Sieg schneller in die nächste Karte.',
    'In Filmen läuft niemand mehr durch Steine, auch zu viert stehen alle frei im Bild.',
    'Zu viert überlappen die Namen der Funde nicht mehr, und Bossworte sind immer lesbar.',
  ] },
  { nr: 98, date: '2027-01-01', lines: [
    'Anfangsfilm und Kapitelfilme stocken deutlich weniger, auch beim Wechsel in die Zuflucht.',
    'Beim ersten Besuch sind neue Gebiete schneller geladen.',
    'Im Anfangsfilm stimmen Sonnenkette und Hüter, in mehreren Filmen Hände, Türen und Räume.',
    'Überholte Hinweise erscheinen nicht mehr nachträglich.',
    'Bei großer Schrift verdeckt die Aktionstaste keine Hinweise mehr.',
  ] },
  { nr: 97, date: '2027-01-01', lines: [
    'Schadenszahlen liegen im Kampf nicht mehr übereinander, Zustandszeichen sind gut zu erkennen.',
    'Seelenrufer heilen sich jetzt mit jedem eigenen Treffer ein wenig.',
    'Der Wanderhändler zeigt euch seine Ware gleich nach dem Gespräch.',
    'In der Zuflucht stockt es nach dem Laden und nach einem Boss deutlich weniger.',
    '„Alle Gegner besiegt“ erscheint nicht mehr mitten im Kampf.',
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
