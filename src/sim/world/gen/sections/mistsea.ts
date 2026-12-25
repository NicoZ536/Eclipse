/**
 * Abschnitte des Nebelmeers. Je Auftrag einer (docs/MISSIONEN.md): eigener Ort, eigener Umriss, eigenes Wahrzeichen. Räume dazu: gen/regions/mistsea_{story,free}.
 * `A=B` ist eine Strecke mit dem Boot, sie wird zuletzt geflutet (gen/sea/launch). Alles Übrige geht man zu Fuß.
 * Koordinaten in Metern, links und oben liegt hinten. Nichts wird gespiegelt oder gedreht. Zuletzt die beiden Rückwege nach Valtheris und ins Heiligtum.
 */
import type { Site } from '../sites';
import { section, type Section } from './kit';

const draw = (id: string, o: Omit<Section, 'fixed'>, region: Site['region'] = 'mistsea'): Site => section(region, `q_${id}`, { ...o, fixed: true });

export const MISTSEA: Site[] = [
  // ------------------------------------------------------------ Geschichte
  // Vom Steg der Küste hinaus, von Klippe zu Klippe und im Bogen in den Hafen von Heringsholm
  draw('sea_pilot', { place: 'Draußen vor der Küste', w: 172, h: 154, start: 'S', marks: 'A C E', end: 'X', links: 'S=A A=C C=E E=X',
    nodes: { S: ['start', 146, 130, 10], A: ['key', 98, 126, 12], C: ['key', 52, 98, 12], E: ['key', 78, 50, 12.5], X: ['fight', 130, 32, 14] } }),
  // Durch das ganze Pfahldorf, zuletzt über die Hafenmole zu Sönkes Netzhof
  draw('sea_net', { place: 'Im Pfahldorf von Heringsholm', w: 166, h: 158, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E B~K',
    nodes: { S: ['start', 28, 134, 10], A: ['key', 66, 116, 13], B: ['fight', 54, 74, 11], K: ['side', 22, 50, 8.5], C: ['key', 92, 52, 13], D: ['fight', 132, 78, 11], E: ['key', 140, 34, 15] } }),
  // Mit dem Boot an zwei Glockenfelsen vorbei, dann über das Watt hinauf zu Gesches Turm und auf der anderen Seite hinaus
  draw('sea_bells', { place: 'An den Glockenfelsen', w: 174, h: 142, start: 'S', marks: 'A C E', end: 'X', links: 'S=A A=C C-D D-E E-X',
    nodes: { S: ['start', 24, 26, 10], A: ['key', 68, 42, 12], C: ['key', 58, 94, 13], D: ['fight', 96, 114, 11], E: ['key', 138, 102, 16], X: ['fight', 134, 36, 12] } }),
  // Im Priel zwischen den Wracks entlang: Das Boot fährt mit
  draw('sea_keel', { place: 'Zwischen den tausend Planken', w: 176, h: 146, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-D D-E E-X',
    nodes: { S: ['start', 20, 100, 10], A: ['key', 56, 86, 13], B: ['fight', 74, 48, 11], C: ['key', 116, 34, 13], D: ['camp', 150, 64, 9.5], E: ['key', 130, 102, 13], X: ['fight', 86, 120, 15] } }),
  // Aus der Bucht den alten Feuerberg hinauf
  draw('sea_beacon', { place: 'Auf dem Feuerberg', w: 142, h: 174, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-E B~K',
    nodes: { S: ['start', 118, 152, 10], A: ['key', 78, 140, 13], B: ['fight', 42, 116, 11], K: ['side', 18, 148, 8.5], C: ['key', 34, 72, 13], E: ['key', 74, 40, 17] } }),
  // Durch die Wachkette der Flotte bis an die Bordwand der „Morgenstern“
  draw('sea_runa', { place: 'Vor der „Morgenstern“', w: 174, h: 166, start: 'S', marks: '', end: 'X', links: 'S=A A=B B-C C-X',
    nodes: { S: ['start', 150, 142, 10], A: ['fight', 106, 128, 12], B: ['fight', 58, 138, 12], C: ['camp', 30, 100, 9.5], X: ['boss', 70, 56, 18] } }),
  // ------------------------------------------------------------ Freie Aufträge
  // Durch die Brandungshöhlen
  draw('sea_nephews', { place: 'In den Brandungshöhlen', w: 158, h: 158, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-E E-X',
    nodes: { S: ['start', 22, 28, 10], A: ['key', 60, 40, 13], B: ['fight', 86, 74, 11], C: ['key', 52, 104, 13], E: ['key', 92, 132, 13], X: ['fight', 134, 116, 13] } }),
  // Drei kleine Inseln in der Strömung
  draw('sea_bottles', { place: 'Auf den Flascheninseln', w: 160, h: 150, start: 'S', marks: 'A C E', end: 'E', links: 'S=A A=C C=E E~K',
    nodes: { S: ['start', 136, 26, 10], A: ['key', 88, 28, 12], C: ['key', 40, 50, 12], E: ['key', 48, 102, 14], K: ['side', 88, 126, 8.5] } }),
  // Am Schilfgürtel entlang
  draw('sea_dill', { place: 'Im Schilfgürtel', w: 146, h: 172, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-E E-X',
    nodes: { S: ['start', 124, 150, 10], A: ['key', 84, 146, 13], B: ['fight', 46, 124, 11], C: ['key', 52, 82, 13], E: ['key', 90, 62, 13], X: ['fight', 78, 22, 12] } }),
  // Über die trockenen Muschelbänke
  draw('sea_crab', { place: 'Auf den Muschelbänken', w: 162, h: 146, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-C C-D D-E A~K',
    nodes: { S: ['start', 24, 124, 10], A: ['key', 58, 104, 13], K: ['side', 34, 66, 8.5], C: ['key', 100, 118, 13], D: ['fight', 138, 92, 11], E: ['key', 106, 52, 16] } }),
  // Rund um das Kap zur Küste
  draw('sea_families', { place: 'Rund um das Laternenkap', w: 170, h: 142, start: 'S', marks: 'A C E', end: 'X', links: 'S=A A=C C=E E=X',
    nodes: { S: ['start', 22, 66, 10], A: ['key', 58, 30, 12], C: ['key', 106, 28, 12], E: ['key', 146, 62, 12], X: ['fight', 122, 112, 14] } }),
  // Von Licht zu Licht durch dichten Nebel, dann zu Fuß durch die Dünen
  draw('sea_lures', { place: 'Bei den falschen Lichtern', w: 156, h: 176, start: 'S', marks: 'A C E', end: 'X', links: 'S=A A=C C=E E-X',
    nodes: { S: ['start', 60, 152, 10], A: ['key', 26, 114, 12], C: ['key', 34, 62, 12], E: ['key', 80, 42, 13], X: ['fight', 112, 98, 13] } }),
  // Der Bernsteinstrand
  draw('sea_amber', { place: 'Am Bernsteinstrand', w: 170, h: 144, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-E E-X',
    nodes: { S: ['start', 148, 30, 10], A: ['key', 110, 24, 13], B: ['camp', 74, 44, 9.5], C: ['key', 34, 36, 13], E: ['key', 40, 78, 13], X: ['fight', 82, 106, 14] } }),
  // Ein Rundweg um das schwarze Becken in der Mitte des Riffs
  draw('sea_dark', { place: 'Um das schwarze Loch im Riff', w: 152, h: 158, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E E-S',
    nodes: { S: ['start', 84, 132, 10], A: ['key', 42, 126, 12], B: ['fight', 22, 88, 11], C: ['key', 40, 46, 13], D: ['fight', 82, 26, 11], E: ['key', 122, 64, 14] } }),
  // Die Reihe der gestrandeten Holzfrauen
  draw('sea_hearts', { place: 'Bei den Holzfrauen', w: 170, h: 142, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-E B~K',
    nodes: { S: ['start', 24, 74, 10], A: ['key', 52, 40, 13], B: ['fight', 94, 32, 11], K: ['side', 128, 20, 8], C: ['key', 100, 74, 13], E: ['key', 134, 110, 14] } }),
  // ------------------------------------------------------------ Rückwege in ältere Gebiete
  draw('sea_sailmakers', { place: 'Im Hof der Segelmacher', w: 152, h: 154, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-C C-D D-E E-X',
    nodes: { S: ['start', 20, 130, 10], A: ['key', 26, 88, 13], C: ['key', 66, 72, 13], D: ['fight', 102, 92, 11], E: ['key', 128, 56, 13], X: ['fight', 94, 28, 13] } }, 'valtheris'),
  draw('sea_charts', { place: 'In der Kartenkammer der Priester', w: 168, h: 144, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-E B~K',
    nodes: { S: ['start', 146, 122, 10], A: ['fight', 106, 116, 13], B: ['fight', 76, 84, 10], K: ['side', 118, 62, 8], C: ['fight', 34, 72, 13], E: ['fight', 56, 30, 14] } }, 'sanctum'),
];
