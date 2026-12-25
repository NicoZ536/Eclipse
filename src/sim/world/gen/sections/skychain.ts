/**
 * Abschnitte der Kette hinauf. Je Auftrag einer (docs/MISSIONEN.md): eigener Ort, eigener Umriss, eigenes Wahrzeichen.
 * Koordinaten in Metern, links und oben liegt im Bild hinten. Räume dazu: gen/regions/skychain_{story,free}.ts, dort unter derselben Kennung und demselben Raumzeichen.
 * Die alte Werkstatt der Familie steht in Valtheris (gen/regions/valtheris_looks_chain.ts).
 */
import type { Site } from '../sites';
import { section, type Section } from './kit';

const draw = (id: string, o: Omit<Section, 'fixed'>, region: Site['region'] = 'skychain'): Site => section(region, `q_${id}`, { ...o, fixed: true });

export const SKYCHAIN: Site[] = [
  // ------------------------------------------------------------ Geschichte
  // Um den gebrochenen Turm herum in die Höhe, bis zum ersten frischen Glied über der Leere
  draw('chain_tracks', { place: 'Am Fuß der Kette', w: 150, h: 170, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E',
    nodes: { S: ['start', 26, 146, 10], A: ['key', 62, 134, 13], B: ['fight', 102, 144, 11], C: ['key', 122, 104, 13], D: ['fight', 90, 72, 11], E: ['key', 60, 34, 15] } }),
  // Durch Fraukes Schmieden: hinunter, quer hinüber und am Ende zu ihrem Amboss
  draw('chain_frauke', { place: 'In Fraukes Schmiedegängen', w: 172, h: 134, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-D D-E E-X',
    nodes: { S: ['start', 24, 30, 10], A: ['key', 30, 74, 13], B: ['fight', 64, 100, 11], C: ['key', 100, 80, 13], D: ['fight', 94, 38, 11], E: ['key', 138, 34, 16], X: ['fight', 146, 84, 12] } }),
  // Gerüste und Aufseherstege, ganz oben sein Podest
  draw('chain_foreman', { place: 'Auf den Stegen des Vorarbeiters', w: 134, h: 172, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E B~K',
    nodes: { S: ['start', 110, 150, 10], A: ['key', 74, 138, 13], B: ['fight', 40, 112, 11], K: ['side', 20, 142, 8.5], C: ['key', 46, 70, 13], D: ['camp', 86, 60, 10], E: ['key', 96, 24, 15] } }),
  // Die Poststelle: in Wellen am Lagersteg entlang
  draw('chain_letters', { place: 'In der alten Poststelle', w: 178, h: 122, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-D D-E E-X',
    nodes: { S: ['start', 20, 94, 10], A: ['key', 54, 72, 13], B: ['fight', 60, 32, 11], C: ['key', 100, 26, 13], D: ['fight', 118, 62, 11], E: ['key', 112, 98, 12], X: ['fight', 154, 90, 14] } }),
  // Die lange Treppe aus Gliedern, in großen Kehren bis unter den Nagel
  draw('chain_home', { place: 'Auf der Treppe der Glieder', w: 142, h: 178, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-D D-E E-X',
    nodes: { S: ['start', 70, 158, 10], A: ['key', 108, 142, 13], B: ['fight', 116, 102, 11], C: ['key', 78, 88, 13], D: ['fight', 38, 76, 11], E: ['key', 34, 34, 13], X: ['fight', 76, 24, 14] } }),
  // Einmal außen um den Nagel herum und von vorn auf seinen Kopf
  draw('chain_nail', { place: 'Am großen Nagel', w: 162, h: 164, start: 'S', marks: '', end: 'X', links: 'S-A A-B B-C C-X B~L',
    nodes: { S: ['start', 136, 142, 10], A: ['fight', 98, 134, 12], B: ['fight', 58, 120, 12], L: ['side', 24, 140, 8], C: ['camp', 48, 78, 9.5], X: ['boss', 96, 48, 18] } }),
  // ------------------------------------------------------------ Freie Aufträge und Wunsch
  // Drei Schutzdächer im Wind, in der Mitte die Feuerstelle
  draw('chain_break', { place: 'Am ersten Rastplatz', w: 134, h: 124, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-E A~K',
    nodes: { S: ['start', 22, 26, 10], A: ['key', 56, 42, 12], K: ['side', 34, 72, 8.5], B: ['fight', 92, 28, 11], C: ['key', 108, 64, 13], E: ['key', 68, 90, 15] } }),
  // Eine lange Reihe Schlafsäle, im Zickzack hintereinander
  draw('chain_crew', { place: 'In den Schlafsälen der Gesellen', w: 178, h: 104, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-D D-E E-X',
    nodes: { S: ['start', 18, 30, 10], A: ['key', 30, 66, 12], B: ['fight', 66, 74, 10], C: ['key', 84, 40, 13], D: ['fight', 118, 28, 10], E: ['key', 134, 62, 13], X: ['fight', 160, 34, 12] } }),
  // Enger Rundweg auf der Seite, auf die nie die Sonne scheint
  draw('chain_night', { place: 'Auf der Schattenseite der Kette', w: 144, h: 128, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E E-S A~K',
    nodes: { S: ['start', 28, 66, 10], A: ['key', 52, 98, 12], K: ['side', 22, 108, 8.5], B: ['camp', 94, 104, 11], C: ['key', 120, 74, 13], D: ['fight', 104, 36, 11], E: ['key', 60, 30, 13] } }),
  // Viereckige Lagerplatten wie auf einem Schachbrett
  draw('chain_rivets', { place: 'Im Nietenlager', w: 126, h: 152, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-D D-E E-X',
    nodes: { S: ['start', 100, 130, 10], A: ['key', 100, 88, 12], B: ['fight', 64, 86, 10], C: ['key', 28, 84, 12], D: ['fight', 30, 44, 10], E: ['key', 66, 36, 12], X: ['fight', 100, 24, 13] } }),
  // Der Wurm hat sich quer durch die Glieder gefressen: ein krummer Gang mit Höhlen
  draw('chain_worm', { place: 'Im Gang des Ringfressers', w: 178, h: 136, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E',
    nodes: { S: ['start', 20, 62, 10], A: ['key', 58, 44, 13], B: ['fight', 90, 68, 10], C: ['key', 130, 54, 13], D: ['camp', 154, 86, 10], E: ['key', 118, 110, 15] } }),
  // Weit draußen im Wind: drei Kanzeln, jede hängt an einem anderen Glied
  draw('chain_lanterns', { place: 'Auf den Windkanzeln', w: 154, h: 134, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E B~K',
    nodes: { S: ['start', 134, 112, 10], A: ['key', 94, 104, 13], B: ['fight', 58, 90, 11], K: ['side', 42, 118, 8.5], C: ['key', 30, 56, 13], D: ['fight', 66, 34, 11], E: ['key', 108, 30, 15] } }),
  // Rückweg nach Valtheris: die Werkstatt, in der die Kette gezeichnet wurde
  draw('chain_workshop', { place: 'In der alten Kettenwerkstatt', w: 146, h: 132, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-D D-E E-X',
    nodes: { S: ['start', 122, 110, 10], A: ['key', 82, 106, 13], B: ['fight', 46, 90, 10], C: ['key', 40, 50, 13], D: ['fight', 72, 26, 10], E: ['key', 106, 34, 13], X: ['fight', 118, 68, 12] } }, 'valtheris'),
];
