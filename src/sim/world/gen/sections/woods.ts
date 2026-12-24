/**
 * Abschnitte: Wälder. Je Auftrag einer (docs/MISSIONEN.md). Koordinaten in Metern, x nach rechts, z nach unten; oben links liegt im Bild hinten.
 * Umland, Raumformen und Räume dazu stehen unter derselben Kennung in gen/regions/woods_places.
 */
import type { Site } from '../sites';
import { section, type Section } from './kit';

const at = (id: string, o: Omit<Section, 'fixed'>): Site => section('woods', id, { ...o, fixed: true });

export const WOODS: Site[] = [
  // ------------------------------------------------------------ Kapitel 1: Geschichte
  at('q_woods_fog', { place: 'Am Nebelgraben', w: 164, h: 158, start: 'S', marks: 'A B E', end: 'E', // Bogen am Waldrand, dann über die Schlucht
    nodes: { S: ['start', 22, 134, 10], A: ['fight', 56, 120, 12], G: ['side', 34, 88, 8], F: ['fight', 90, 136, 11], B: ['fight', 98, 98, 12], D: ['fight', 136, 76, 11], C: ['camp', 143, 112, 8], H: ['fight', 146, 40, 10], E: ['key', 112, 24, 13] },
    links: 'S-A A-F F-B B-D D-H H-E A~G D~C' }),
  at('q_woods_cutters', { place: 'Im großen Kahlschlag', w: 162, h: 136, start: 'S', marks: 'B C E', end: 'F', // Hufeisen um den letzten Rest Wald
    nodes: { S: ['start', 22, 30, 10], A: ['fight', 60, 38, 13], B: ['fight', 98, 28, 13], C: ['fight', 134, 56, 14], D: ['side', 144, 98, 8], G: ['camp', 100, 78, 8], E: ['key', 104, 108, 14], H: ['fight', 64, 112, 11], F: ['fight', 28, 92, 12] },
    links: 'S-A A-B B-C C-E E-H H-F C~D D~E C~G' }),
  at('q_woods_hunter', { place: 'Im Rabenhorst', w: 156, h: 162, start: 'S', marks: 'B D E', end: 'E', // Blitz aus engen Gräben
    nodes: { S: ['start', 22, 22, 9], A: ['fight', 60, 28, 11], B: ['fight', 38, 66, 12], C: ['fight', 82, 74, 11], H: ['side', 118, 56, 8], D: ['fight', 58, 112, 12], G: ['camp', 24, 134, 8], F: ['fight', 84, 142, 10], E: ['key', 128, 126, 14] },
    links: 'S-A A-B B-C C-D D-F F-E C~H D~G' }),
  at('q_woods_thorns', { place: 'In der Dornenhecke', w: 160, h: 158, start: 'S', marks: 'A C D', end: 'E', // Schnecke nach innen, am Schluss gerade hinaus
    nodes: { S: ['start', 24, 104, 9], A: ['key', 58, 132, 12], B: ['fight', 104, 128, 11], C: ['key', 134, 90, 12], G: ['camp', 140, 48, 8], F: ['fight', 100, 48, 11], D: ['key', 82, 84, 12], E: ['fight', 34, 48, 11] },
    links: 'S-A A-B B-C C-F F-D D-E C~G' }),
  at('q_woods_stag', { place: 'Auf der Geweihlichtung', w: 158, h: 158, start: 'S', marks: '', end: 'X', // ein Stamm, zwei Geweihstangen
    nodes: { S: ['start', 134, 134, 10], A: ['fight', 106, 106, 12], L: ['fight', 62, 110, 11], R: ['fight', 110, 62, 11], P: ['camp', 38, 138, 8], Q: ['side', 138, 38, 8], M: ['fight', 26, 84, 10], N: ['fight', 84, 26, 10], X: ['boss', 48, 48, 17] },
    links: 'S-A A-L A-R L-M R-N M-X N-X L~P R~Q' }),
  // ------------------------------------------------------------ Kapitel 1: freie Aufträge
  at('q_woods_letters', { place: 'Im Kiesbett des Totenbachs', w: 172, h: 124, start: 'S', marks: 'A C D', end: 'D',
    nodes: { S: ['start', 20, 98, 9], A: ['fight', 48, 66, 12], B: ['fight', 84, 90, 11], G: ['side', 92, 48, 8], C: ['fight', 122, 78, 12], E: ['fight', 154, 60, 10], D: ['key', 128, 26, 13] },
    links: 'S-A A-B B-C C-E E-D B~G' }),
  at('q_woods_herbs', { place: 'Im alten Klostergarten', w: 150, h: 128, start: 'S', marks: 'A C D', end: 'E', // Kreuzgang: hinunter, unten herum, drüben wieder hinauf
    nodes: { S: ['start', 22, 24, 9], A: ['fight', 60, 24, 12], B: ['fight', 60, 66, 11], C: ['fight', 60, 104, 12], G: ['side', 24, 84, 8], D: ['fight', 104, 104, 12], E: ['fight', 104, 62, 10] },
    links: 'S-A A-B B-C C-D D-E B~G' }),
  at('q_woods_wagon', { place: 'An der Furt', w: 166, h: 136, start: 'S', marks: 'A B C', end: 'E',
    nodes: { S: ['start', 22, 110, 9], A: ['fight', 34, 70, 12], B: ['fight', 80, 56, 12], F: ['side', 78, 96, 8], C: ['key', 122, 36, 13], H: ['fight', 146, 68, 10], E: ['fight', 134, 106, 12] },
    links: 'S-A A-B B-C C-H H-E B~F' }),
  at('q_woods_flour', { place: 'An der Mühle am Totenbach', w: 168, h: 126, start: 'S', marks: 'A B C', end: 'D',
    nodes: { S: ['start', 20, 28, 9], A: ['fight', 54, 42, 12], B: ['fight', 90, 72, 12], G: ['side', 58, 86, 8], C: ['fight', 122, 40, 13], D: ['fight', 144, 80, 13] },
    links: 'S-A A-B B-C C-D B~G' }),
  at('q_woods_scouts', { place: 'Auf dem alten Grenzwall', w: 168, h: 168, start: 'S', marks: 'A B D', end: 'E',
    nodes: { S: ['start', 20, 146, 9], A: ['fight', 48, 120, 11], B: ['fight', 78, 96, 11], C: ['fight', 102, 71, 10], D: ['key', 126, 46, 12], E: ['fight', 148, 20, 10] },
    links: 'S-A A-B B-C C-D D-E' }),
  at('q_woods_graves', { place: 'Auf dem Friedhof am Hang', w: 134, h: 152, start: 'S', marks: 'A C D', end: 'D',
    nodes: { S: ['start', 112, 130, 9], A: ['fight', 72, 126, 12], B: ['fight', 34, 106, 11], C: ['fight', 78, 84, 12], G: ['camp', 114, 74, 8], D: ['key', 52, 40, 15] },
    links: 'S-A A-B B-C C-D C~G' }),
  at('q_woods_roots', { place: 'An der kranken Quelle', w: 138, h: 170, start: 'S', marks: 'A C D', end: 'E',
    nodes: { S: ['start', 46, 148, 9], A: ['key', 84, 134, 12], B: ['fight', 52, 112, 10], C: ['key', 86, 90, 12], G: ['side', 120, 70, 8], H: ['fight', 52, 70, 10], D: ['key', 86, 50, 12], E: ['fight', 54, 28, 11] },
    links: 'S-A A-B B-C C-H H-D D-E C~G' }),
  at('q_woods_greymaw', { place: 'Auf den Winterweiden', w: 168, h: 156, start: 'S', marks: 'B C D', end: 'D',
    nodes: { S: ['start', 20, 46, 9], A: ['fight', 56, 32, 13], B: ['fight', 98, 42, 13], G: ['side', 140, 32, 8], C: ['fight', 92, 88, 14], F: ['camp', 52, 94, 8], E: ['fight', 100, 130, 11], D: ['key', 144, 110, 15] },
    links: 'S-A A-B B-C C-E E-D B~G C~F' }),
  at('q_woods_piper', { place: 'Im Moor mit den Stegen', w: 152, h: 142, start: 'S', marks: 'B C E', end: 'E',
    nodes: { S: ['start', 22, 118, 9], A: ['fight', 54, 90, 10], B: ['fight', 38, 50, 11], C: ['fight', 78, 26, 11], G: ['side', 124, 28, 8], D: ['fight', 106, 62, 10], E: ['key', 104, 108, 13] },
    links: 'S-A A-B B-C C-D D-E C~G' }),
  // ------------------------------------------------------------ Kapitel 2: zurück in die Wälder
  at('q_valtheris_carpenters', { place: 'Am Floßplatz', w: 164, h: 146, start: 'S', marks: 'A B C', end: 'E',
    nodes: { S: ['start', 22, 26, 9], A: ['fight', 56, 46, 12], B: ['fight', 62, 90, 12], F: ['side', 28, 118, 8], C: ['key', 106, 104, 13], E: ['fight', 140, 70, 12] },
    links: 'S-A A-B B-C C-E B~F' }),
  at('q_valtheris_honey', { place: 'Im Obsthof des Imkers', w: 128, h: 138, start: 'S', marks: 'A C D', end: 'D',
    nodes: { S: ['start', 22, 112, 9], A: ['fight', 60, 112, 12], B: ['fight', 100, 112, 10], C: ['fight', 100, 70, 12], G: ['side', 26, 72, 8], F: ['fight', 60, 70, 10], D: ['key', 60, 28, 13] },
    links: 'S-A A-B B-C C-F F-D F~G' }),
  at('q_valtheris_ambush', { place: 'An der Straße der Neuen', w: 162, h: 136, start: 'S', marks: 'A C D', end: 'E',
    nodes: { S: ['start', 20, 26, 9], A: ['key', 60, 26, 12], B: ['fight', 106, 30, 11], G: ['side', 142, 42, 8], C: ['key', 78, 68, 12], D: ['key', 48, 106, 12], E: ['fight', 100, 112, 12] },
    links: 'S-A A-B B-C C-D D-E B~G' }),
  at('q_valtheris_post', { place: 'Am Rand der Klamm', w: 162, h: 148, start: 'S', marks: 'A C D', end: 'D',
    nodes: { S: ['start', 22, 76, 9], A: ['fight', 46, 36, 12], B: ['fight', 92, 24, 10], C: ['fight', 136, 52, 12], G: ['side', 146, 94, 8], D: ['key', 114, 108, 13] },
    links: 'S-A A-B B-C C-D C~G' }),
  at('q_valtheris_poacher', { place: 'In den Wolfshöhlen', w: 138, h: 144, start: 'S', marks: 'A C D', end: 'D',
    nodes: { S: ['start', 116, 22, 9], A: ['fight', 80, 34, 11], B: ['fight', 40, 48, 10], E: ['fight', 26, 86, 10], C: ['fight', 66, 84, 12], G: ['side', 108, 70, 8], D: ['key', 96, 116, 14] },
    links: 'S-A A-B B-E E-C C-D C~G' }),
  // ------------------------------------------------------------ Kapitel 3 bis 5
  at('q_sanctum_resin', { place: 'Im hohlen Riesen', w: 144, h: 138, start: 'S', marks: 'A C D', end: 'D',
    nodes: { S: ['start', 50, 116, 9], A: ['fight', 24, 82, 11], B: ['fight', 38, 40, 10], C: ['fight', 78, 24, 11], E: ['fight', 114, 50, 11], F: ['side', 118, 96, 8], D: ['key', 74, 74, 13] },
    links: 'S-A A-B B-C C-E E-D E~F' }),
  at('q_sanctum_mushrooms', { place: 'Im Pilzgrund', w: 152, h: 142, start: 'S', marks: 'A C D', end: 'E',
    nodes: { S: ['start', 128, 22, 9], A: ['fight', 92, 34, 12], B: ['fight', 54, 28, 10], C: ['fight', 32, 66, 12], G: ['camp', 26, 106, 8], D: ['key', 74, 84, 13], E: ['fight', 116, 104, 12] },
    links: 'S-A A-B B-C C-D D-E C~G' }),
  at('q_ash_colliers', { place: 'Auf dem Köhlerplatz', w: 168, h: 126, start: 'S', marks: 'A B C', end: 'E',
    nodes: { S: ['start', 20, 100, 9], A: ['fight', 46, 60, 13], B: ['fight', 82, 94, 13], G: ['side', 88, 40, 8], C: ['key', 120, 56, 13], E: ['fight', 146, 94, 12] },
    links: 'S-A A-B B-C C-E A~G' }),
  at('q_cit_forest', { place: 'Wo der Wald zerbricht', w: 152, h: 146, start: 'S', marks: 'A C D', end: 'E',
    nodes: { S: ['start', 22, 24, 9], A: ['key', 58, 46, 12], B: ['fight', 102, 32, 11], G: ['side', 130, 58, 8], C: ['key', 98, 78, 12], D: ['key', 54, 96, 12], E: ['fight', 92, 124, 11] },
    links: 'S-A A-B B-C C-D D-E B~G' }),
  // ------------------------------------------------------------ Nach dem Ende: Rückweg der Frostkrone
  at('q_frost_resin', { place: 'Im Windbruch am Harzhang', w: 142, h: 128, start: 'S', marks: 'A C D', end: 'D', // den Hang hinauf und oben im Bogen zurück
    nodes: { S: ['start', 26, 60, 9], A: ['fight', 48, 92, 12], B: ['fight', 84, 100, 11], G: ['side', 118, 110, 8], C: ['key', 114, 74, 13], E: ['fight', 100, 36, 10], D: ['key', 62, 38, 14] },
    links: 'S-A A-B B-C C-E E-D B~G' }),
];
