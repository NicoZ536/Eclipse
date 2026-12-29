/**
 * Abschnitte der Zitadelle. Je Auftrag einer (docs/MISSIONEN.md): eigener Ort, eigener Umriss, eigenes Wahrzeichen.
 * Koordinaten in Metern, links und oben liegt im Bild hinten. Kein Abschnitt wird gespiegelt oder gedreht, damit Tore, Altäre und Bühnen hinten im Bild stehen.
 * Was in den Räumen steht: gen/regions/citadel_*.ts, dort unter derselben Kennung und demselben Raumzeichen.
 */
import type { Site } from '../sites';
import { section, type Section } from './kit';

/** Rechtwinklig gebaute Orte laufen gerade auf Achse, zerbrochene liegen etwas unregelmäßig. */
const draw = (id: string, o: Omit<Section, 'fixed'>, built = false): Site => { const s = section('citadel', `q_${id}`, { ...o, fixed: true }); s.layout!.east = true; if (built) s.layout!.route = 'ortho'; return s; };

export const CITADEL: Site[] = [
  // ------------------------------------------------------------ Geschichte
  // Ummauerter Hof, der Weg pendelt zwischen den Schlosstürmen auf das große Tor zu
  draw('cit_gate', { place: 'Im Torhof der drei Schlösser', w: 110, h: 176, start: 'S', marks: 'A C X', end: 'X', links: 'S-A A-B B-C C-D D-X',
    nodes: { S: ['start', 54, 156, 10], A: ['key', 29, 128, 13], B: ['side', 55, 108, 8.5], C: ['key', 81, 90, 13], D: ['fight', 54, 72, 11], X: ['key', 54, 34, 15] } }),
  // Drei Lesesäle in einer Reihe, dann über Eck in den Kuppelsaal
  draw('cit_diary', { place: 'In der Bibliothek der Sonnenhüter', w: 160, h: 142, start: 'S', marks: 'A B D', end: 'E', links: 'S-F F-A A-B B-D D-E',
    nodes: { S: ['start', 22, 36, 9], F: ['fight', 54, 36, 11], A: ['key', 91, 36, 13], B: ['key', 130, 36, 13], D: ['key', 130, 74, 14], E: ['side', 130, 112, 9] } }, true),
  // Fünf Plattformen im Bogen um die angekettete Sonne
  draw('cit_master', { place: 'Auf den Kettenbrücken', w: 168, h: 150, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E',
    nodes: { S: ['start', 21, 126, 9], A: ['key', 30, 89, 13], B: ['fight', 56, 60, 12], C: ['key', 94, 46, 13], D: ['fight', 128, 63, 10], E: ['key', 142, 101, 15] } }),
  // Rechteckige Spirale: außen herum, dann hinein zum Schacht
  draw('cit_tower', { place: 'Im Nordturm', w: 154, h: 150, start: 'S', marks: 'B D F', end: 'E', links: 'S-A A-B B-C C-D D-F F-G G-E',
    nodes: { S: ['start', 22, 124, 9], A: ['fight', 56, 124, 11], B: ['key', 93, 124, 13], C: ['side', 128, 124, 9], D: ['key', 128, 86, 13], F: ['key', 128, 46, 13], G: ['fight', 90, 46, 11], E: ['fight', 78, 82, 14] } }, true),
  // Der Umriss ist selbst ein Anker: Schaft, Krone, zwei Arme
  draw('cit_anchors', { place: 'Auf der Ankerplattform', w: 156, h: 158, start: 'S', marks: 'A C D', end: 'E', links: 'S-A A-B B-C C-D D-E C~L',
    nodes: { S: ['start', 66, 22, 10], A: ['key', 66, 58, 13], B: ['fight', 66, 94, 11], C: ['key', 70, 128, 14], D: ['key', 107, 116, 13], E: ['fight', 134, 88, 11], L: ['side', 33, 114, 9] } }),
  // Eine Schlangenlinie durch den zerbrochenen Stern, am Ende das Auge
  draw('cit_heart', { place: 'Der Weg zum Herzen', w: 152, h: 176, start: 'S', marks: '', end: 'X', links: 'S-A A-B B-C C-D D-X',
    nodes: { S: ['start', 26, 152, 10], A: ['fight', 61, 146, 12], B: ['fight', 97, 132, 12], C: ['camp', 122, 104, 9], D: ['fight', 105, 71, 11], X: ['boss', 62, 58, 17] } }),
  // ------------------------------------------------------------ Freie Aufträge
  // Rechteckwelle aus Glashäusern
  draw('cit_seeds', { place: 'In den Gewächshäusern', w: 130, h: 116, start: 'S', marks: 'A B D', end: 'E', links: 'S-A A-B B-C C-D D-E',
    nodes: { S: ['start', 26, 80, 9], A: ['key', 26, 40, 13], B: ['key', 64, 40, 13], C: ['fight', 64, 78, 11], D: ['key', 102, 78, 13], E: ['fight', 102, 39, 12] } }, true),
  // Kettenglieder, die schräg über den Abgrund hängen
  draw('cit_iron', { place: 'Auf der gerissenen Kette', w: 160, h: 156, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-E',
    nodes: { S: ['start', 23, 24, 9], A: ['key', 49, 49, 13], B: ['fight', 78, 72, 13], C: ['key', 105, 99, 13], E: ['key', 134, 126, 14] } }),
  // Zifferblatt: am Rand die Stunden, der Zeiger führt in die Mitte
  draw('cit_clocks', { place: 'In der Uhrwerkhalle', w: 148, h: 146, start: 'S', marks: 'A C X', end: 'X', links: 'S-A A-B B-C C-D D-X',
    nodes: { S: ['start', 62, 28, 9], A: ['key', 99, 35, 13], B: ['side', 119, 67, 9], C: ['key', 109, 103, 13], D: ['fight', 74, 119, 12], X: ['key', 74, 74, 14] } }),
  // Stufe um Stufe hinab
  draw('cit_heralds', { place: 'Auf der Kerkertreppe', w: 164, h: 134, start: 'S', marks: 'A C D', end: 'E', links: 'S-A A-B B-C C-D D-E',
    nodes: { S: ['start', 142, 25, 9], A: ['key', 105, 25, 13], B: ['fight', 68, 25, 11], C: ['key', 68, 64, 13], D: ['key', 68, 103, 13], E: ['fight', 28, 103, 11] } }, true),
  // Hufeisen um den großen Festsaal
  draw('cit_band', { place: 'Im Festsaal', w: 134, h: 130, start: 'S', marks: 'A B C', end: 'E', links: 'S-A A-B B-C C-E',
    nodes: { S: ['start', 25, 25, 9], A: ['key', 27, 63, 12], B: ['key', 66, 94, 17], C: ['key', 105, 63, 12], E: ['fight', 105, 25, 11] } }),
  // Sägezahn aus spitzen Bastionen an der Außenmauer
  draw('cit_beacon', { place: 'Auf den Außenbastionen', w: 168, h: 122, start: 'S', marks: 'A C X', end: 'X', links: 'S-A A-B B-C C-X',
    nodes: { S: ['start', 22, 52, 9], A: ['key', 49, 80, 13], B: ['side', 78, 53, 10], C: ['key', 107, 81, 13], X: ['key', 138, 52, 15] } }),
  // Rechteckiger Umgang um einen versunkenen Garten; der Rundweg schließt sich
  draw('cit_dark', { place: 'Im zerbrochenen Kreuzgang', w: 138, h: 136, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E E~F F~S',
    nodes: { S: ['start', 68, 110, 9], A: ['key', 29, 107, 12], B: ['side', 29, 69, 8.5], C: ['key', 29, 31, 12], D: ['fight', 68, 31, 10], E: ['key', 107, 31, 13], F: ['side', 107, 72, 8.5] } }, true),
  // Ein Blitz aus Spalten im Fels
  draw('cit_crystals', { place: 'In der Kristallgrotte', w: 124, h: 172, start: 'S', marks: 'A C D', end: 'E', sway: 1.4, links: 'S-A A-B B-C C-D D-E',
    nodes: { S: ['start', 96, 21, 9], A: ['key', 72, 51, 13], B: ['side', 42, 74, 9], C: ['key', 78, 88, 13], D: ['key', 55, 120, 13], E: ['fight', 28, 146, 11] } }),
  // Waben: Räume dicht an dicht um den großen Kessel
  draw('cit_poison', { place: 'Im Sudhaus der Akolythen', w: 134, h: 136, start: 'S', marks: 'A C D', end: 'E', links: 'S-A A-B B-C C-D D-E',
    nodes: { S: ['start', 27, 108, 10], A: ['key', 27, 76, 13], B: ['side', 54, 60, 11], C: ['key', 82, 76, 13], D: ['key', 109, 60, 13], E: ['fight', 109, 28, 11] } }),
  // Grundriss einer Kirche: Schiff, Querhaus, Chor
  draw('cit_altars', { place: 'In der Nachtkapelle', w: 166, h: 142, start: 'S', marks: 'A C D', end: 'E', links: 'S-A A-B B-C C-D D-E B~F',
    nodes: { S: ['start', 22, 68, 9], A: ['key', 57, 68, 13], B: ['fight', 95, 68, 12], C: ['key', 95, 30, 12], D: ['key', 135, 62, 14], E: ['fight', 135, 102, 11], F: ['side', 95, 108, 9] } }),
  // Eine Achse, auf der jeder Platz breiter ist als der vorige
  draw('cit_knight', { place: 'Auf dem Turnierplatz', w: 118, h: 172, start: 'S', marks: 'A B X', end: 'X', links: 'S-A A-B B-C C-X',
    nodes: { S: ['start', 31, 152, 8], A: ['key', 59, 138, 12], B: ['key', 59, 101, 13], C: ['side', 59, 71, 8.5], X: ['key', 59, 34, 17] } }),
  // Halbe Ringe, die sich um die Kanzel in der Ecke legen
  draw('cit_preacher', { place: 'Im Rund der Zuhörer', w: 152, h: 142, start: 'S', marks: 'A C X', end: 'X', links: 'S-A A-B B-C C-X',
    nodes: { S: ['start', 128, 118, 9], A: ['key', 121, 80, 13], B: ['fight', 87, 94, 12], C: ['key', 79, 55, 13], X: ['key', 38, 38, 15] } }),
  // Kleine Dächer, kreuz und quer mit Planken verbunden
  draw('cit_prowler', { place: 'Über den Dächern', w: 140, h: 130, start: 'S', marks: 'B D X', end: 'X', links: 'S-A A-B B-C C-D D-E E-X',
    nodes: { S: ['start', 23, 96, 8], A: ['fight', 53, 76, 11], B: ['key', 33, 43, 12], C: ['side', 67, 27, 8.5], D: ['key', 97, 50, 12], E: ['side', 79, 82, 8.5], X: ['key', 111, 102, 14] } }),
  // Eine einzige lange Galerie über stillem Wasser
  draw('cit_lanterns', { place: 'Im Laternengang', w: 170, h: 96, start: 'S', marks: 'A C X', end: 'X', links: 'S-A A-B B-C C-X',
    nodes: { S: ['start', 17, 48, 8], A: ['key', 49, 48, 12], B: ['side', 81, 48, 9], C: ['key', 113, 48, 12], X: ['key', 148, 48, 14] } }, true),
  // ------------------------------------------------------------ Freie Aufträge, zweite Reihe
  // Kamm: ein langer Flur aus Schlafsälen, nach rechts zwei Zähne
  draw('cit_blankets', { place: 'In den Schlafsälen der Wache', w: 112, h: 176, start: 'S', marks: 'A B C', end: 'E', links: 'S-A A-B B-C C-E A~L C~M',
    nodes: { S: ['start', 72, 158, 9], A: ['key', 38, 140, 13], B: ['key', 38, 102, 13], C: ['key', 38, 62, 13], E: ['fight', 38, 24, 12], L: ['side', 80, 118, 8.5], M: ['side', 80, 62, 8.5] } }),
  // Gabel: erst der Stiel, dann zwei Zinken, an der oberen steht der Backofen
  draw('cit_bread', { place: 'In der Schlossküche', w: 176, h: 114, start: 'S', marks: 'A B X', end: 'X', links: 'S-A A-F F-B B-X F~L L~M',
    nodes: { S: ['start', 17, 57, 9], A: ['key', 52, 57, 13], F: ['camp', 88, 57, 9], B: ['key', 116, 30, 12], X: ['key', 154, 30, 15], L: ['side', 116, 84, 9], M: ['side', 150, 88, 8.5] } }),
  // Schlüssel: der Schaft führt in den Ring um das große Gewölbe
  draw('cit_treasure', { place: 'In der Schatzkammer', w: 122, h: 176, start: 'S', marks: 'A C D', end: 'E', links: 'S-A A-B B-C C-D D-E A~R',
    nodes: { S: ['start', 60, 160, 9], A: ['key', 60, 122, 13], B: ['side', 29, 94, 9], C: ['key', 26, 54, 13], D: ['key', 62, 28, 13], E: ['fight', 96, 54, 12], R: ['side', 94, 96, 8.5] } }),
  // Herz: von der Spitze links herum über beide Bögen, rechts unten bleibt es offen
  draw('cit_bride', { place: 'Im Irrgarten der Sonnenhüter', w: 148, h: 138, start: 'S', marks: 'A C D', end: 'E', links: 'S-A A-B B-C C-M M-D D-E',
    nodes: { S: ['start', 74, 122, 9], A: ['key', 42, 100, 12], B: ['side', 21, 66, 9], C: ['key', 40, 33, 12], M: ['camp', 74, 48, 10], D: ['key', 108, 33, 12], E: ['fight', 124, 74, 12] } }),
  // Sieben Räume wie die sieben Sterne des Großen Wagens
  draw('cit_telescope', { place: 'In der Sternwarte', w: 174, h: 112, start: 'S', marks: 'A B D', end: 'E', links: 'S-A A-F F-B B-C C-D D-E',
    nodes: { S: ['start', 17, 34, 9], A: ['key', 49, 24, 12], F: ['camp', 82, 34, 9], B: ['key', 112, 46, 12], C: ['side', 110, 86, 9], D: ['key', 148, 90, 12], E: ['fight', 154, 46, 12] } }),
  // Hantel: zwei Klumpen aus Höhlen, dazwischen ein schmaler Gang im Eis
  draw('cit_novices', { place: 'Im Eiskeller', w: 172, h: 112, start: 'S', marks: 'A B C', end: 'E', links: 'S-A A-F F-B B-C C-E S~L',
    nodes: { S: ['start', 22, 92, 9], A: ['key', 28, 52, 14], F: ['camp', 66, 42, 9], B: ['key', 104, 48, 13], C: ['key', 142, 30, 13], E: ['fight', 146, 74, 13], L: ['side', 60, 84, 9] } }),
  // Haken: schräg hinauf durch die Hinterbühne, dann hinunter auf die große Bühne
  draw('cit_puppets', { place: 'Im alten Schlosstheater', w: 146, h: 124, start: 'S', marks: 'A C X', end: 'X', links: 'S-A A-B B-C C-X A~R',
    nodes: { S: ['start', 15, 104, 8], A: ['key', 38, 72, 13], B: ['camp', 62, 42, 9], C: ['key', 98, 32, 13], X: ['key', 116, 84, 18], R: ['side', 74, 90, 8.5] } }),
  // Zwei: oben hinüber, schräg herunter, unten wieder zurück
  draw('cit_mirrors', { place: 'Im Spiegelsaal', w: 126, h: 146, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E C~L',
    nodes: { S: ['start', 20, 24, 9], A: ['key', 58, 24, 13], B: ['camp', 98, 34, 9.5], C: ['key', 88, 74, 13], D: ['side', 46, 78, 9], E: ['key', 38, 118, 16], L: ['side', 104, 112, 8.5] } }),
];
