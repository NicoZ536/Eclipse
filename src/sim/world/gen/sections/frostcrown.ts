/**
 * Abschnitte der Frostkrone. Je Auftrag einer (docs/MISSIONEN.md): eigener Ort, eigener Umriss, eigenes Wahrzeichen.
 * Koordinaten in Metern, links und oben liegt im Bild hinten. Kein Abschnitt wird gespiegelt oder gedreht: Der Pass steigt nach hinten an, die Burg steht oben.
 * Räume dazu: gen/regions/frostcrown_{sled,story,free}.ts, dort unter derselben Kennung und demselben Raumzeichen. Rückwege stehen bei dem Gebiet, in dem sie spielen.
 */
import type { Site } from '../sites';
import { section, type Section } from './kit';

/** `built`: gemauerte Orte mit rechtwinkligen Gängen */
const draw = (id: string, o: Omit<Section, 'fixed'>, built = false): Site => { const s = section('frostcrown', `q_${id}`, { ...o, fixed: true }); if (built) s.layout!.route = 'ortho'; return s; };

export const FROSTCROWN: Site[] = [
  // ------------------------------------------------------------ Geschichte, Schritte 1 bis 4
  // Über den Grat, erst nach links hinaus und dann in einer weiten Schleife zurück bis zum Joch
  draw('frost_flags', { place: 'Auf dem Fahnengrat', w: 158, h: 146, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E B~K',
    nodes: { S: ['start', 138, 126, 10], A: ['key', 96, 120, 13], B: ['fight', 60, 98, 11], K: ['side', 30, 116, 8.5], C: ['key', 28, 56, 13], D: ['fight', 66, 34, 11], E: ['key', 108, 48, 14] } }),
  // Die Passstraße als Blitz zwischen zwei Felswänden, ganz oben biegt sie um die Ecke
  draw('frost_pass', { place: 'An Halvars Schneewällen', w: 126, h: 176, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-D D-E E-X',
    nodes: { S: ['start', 24, 156, 10], A: ['key', 62, 144, 13], B: ['fight', 92, 116, 11], C: ['key', 58, 92, 13], D: ['fight', 28, 62, 11], E: ['key', 58, 30, 15], X: ['fight', 100, 42, 11] } }),
  // Gemauerte Torhöfe: geradeaus hinein, links herum, und hinten rechts steht das Burgtor
  draw('frost_gate', { place: 'Im Torzwinger der Winterburg', w: 146, h: 158, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E A~K',
    nodes: { S: ['start', 88, 140, 10], A: ['key', 88, 102, 13], K: ['side', 122, 98, 8.5], B: ['fight', 48, 98, 11], C: ['key', 30, 60, 13], D: ['fight', 66, 48, 11], E: ['key', 110, 36, 15] } }, true),
  // Vom Treppenhaus in der Mitte durch die Zimmer außen herum bis in den Spielhof
  draw('frost_things', { place: 'Im Kinderflügel der Winterburg', w: 150, h: 134, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-D D-E E-X',
    nodes: { S: ['start', 76, 72, 10], A: ['key', 74, 30, 13], B: ['fight', 34, 30, 10], C: ['key', 26, 72, 13], D: ['fight', 42, 110, 10], E: ['key', 88, 112, 13], X: ['fight', 128, 94, 14] } }, true),
  // ------------------------------------------------------------ Schlittenzug und Boss
  // Drei Kehren den Hang hinauf, an der Mauer entlang bis vor das Hoftor
  draw('frost_sled', { place: 'Auf Linns Schlittenweg', w: 136, h: 176, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-D D-E E-X',
    nodes: { S: ['start', 28, 154, 10], A: ['key', 63, 143, 13], B: ['fight', 102, 129, 11], C: ['key', 92, 92, 13], D: ['fight', 52, 82, 11], E: ['key', 38, 46, 13], X: ['fight', 78, 32, 14] } }),
  // Ein freigeschaufelter Graben im Zickzack den Hang hinauf, an jedem Knick eine Gruppe Schaufler
  draw('frost_soup', { place: 'Auf der Schauflerstraße', w: 172, h: 124, start: 'S', marks: 'A C D', end: 'E', links: 'S-A A-B B-C C-D D-E',
    nodes: { S: ['start', 22, 104, 9], A: ['key', 45, 72, 13], B: ['fight', 80, 88, 11], C: ['key', 108, 58, 13], D: ['key', 144, 74, 13], E: ['fight', 146, 32, 13] } }),
  // Die alte Auffahrt läuft in einem halben Bogen um den Schlittenhof und kommt von der Seite hinein
  draw('frost_edda', { place: 'Auf der Auffahrt zum Schlittenhof', w: 158, h: 168, start: 'S', marks: '', end: 'X', links: 'S-A A-B B-C C-X B~L',
    nodes: { S: ['start', 118, 148, 10], A: ['fight', 78, 138, 12], B: ['fight', 42, 116, 12], C: ['camp', 34, 74, 9.5], L: ['side', 20, 142, 8], X: ['boss', 78, 50, 18] } }),
  // ------------------------------------------------------------ Freie Aufträge und Wunsch
  // Auf der Wehrmauer entlang, in Zinnen hinauf und hinunter
  draw('frost_heralds', { place: 'Auf der Wehrmauer der Zinnenwache', w: 160, h: 112, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-D D-E E-X',
    nodes: { S: ['start', 20, 86, 10], A: ['key', 24, 46, 12], B: ['fight', 58, 38, 10], C: ['key', 66, 76, 13], D: ['fight', 102, 80, 10], E: ['key', 108, 42, 13], X: ['fight', 140, 30, 13] } }, true),
  // Im Bogen wie ein Fragezeichen um den verschneiten Hof herum bis zur Feuerstelle
  draw('frost_shovels', { place: 'Bei den Schauflern am Pass', w: 130, h: 152, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-E A~K',
    nodes: { S: ['start', 78, 134, 10], A: ['key', 40, 122, 12], K: ['side', 18, 96, 8.5], B: ['fight', 32, 82, 11], C: ['key', 52, 46, 13], E: ['key', 96, 58, 15] } }),
  // Kellergewölbe in einer eckigen Schnecke, in der Mitte der Brunnenhof
  draw('frost_ice', { place: 'Im Eiskeller der Winterburg', w: 124, h: 118, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-D D-E E-X',
    nodes: { S: ['start', 20, 96, 10], A: ['key', 22, 58, 12], B: ['fight', 28, 22, 10], C: ['key', 66, 20, 12], D: ['fight', 102, 26, 10], E: ['key', 104, 64, 12], X: ['fight', 66, 74, 14] } }, true),
  // Weite Höfe im Zickzack, dazwischen Zäune
  draw('frost_bells', { place: 'Am alten Hundezwinger', w: 172, h: 108, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E B~K',
    nodes: { S: ['start', 18, 32, 10], A: ['key', 42, 72, 15], B: ['fight', 76, 48, 11], K: ['side', 78, 18, 8.5], C: ['key', 102, 80, 14], D: ['fight', 128, 50, 11], E: ['key', 152, 82, 15] } }),
  // Quer über die Schlucht: drei Brückenstücke, dazwischen Pfeiler
  draw('frost_giant', { place: 'An der großen Eisbrücke', w: 160, h: 164, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E',
    nodes: { S: ['start', 22, 128, 10], A: ['key', 58, 138, 14], B: ['fight', 78, 104, 10], C: ['key', 86, 66, 13], D: ['camp', 120, 54, 10], E: ['key', 136, 22, 15] } }),
  // Enger Rundweg um die Felsnadel, vom letzten Riss ist es nicht weit nach Hause
  draw('frost_dark', { place: 'Rund um die Schwarze Nadel', w: 130, h: 132, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E E-S',
    nodes: { S: ['start', 66, 112, 10], A: ['key', 28, 100, 12], B: ['camp', 26, 60, 11], C: ['key', 48, 26, 13], D: ['fight', 86, 34, 11], E: ['key', 104, 72, 13] } }),
  // Lesesäle hintereinander, eine Treppe hinauf bis zum Turm
  draw('frost_guestbook', { place: 'In der Bibliothek der Winterburg', w: 166, h: 142, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-D D-E E-X B~K',
    nodes: { S: ['start', 18, 122, 10], A: ['key', 54, 120, 13], B: ['fight', 58, 84, 11], K: ['side', 26, 78, 8.5], C: ['key', 94, 80, 13], D: ['fight', 130, 84, 10], E: ['key', 134, 48, 12], X: ['fight', 104, 26, 13] } }, true),
];
