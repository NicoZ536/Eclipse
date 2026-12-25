/**
 * Abschnitte des Kapitels im Land im Morgen. Je Auftrag einer (docs/MISSIONEN.md): eigener Ort, eigener Umriss, eigenes Wahrzeichen. Räume dazu: gen/regions/morningland_{story,free}.ts.
 * Koordinaten in Metern, links und oben liegt hinten. Nichts wird gespiegelt oder gedreht. Zuletzt die beiden Rückwege in den Aschelanden und in den Wäldern.
 */
import type { Site } from '../sites';
import { section, type Section } from './kit';

/** `built`: Höfe und Säle mit geraden Wegen dazwischen */
const draw = (id: string, o: Omit<Section, 'fixed'>, built = false): Site => { const s = section('morningland', `q_${id}`, { ...o, fixed: true }); if (built) s.layout!.route = 'ortho'; return s; };

export const MORNINGLAND: Site[] = [
  // ------------------------------------------------------------ Geschichte
  // Über die Felder nach Osten, immer den Schlafenden nach
  draw('morning_trail', { place: 'Auf den Feldern am Talrand', w: 172, h: 112, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E',
    nodes: { S: ['start', 18, 76, 10], A: ['key', 56, 90, 13], B: ['fight', 92, 74, 10], C: ['key', 82, 32, 13], D: ['fight', 120, 20, 10], E: ['key', 148, 54, 16] } }),
  // Um den Dorfteich herum von Webstube zu Webstube, hinten das Webhaus
  draw('morning_looms', { place: 'Bei den Webstuben im Dorf', w: 148, h: 152, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-D D-E E-X',
    nodes: { S: ['start', 78, 134, 10], A: ['key', 40, 118, 13], B: ['fight', 22, 80, 10], C: ['key', 48, 42, 13], D: ['fight', 88, 26, 10], E: ['key', 124, 50, 17], X: ['fight', 118, 98, 12] } }),
  // Durch die Höfe hinter dem Haus: Küche, Stall, Wäschekammer
  draw('morning_witness', { place: 'Im Gesindehof des Sommerhauses', w: 172, h: 126, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-D D-E E-X',
    nodes: { S: ['start', 152, 20, 10], A: ['key', 150, 60, 13], B: ['fight', 110, 68, 10], C: ['key', 72, 80, 13], D: ['fight', 32, 104, 10], E: ['key', 24, 60, 13], X: ['fight', 60, 26, 13] } }, true),
  // Am Mühlbach hinunter und drüben wieder hinauf zur Kapelle
  draw('morning_bell', { place: 'An der Kapelle am Mühlbach', w: 128, h: 172, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E',
    nodes: { S: ['start', 22, 24, 10], A: ['key', 64, 28, 13], B: ['fight', 104, 48, 10], C: ['key', 88, 90, 13], D: ['fight', 44, 98, 10], E: ['key', 56, 144, 16] } }),
  // Der lange Weg mit der Laterne, zuletzt durch das Gartentor
  draw('morning_lantern', { place: 'Auf dem Weg der Laternen', w: 176, h: 128, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-D D-E E-X',
    nodes: { S: ['start', 156, 106, 10], A: ['key', 116, 104, 13], B: ['fight', 80, 108, 10], C: ['key', 42, 96, 13], D: ['fight', 26, 56, 10], E: ['key', 62, 34, 13], X: ['fight', 108, 44, 15] } }),
  // Vom Kiesweg durch den Garten bis zum Wintergarten
  draw('morning_albrecht', { place: 'Vor dem Wintergarten', w: 142, h: 164, start: 'S', marks: '', end: 'X', links: 'S-A A-B B-C C-X B~K',
    nodes: { S: ['start', 20, 142, 10], A: ['fight', 60, 142, 12], B: ['fight', 100, 122, 12], K: ['side', 124, 144, 8], C: ['camp', 104, 80, 9.5], X: ['boss', 66, 44, 17] } }),
  // ------------------------------------------------------------ Freie Aufträge
  // Eine Gasse mitten durchs hohe Korn
  draw('morning_scarecrow', { place: 'Im hohen Korn', w: 152, h: 120, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E',
    nodes: { S: ['start', 22, 98, 10], A: ['key', 60, 84, 13], B: ['fight', 48, 44, 10], C: ['key', 88, 26, 13], D: ['fight', 128, 44, 10], E: ['key', 116, 88, 16] } }),
  // Den Hang entlang, Baumreihe unter Baumreihe
  draw('morning_apples', { place: 'In den alten Obstwiesen', w: 176, h: 132, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-E E-X A~K',
    nodes: { S: ['start', 20, 58, 10], A: ['key', 58, 40, 12], K: ['side', 34, 92, 8], B: ['fight', 92, 60, 10], C: ['key', 130, 44, 13], E: ['key', 154, 84, 13], X: ['fight', 112, 106, 14] } }),
  // Enger Rundweg durch die Senke, in der es nie hell wird
  draw('morning_dark', { place: 'In der Senke ohne Morgen', w: 132, h: 130, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-E E-S B~K',
    nodes: { S: ['start', 76, 22, 10], A: ['key', 34, 34, 12], B: ['fight', 24, 74, 10], K: ['side', 24, 112, 8], C: ['key', 62, 102, 13], E: ['key', 106, 72, 14] } }),
  // Von Wiese zu Wiese, bis das Gras weich genug ist
  draw('morning_sleepless', { place: 'Auf dem Weg zur Schlafwiese', w: 160, h: 150, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-E E-X',
    nodes: { S: ['start', 22, 20, 10], A: ['key', 30, 62, 13], B: ['fight', 66, 84, 10], C: ['key', 104, 66, 13], E: ['key', 138, 92, 13], X: ['fight', 106, 126, 14] } }),
  // Wie eine Schnecke um den Hügel herum, in der Mitte der Gipfel
  draw('morning_beacon', { place: 'Am Aufstieg zu Reesas Hügel', w: 156, h: 130, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E',
    nodes: { S: ['start', 20, 80, 10], A: ['key', 56, 104, 13], B: ['fight', 98, 110, 10], C: ['key', 134, 82, 13], D: ['fight', 122, 38, 10], E: ['key', 78, 44, 16] } }),
  // Drei Speisesäle, in denen nur noch geläutet wird
  draw('morning_bells', { place: 'In den Sälen der Diener', w: 128, h: 140, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-E E-X',
    nodes: { S: ['start', 20, 24, 10], A: ['key', 62, 26, 12], B: ['fight', 100, 22, 10], C: ['key', 106, 64, 13], E: ['key', 64, 78, 13], X: ['fight', 40, 118, 13] } }, true),
  // Reihe für Reihe an den neuen Steinen vorbei
  draw('morning_names', { place: 'Auf der Wiese der neuen Namen', w: 168, h: 126, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E',
    nodes: { S: ['start', 148, 24, 10], A: ['key', 136, 64, 12], B: ['fight', 106, 94, 10], C: ['key', 66, 104, 13], D: ['fight', 28, 86, 10], E: ['key', 42, 40, 15] } }),
  // Durch den Park, von einem Bett zum nächsten
  draw('morning_nap', { place: 'An den Schlafplätzen im Park', w: 156, h: 154, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-E E-X',
    nodes: { S: ['start', 24, 134, 10], A: ['key', 66, 128, 12], B: ['fight', 60, 88, 10], C: ['key', 100, 70, 13], E: ['key', 136, 48, 13], X: ['fight', 96, 24, 13] } }),
  // ------------------------------------------------------------ Rückwege in ältere Gebiete
  // Drei Tage zu spät: Hier blieb das Glas für Linns Zimmer stehen
  section('ashlands', 'q_morning_glass', { place: 'Bei den vergessenen Glaswagen', w: 178, h: 128, start: 'S', marks: 'A C E', end: 'X', fixed: true, links: 'S-A A-B B-C C-E E-X',
    nodes: { S: ['start', 20, 32, 10], A: ['key', 24, 74, 12], B: ['fight', 60, 96, 10], C: ['key', 100, 84, 13], E: ['key', 136, 60, 13], X: ['fight', 154, 104, 14] } }),
  // Wilde Rosen wachsen nur dort, wo der Wald eine Lücke hat
  section('woods', 'q_morning_roses', { place: 'Bei den wilden Rosen', w: 118, h: 150, start: 'S', marks: 'A C E', end: 'E', fixed: true, links: 'S-A A-B B-C C-D D-E',
    nodes: { S: ['start', 24, 24, 10], A: ['key', 64, 20, 12], B: ['fight', 98, 44, 10], C: ['key', 80, 84, 13], D: ['fight', 40, 80, 10], E: ['key', 32, 124, 14] } }),
];
