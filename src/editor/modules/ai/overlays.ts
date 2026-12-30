/** Anzeigen der KI im Bild */
export const VIEWS = [
  { id: 'names', title: 'Zustand', color: '#f4eede', hint: 'Über jedem Kopf: was die Figur gerade tut' },
  { id: 'target', title: 'Ziel', color: '#ff7a5c', hint: 'Linie zum Ziel. Gestrichelt = vergessen oder nicht zu sehen' },
  { id: 'path', title: 'Pfad', color: '#6fe08a', hint: 'Weg, den die Wegfindung gerade führt, und befohlene Wegpunkte' },
  { id: 'sense', title: 'Wahrnehmung', color: '#ffd24a', hint: 'So weit bemerkt sie Gegner; im Rücken nur 60 %. Außen: So weit verfolgt sie' },
  { id: 'seen', title: 'Erkanntes', color: '#8fd0ff', hint: 'Wen sie in diesem Augenblick bemerkt' },
  { id: 'grid', title: 'Wegenetz', color: '#59b7a0', hint: 'Wo eine Figur dieser Größe gehen kann: hell = frei, dunkel = eng, leer = zu' },
] as const;
export type ViewId = (typeof VIEWS)[number]['id'];
export const VIEW_IDS: readonly ViewId[] = VIEWS.map((v) => v.id);
