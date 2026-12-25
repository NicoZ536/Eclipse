/**
 * Abschnitte des Kapitels der vereisten Türen, vier je altem Gebiet (docs/MISSIONEN.md). Der letzte Raum `X` einer Tür grenzt hinten an gewachsenen Boden: Dort steht die Tür (gen/annex).
 * Umland und Räume dazu: gen/regions/doors_<gebiet>.ts. Nichts wird gespiegelt oder gedreht; links und oben liegt hinten im Bild.
 */
import type { Site } from '../sites';
import { section, type Section } from './kit';

/** Valtheris und das Heiligtum sind auf feste Himmelsrichtungen gezeichnet (`east`). */
const at = (region: Site['region'], id: string, o: Omit<Section, 'fixed'>): Site => { const s = section(region, `q_doors_${id}`, { ...o, fixed: true }); if (region === 'valtheris' || region === 'sanctum') s.layout!.east = true; return s; };

export const DOOR_SECTIONS: Site[] = [
  // ------------------------------------------------------------ Wälder
  // Am zugefrorenen Bach entlang, um den Teich herum und von hinten auf den Dreschplatz
  at('woods', 'mill', { place: 'Am gefrorenen Mühlbach', w: 160, h: 158, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-D D-E E-X B~K',
    nodes: { S: ['start', 22, 136, 10], A: ['key', 60, 126, 13], B: ['fight', 98, 138, 11], K: ['side', 128, 142, 8.5], C: ['key', 128, 104, 13], D: ['fight', 100, 72, 11], E: ['key', 60, 76, 14], X: ['fight', 30, 44, 13] } }),
  // Jorids Schleichweg: außen herum durchs Dickicht, zuletzt vor ihre Tür
  at('woods', 'lodge', { place: 'Im Jagdrevier der Zeugin', w: 158, h: 172, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-D D-E E-X',
    nodes: { S: ['start', 78, 154, 10], A: ['key', 38, 138, 13], B: ['fight', 26, 96, 11], C: ['key', 66, 80, 13], D: ['fight', 110, 98, 11], E: ['key', 134, 60, 14], X: ['fight', 92, 32, 13] } }),
  // Von Keller zu Keller: Hof, Hohlweg, Lichtung, Schuppen
  at('woods', 'dough', { place: 'Bei den alten Vorratskellern', w: 150, h: 128, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-E E-X',
    nodes: { S: ['start', 22, 28, 10], A: ['key', 56, 46, 13], B: ['fight', 92, 26, 10], C: ['key', 128, 46, 13], E: ['key', 104, 90, 13], X: ['fight', 60, 102, 12] } }),
  // Hinein in das Holzlager: Stapel links und rechts, am Ende der große Haufen
  at('woods', 'collector', { place: 'Am Holzlager des Eintreibers', w: 164, h: 118, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E A~K',
    nodes: { S: ['start', 24, 92, 10], A: ['key', 40, 54, 13], K: ['side', 22, 24, 8.5], B: ['fight', 76, 34, 11], C: ['key', 106, 64, 13], D: ['fight', 104, 98, 9], E: ['key', 142, 84, 15] } }),
  // ------------------------------------------------------------ Valtheris
  // Gassen in Kehren, an jeder Ecke eine Laterne
  at('valtheris', 'archive', { place: 'Im Viertel der Schreiber', w: 162, h: 132, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-D D-E E-X',
    nodes: { S: ['start', 22, 26, 10], A: ['fight', 22, 64, 13], B: ['fight', 26, 106, 11], C: ['fight', 68, 106, 13], D: ['fight', 78, 66, 10], E: ['fight', 120, 68, 13], X: ['fight', 134, 28, 13] } }),
  // Immer weiter hinauf: Treppengassen von Turm zu Turm
  at('valtheris', 'belfry', { place: 'In der Straße der Türme', w: 164, h: 168, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-D D-E E-X A~K',
    nodes: { S: ['start', 142, 148, 10], A: ['fight', 104, 140, 13], K: ['side', 72, 146, 8.5], B: ['fight', 96, 100, 11], C: ['fight', 138, 88, 13], D: ['fight', 134, 46, 11], E: ['fight', 92, 44, 14], X: ['fight', 50, 40, 13] } }),
  // Durch das Haus der Schreiber: Lesesaal, Galerie, eingestürzte Halle, Ladehof
  at('valtheris', 'books', { place: 'Im Haus der Schreiber', w: 126, h: 150, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-E E-X',
    nodes: { S: ['start', 100, 130, 10], A: ['fight', 62, 128, 13], B: ['fight', 26, 104, 10], C: ['fight', 30, 60, 13], E: ['fight', 66, 34, 13], X: ['fight', 102, 60, 13] } }),
  // Rundweg um den Färberbrunnen; vom letzten Riss ist es nicht weit nach Hause
  at('valtheris', 'night', { place: 'Im Färberviertel', w: 128, h: 142, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E E-S',
    nodes: { S: ['start', 34, 122, 10], A: ['fight', 26, 82, 12], B: ['fight', 38, 40, 10], C: ['fight', 78, 24, 13], D: ['fight', 104, 58, 10], E: ['fight', 80, 96, 14] } }),
  // ------------------------------------------------------------ Versunkenes Heiligtum
  // Von Becken zu Becken hinunter bis vor die Tür
  at('sanctum', 'bath', { place: 'Im alten Badeviertel', w: 172, h: 146, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-D D-E E-X',
    nodes: { S: ['start', 150, 26, 10], A: ['fight', 110, 30, 13], B: ['fight', 70, 24, 10], C: ['fight', 44, 58, 13], D: ['fight', 60, 98, 11], E: ['fight', 100, 114, 13], X: ['fight', 132, 82, 14] } }),
  // Über das Eis von Steg zu Steg
  at('sanctum', 'boathouse', { place: 'Am zugefrorenen Hafen', w: 176, h: 136, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-D D-E E-X',
    nodes: { S: ['start', 156, 112, 10], A: ['fight', 150, 72, 13], B: ['fight', 116, 48, 11], C: ['fight', 88, 80, 13], D: ['fight', 60, 112, 11], E: ['fight', 26, 86, 13], X: ['fight', 38, 40, 14] } }),
  // Durch die Heizgänge unter dem Tempel bis zum zweiten Ofen
  at('sanctum', 'stove', { place: 'In den Heizkellern', w: 122, h: 146, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-E A~K',
    nodes: { S: ['start', 98, 126, 10], A: ['fight', 60, 118, 12], K: ['side', 26, 124, 8.5], B: ['fight', 32, 86, 10], C: ['fight', 38, 42, 13], E: ['fight', 84, 46, 15] } }),
  // Tropfsteinhallen; der Weg windet sich um den tiefen Schacht
  at('sanctum', 'couriers', { place: 'In den klingenden Höhlen', w: 156, h: 138, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-E E-X',
    nodes: { S: ['start', 134, 44, 10], A: ['fight', 98, 26, 13], B: ['fight', 60, 36, 10], C: ['fight', 28, 64, 13], E: ['fight', 56, 100, 13], X: ['fight', 100, 108, 12] } }),
  // ------------------------------------------------------------ Aschelande
  // Durch drei Schlösser in den Hof der Schmiede
  at('ashlands', 'chainforge', { place: 'Vor der Kettenschmiede', w: 164, h: 160, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-D D-E E-X',
    nodes: { S: ['start', 24, 60, 10], A: ['key', 62, 50, 13], B: ['fight', 92, 80, 11], C: ['key', 60, 110, 13], D: ['fight', 84, 142, 10], E: ['key', 126, 130, 14], X: ['fight', 138, 86, 13] } }),
  // Den Hang hinauf durch den Rauch, von Meiler zu Meiler
  at('ashlands', 'kiln', { place: 'Auf dem Köhlerhang', w: 142, h: 176, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-D D-E E-X',
    nodes: { S: ['start', 118, 156, 10], A: ['key', 80, 146, 13], B: ['fight', 42, 136, 10], C: ['key', 34, 94, 13], D: ['fight', 72, 74, 11], E: ['key', 112, 84, 13], X: ['fight', 104, 38, 14] } }),
  // Kai, Kran, Gleis, Hafentor
  at('ashlands', 'links', { place: 'Im alten Erzhafen', w: 174, h: 112, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-C C-B B-E E-X',
    nodes: { S: ['start', 22, 34, 10], A: ['key', 58, 44, 13], C: ['key', 78, 82, 13], B: ['fight', 114, 88, 10], E: ['key', 128, 48, 13], X: ['fight', 154, 26, 11] } }),
  // Wo früher die Köhlerkinder spielten: Garten, Grube, Hügel
  at('ashlands', 'toys', { place: 'Im Garten der Köhlerkinder', w: 134, h: 148, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E C~K',
    nodes: { S: ['start', 112, 24, 10], A: ['key', 72, 26, 12], B: ['fight', 34, 44, 10], C: ['key', 28, 88, 13], K: ['side', 28, 124, 8.5], D: ['fight', 68, 102, 10], E: ['key', 104, 120, 14] } }),
];
