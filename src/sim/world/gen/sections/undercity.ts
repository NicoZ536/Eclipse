/**
 * Abschnitte des Kapitels in der Unterstadt. Je Auftrag einer (docs/MISSIONEN.md): eigener Ort, eigener Umriss, eigenes Wahrzeichen. Räume dazu: gen/regions/undercity_{story,free}.ts.
 * Koordinaten in Metern, links und oben liegt hinten. Nichts wird gespiegelt oder gedreht. Zuletzt die beiden Rückwege in den Wäldern und in Valtheris.
 */
import type { Site } from '../sites';
import { section, type Section } from './kit';

/** `built`: gemauerte Keller mit rechtwinkligen Gassen */
const draw = (id: string, o: Omit<Section, 'fixed'>, built = false): Site => { const s = section('undercity', `q_${id}`, { ...o, fixed: true }); if (built) s.layout!.route = 'ortho'; return s; };

export const UNDERCITY: Site[] = [
  // ------------------------------------------------------------ Geschichte
  // Eine Kellergasse mit lauter Wohnungstüren, einmal um den Häuserblock
  draw('cellar_knocks', { place: 'Unter der Weberstraße', w: 154, h: 112, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E',
    nodes: { S: ['start', 22, 28, 10], A: ['key', 62, 30, 13], B: ['fight', 100, 22, 10], C: ['key', 130, 54, 13], D: ['fight', 100, 88, 10], E: ['key', 58, 84, 15] } }, true),
  // Außen herum hinauf und innen wieder herunter, bis man vor seinem Podest steht
  draw('cellar_crier', { place: 'An Wenzels Treppe', w: 142, h: 172, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-D D-E E-X',
    nodes: { S: ['start', 20, 150, 10], A: ['key', 60, 146, 13], B: ['fight', 100, 142, 10], C: ['key', 120, 102, 13], D: ['fight', 104, 60, 10], E: ['key', 62, 72, 16], X: ['fight', 30, 34, 12] } }),
  // Speisesaal hinter Speisesaal: Es wird immer größer und immer lauter
  draw('cellar_bell', { place: 'In den Speisekellern', w: 172, h: 132, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E',
    nodes: { S: ['start', 152, 34, 10], A: ['key', 142, 76, 13], B: ['fight', 106, 100, 10], C: ['key', 68, 108, 13], D: ['fight', 30, 86, 10], E: ['key', 56, 44, 17] } }),
  // Vom Mehlkeller durch die Vorratsgassen zum Ofen
  draw('cellar_oven', { place: 'In Gretas Backkellern', w: 136, h: 124, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E B~K',
    nodes: { S: ['start', 20, 20, 10], A: ['key', 22, 62, 12], B: ['fight', 52, 92, 10], K: ['side', 26, 108, 8], C: ['key', 94, 100, 13], D: ['fight', 114, 62, 10], E: ['key', 80, 38, 16] } }, true),
  // Schlafsaal, verschüttete Gasse, Kinderkeller, und dahinter die breite Straße zur Tür
  draw('cellar_walk', { place: 'Auf dem Weg zur großen Tür', w: 174, h: 142, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-D D-E E-X',
    nodes: { S: ['start', 20, 110, 10], A: ['key', 34, 68, 13], B: ['fight', 70, 44, 10], C: ['key', 108, 58, 13], D: ['fight', 146, 40, 10], E: ['key', 148, 84, 13], X: ['fight', 106, 112, 15] } }),
  // Durch die Amtsstuben des Rats bis in den Saal
  draw('cellar_osric', { place: 'Vor der großen Kellertür', w: 146, h: 168, start: 'S', marks: '', end: 'X', links: 'S-A A-B B-C C-X B~K',
    nodes: { S: ['start', 124, 146, 10], A: ['fight', 84, 138, 12], B: ['fight', 44, 128, 12], K: ['side', 20, 152, 8], C: ['camp', 34, 84, 9.5], X: ['boss', 74, 52, 18] } }),
  // ------------------------------------------------------------ Freie Aufträge
  // Drei Stollen, die nirgends hinführen, und einer, der weitergeht
  draw('cellar_seekers', { place: 'In den Stollen der Schatzsucher', w: 174, h: 118, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-E E-X A~K',
    nodes: { S: ['start', 20, 88, 10], A: ['key', 58, 98, 12], K: ['side', 34, 56, 8], B: ['fight', 88, 70, 10], C: ['key', 84, 28, 13], E: ['key', 126, 30, 13], X: ['fight', 152, 62, 12] } }),
  // Regalgänge im rechten Winkel, wie mit dem Lineal gezogen
  draw('cellar_files', { place: 'Im Aktenkeller des Rats', w: 134, h: 134, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-E E-X',
    nodes: { S: ['start', 20, 114, 10], A: ['key', 20, 74, 12], B: ['fight', 56, 72, 10], C: ['key', 58, 30, 13], E: ['key', 100, 30, 13], X: ['fight', 106, 74, 14] } }, true),
  // Um den Brunnenhof herum, an jeder Ecke eine Tür
  draw('cellar_hinges', { place: 'Im Viertel der Kellertüren', w: 142, h: 148, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E',
    nodes: { S: ['start', 66, 20, 10], A: ['key', 30, 42, 12], B: ['fight', 24, 82, 10], C: ['key', 56, 110, 13], D: ['fight', 96, 126, 10], E: ['key', 114, 82, 15] } }),
  // Auf und ab durch Stollen, in denen die Hälfte der Stützen fehlt
  draw('cellar_beams', { place: 'In den morschen Stollen', w: 176, h: 112, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E',
    nodes: { S: ['start', 18, 34, 10], A: ['key', 46, 66, 13], B: ['fight', 78, 38, 10], C: ['key', 108, 70, 13], D: ['camp', 134, 40, 10], E: ['key', 152, 82, 16] } }),
  // Enger Rundweg um die Wand, an der für jeden Toten eine Kerze stand
  draw('cellar_dark', { place: 'An der Kerzenwand', w: 122, h: 128, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-E E-S C~K',
    nodes: { S: ['start', 60, 108, 10], A: ['key', 24, 90, 12], B: ['fight', 24, 48, 10], C: ['key', 58, 24, 13], K: ['side', 96, 22, 8], E: ['key', 94, 66, 14] } }),
  // Die Wohnkeller einer großen Familie, Stube an Stube
  draw('cellar_family', { place: 'Bei Familie Lindner', w: 126, h: 164, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-E E-X',
    nodes: { S: ['start', 104, 144, 10], A: ['key', 66, 134, 12], B: ['fight', 30, 116, 10], C: ['key', 44, 76, 13], E: ['key', 86, 70, 13], X: ['fight', 96, 28, 13] } }, true),
  // Unter dem alten Glockenturm im Kreis nach oben
  draw('cellar_bats', { place: 'Unter dem Glockenturm', w: 134, h: 152, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-C C-D D-E E-X',
    nodes: { S: ['start', 112, 130, 10], A: ['key', 70, 128, 13], C: ['key', 28, 110, 13], D: ['fight', 26, 68, 10], E: ['key', 62, 46, 13], X: ['fight', 104, 34, 13] } }),
  // Eine Kammer hinter der anderen, und jede ist besser verschlossen
  draw('cellar_locks', { place: 'In Urgroßvaters Schlosskammern', w: 176, h: 108, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-E E-X',
    nodes: { S: ['start', 20, 30, 10], A: ['key', 28, 72, 12], B: ['fight', 68, 80, 10], C: ['key', 92, 46, 13], E: ['key', 132, 28, 13], X: ['fight', 148, 72, 14] } }, true),
  // ------------------------------------------------------------ Rückwege in ältere Gebiete
  // Das weichste Moos wächst dort, wo die Frösche wohnen
  section('woods', 'q_cellar_moss', { place: 'Im Froschmoos', w: 146, h: 122, start: 'S', marks: 'A C E', end: 'X', fixed: true, links: 'S-A A-B B-C C-E E-X',
    nodes: { S: ['start', 126, 100, 10], A: ['key', 88, 100, 12], B: ['fight', 50, 94, 10], C: ['key', 24, 60, 13], E: ['key', 62, 34, 13], X: ['fight', 106, 42, 13] } }),
  // Drei Luken in drei Hinterhöfen derselben Straße
  section('valtheris', 'q_cellar_hatches', { place: 'Bei den drei Kellerluken', w: 132, h: 140, start: 'S', marks: 'A C E', end: 'E', fixed: true, links: 'S-A A-B B-C C-D D-E',
    nodes: { S: ['start', 112, 118, 10], A: ['key', 74, 110, 12], B: ['fight', 34, 106, 10], C: ['key', 26, 64, 13], D: ['fight', 60, 40, 10], E: ['key', 104, 32, 14] } }),
];
