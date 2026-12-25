/** Abschnitte: Aschelande. Je Auftrag einer (docs/MISSIONEN.md). Gelände, Wege und Räume dazu: gen/regions/ashlands_look*.ts. Kleines x und z liegt hinten im Bild. */
import { section, type Section } from './kit';
import type { Site } from '../sites';

/** Nichts wird gespiegelt: Hohes soll hinten im Bild stehen bleiben, wo es gezeichnet ist. */
const at = (id: string, o: Omit<Section, 'fixed'>): Site => section('ashlands', `q_${id}`, { ...o, fixed: true });

export const ASHLANDS: Site[] = [
  // ------------------------------------------------------------ Geschichte
  /** Lange Zollstraße zwischen zwei Mauern, dann um die Ecke durchs Tor */
  at('ash_couriers', { place: 'Vor dem alten Zolltor', w: 170, h: 136, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-D D-E E-X B~K',
    nodes: { S: ['start', 20, 40, 10], A: ['key', 54, 34, 12], B: ['fight', 88, 38, 11], K: ['side', 86, 72, 8.5], C: ['key', 122, 32, 13], D: ['fight', 146, 62, 11], E: ['key', 132, 98, 13], X: ['fight', 96, 112, 12] } }),
  /** Hufeisen um das Haus: Allee, Vorhof, Küche, Kinderzimmer, Rodelhang */
  at('ash_sled', { place: 'Im Garten von Karhaz’ altem Haus', w: 150, h: 156, start: 'S', marks: 'B D E', end: 'X', links: 'S-A A-B B-D D-E E-X B~C C~D',
    nodes: { S: ['start', 20, 128, 10], A: ['fight', 54, 134, 11], B: ['key', 90, 126, 13], C: ['side', 124, 122, 8.5], D: ['key', 118, 86, 12], E: ['key', 112, 46, 13], X: ['fight', 66, 38, 14] } }),
  /** Drei Hallen, jede eine Stufe tiefer im Werk */
  at('ash_smith', { place: 'In der Schmiede hinter dem Krater', w: 164, h: 158, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E B~K',
    nodes: { S: ['start', 18, 138, 10], A: ['key', 58, 134, 13], B: ['fight', 64, 96, 10], K: ['side', 28, 92, 8.5], C: ['key', 104, 90, 14], D: ['fight', 108, 52, 10], E: ['key', 144, 30, 14] } }),
  /** Räume wie Kettenglieder über dem Abgrund */
  at('ash_links', { place: 'Am Ende der Sonnenkette', w: 176, h: 122, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-D D-E E-X',
    nodes: { S: ['start', 18, 26, 10], A: ['key', 48, 46, 12], B: ['fight', 76, 28, 11], C: ['key', 104, 54, 12.5], D: ['fight', 100, 90, 11], E: ['key', 134, 104, 12.5], X: ['fight', 158, 74, 12] } }),
  /** Sichel um den Lavasee */
  at('ash_fires', { place: 'Auf dem Feuerring am Krater', w: 170, h: 134, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E',
    nodes: { S: ['start', 20, 116, 10], A: ['key', 24, 74, 13], B: ['fight', 48, 40, 11], C: ['key', 88, 26, 13], D: ['camp', 126, 42, 11], E: ['key', 146, 80, 14] } }),
  /** Gerader Damm über den Lavasee auf den Krater zu */
  at('ash_karhaz', { place: 'Auf dem Damm zum Krater', w: 172, h: 164, start: 'S', marks: '', end: 'X', links: 'S-A A-B B-C C-X A~K',
    nodes: { S: ['start', 152, 146, 10], A: ['fight', 126, 124, 12], K: ['camp', 126, 88, 8.5], B: ['fight', 98, 104, 12], C: ['fight', 74, 78, 12], X: ['boss', 42, 42, 17] } }),
  // ------------------------------------------------------------ Freie Aufträge
  /** Verschüttete Straße mit rechten Knicken */
  at('ash_wells', { place: 'An der verschütteten Brunnenstraße', w: 172, h: 122, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E B~K',
    nodes: { S: ['start', 18, 100, 10], A: ['key', 54, 98, 12], B: ['fight', 58, 62, 11], K: ['side', 26, 56, 8.5], C: ['key', 94, 58, 12], D: ['fight', 130, 62, 11], E: ['key', 134, 26, 13] } }),
  /** Enger Riss in Blitzform */
  at('ash_glass', { place: 'In der Glasschlucht', w: 128, h: 172, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E',
    nodes: { S: ['start', 98, 152, 9], A: ['key', 58, 140, 11], B: ['fight', 78, 104, 9], C: ['key', 38, 88, 11], D: ['fight', 66, 54, 9], E: ['key', 26, 30, 12] } }),
  /** Im Bogen hinaus auf die Felsnase */
  at('ash_signal', { place: 'Auf dem Feuerfelsen', w: 150, h: 124, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-E A~K',
    nodes: { S: ['start', 128, 26, 10], A: ['key', 90, 28, 12], K: ['side', 92, 62, 8.5], B: ['fight', 50, 28, 11], C: ['key', 30, 62, 12], E: ['key', 56, 98, 15] } }),
  /** Schnurgerade Erzbahn */
  at('ash_pay', { place: 'An der alten Erzbahn', w: 176, h: 126, start: 'S', marks: 'A B D', end: 'X', links: 'S-A A-B B-C C-D D-X',
    nodes: { S: ['start', 18, 106, 10], A: ['key', 48, 90, 12], B: ['key', 77, 74, 12], C: ['fight', 104, 60, 9], D: ['key', 131, 45, 12], X: ['fight', 158, 24, 13] } }),
  /** Hütten um den runden Dorfplatz */
  at('ash_glaziers', { place: 'Im Glasbläserdorf', w: 142, h: 146, start: 'S', marks: 'A C D', end: 'X', links: 'S-A A-B B-C C-D D-X B~K',
    nodes: { S: ['start', 122, 124, 10], A: ['key', 86, 124, 12], B: ['fight', 74, 86, 16], K: ['side', 112, 80, 8.5], C: ['key', 34, 94, 12], D: ['key', 34, 54, 12], X: ['fight', 68, 28, 12] } }),
  /** Felder in Kehren, wie gepflügt */
  at('ash_siblings', { place: 'Auf dem alten Bauernhof', w: 156, h: 132, start: 'S', marks: 'A C D', end: 'X', links: 'S-A A-B B-C C-D D-X',
    nodes: { S: ['start', 20, 24, 10], A: ['key', 60, 26, 15], B: ['fight', 104, 28, 15], C: ['key', 124, 68, 13], D: ['key', 84, 74, 15], X: ['fight', 44, 98, 14] } }),
  /** Drei breite Terrassen am Berg */
  at('ash_blessing', { place: 'Auf dem Urnenberg', w: 128, h: 168, start: 'S', marks: 'A C D', end: 'X', links: 'S-A A-B B-C C-D D-X',
    nodes: { S: ['start', 104, 148, 10], A: ['key', 66, 136, 14], B: ['fight', 26, 122, 11], C: ['key', 58, 92, 14], D: ['key', 96, 62, 14], X: ['fight', 62, 32, 13] } }),
  /** Enger Ring um den Schlund */
  at('ash_dark', { place: 'Rund um den Ascheschlund', w: 160, h: 112, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E E-S',
    nodes: { S: ['start', 78, 92, 10], A: ['key', 32, 82, 12], B: ['camp', 44, 42, 11], C: ['key', 88, 24, 12], D: ['fight', 130, 40, 11], E: ['key', 122, 82, 12] } }),
  /** Kasernenhöfe im U */
  at('ash_arsenal', { place: 'In Karhaz’ Kaserne', w: 152, h: 128, start: 'S', marks: 'A C D', end: 'X', links: 'S-A A-B B-C C-D D-X B~K',
    nodes: { S: ['start', 22, 18, 10], A: ['key', 24, 54, 13], B: ['fight', 36, 96, 15], K: ['side', 72, 72, 8.5], C: ['key', 78, 104, 13], D: ['key', 118, 98, 14], X: ['fight', 122, 58, 12] } }),
  /** Runde Kraterblasen, die Schlucht vor der letzten */
  at('ash_vents', { place: 'Zwischen den Ascheschloten', w: 164, h: 120, start: 'S', marks: 'A C D', end: 'X', links: 'S-A A-B B-C C-D D-X A~K',
    nodes: { S: ['start', 20, 58, 10], A: ['key', 54, 78, 13], K: ['side', 48, 40, 8.5], B: ['fight', 84, 94, 10], C: ['key', 106, 66, 13], D: ['key', 84, 32, 13], X: ['fight', 134, 24, 13] } }),
  /** Gewundene Höhle */
  at('ash_urns', { place: 'In der Urnenhöhle', w: 134, h: 132, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-D D-E E-X',
    nodes: { S: ['start', 114, 112, 9], A: ['key', 78, 112, 11], B: ['fight', 48, 96, 9], C: ['key', 74, 72, 11], D: ['fight', 108, 62, 9], E: ['key', 88, 30, 11], X: ['fight', 48, 32, 12] } }),
  /** Breite Schlucht in Wellen */
  at('ash_tusk', { place: 'In der Knochenschlucht', w: 174, h: 104, start: 'S', marks: 'A C D', end: 'D', links: 'S-A A-B B-C C-D',
    nodes: { S: ['start', 18, 44, 10], A: ['key', 52, 72, 15], B: ['fight', 84, 38, 12], C: ['key', 118, 66, 15], D: ['key', 150, 32, 15] } }),
  /** Inseln im Glutfluss */
  at('ash_caller', { place: 'Auf den Glutinseln', w: 160, h: 126, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E',
    nodes: { S: ['start', 20, 22, 9], A: ['key', 28, 62, 11], B: ['fight', 54, 92, 9], C: ['key', 88, 70, 12], D: ['camp', 106, 36, 9], E: ['key', 140, 50, 13] } }),
  /** Eckige Schnecke in die Grube */
  at('ash_giant', { place: 'Im alten Erztagebau', w: 142, h: 142, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E',
    nodes: { S: ['start', 20, 76, 10], A: ['key', 24, 32, 13], B: ['fight', 66, 24, 11], C: ['key', 110, 32, 13], D: ['camp', 114, 74, 11], E: ['key', 72, 80, 16] } }),
  /** Rechtwinklige Gasse zwischen den Werkhöfen */
  at('ash_hammer', { place: 'In der Gasse der Meister', w: 128, h: 156, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E',
    nodes: { S: ['start', 24, 136, 9], A: ['key', 66, 136, 12], B: ['fight', 102, 122, 9.5], C: ['key', 100, 82, 12], D: ['camp', 60, 80, 9.5], E: ['key', 58, 38, 13] } }),
  /** Zeltstadt: am Hang hinunter, unten entlang, hinten wieder hinauf zum großen Zelt */
  at('ash_bandages', { place: 'Im alten Lazarett', w: 160, h: 118, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E B~K',
    nodes: { S: ['start', 24, 28, 10], A: ['key', 62, 36, 12], B: ['fight', 62, 78, 11], K: ['side', 28, 88, 8.5], C: ['key', 102, 92, 13], D: ['fight', 138, 72, 11], E: ['key', 128, 30, 14] } }),
  /** Um die Ränge herum bis auf die Bühne */
  at('ash_jester', { place: 'Im Felsentheater', w: 128, h: 172, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E',
    nodes: { S: ['start', 84, 150, 10], A: ['key', 84, 112, 12], B: ['fight', 42, 96, 10], C: ['key', 30, 52, 12], D: ['camp', 62, 24, 10], E: ['key', 92, 58, 17] } }),
  /** Gewölbe im engen Zickzack */
  at('ash_cellar', { place: 'In den Kellern unter dem Weinberg', w: 158, h: 106, start: 'S', marks: 'A C D', end: 'X', links: 'S-A A-B B-C C-D D-X',
    nodes: { S: ['start', 18, 30, 10], A: ['key', 34, 70, 12], B: ['camp', 62, 40, 10], C: ['key', 86, 76, 12], D: ['key', 110, 38, 12], X: ['fight', 138, 72, 13] } }),
  /** Irrgarten: ein geschwungenes S von Rasenplatz zu Rasenplatz */
  at('ash_treasure', { place: 'Im verbrannten Irrgarten', w: 156, h: 144, start: 'S', marks: 'A B C', end: 'X', links: 'S-A A-B B-C C-X A~K',
    nodes: { S: ['start', 20, 72, 10], A: ['key', 50, 38, 13], K: ['side', 86, 24, 8.5], B: ['key', 78, 72, 14], C: ['key', 106, 106, 13], X: ['fight', 136, 70, 12] } }),
  /** Zwei Kehren den Berg hinauf zur Kuppel */
  at('ash_telescope', { place: 'Auf der alten Sternwarte', w: 134, h: 128, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-E',
    nodes: { S: ['start', 22, 106, 10], A: ['key', 58, 108, 12], B: ['camp', 90, 80, 11], C: ['key', 58, 52, 12], E: ['key', 104, 30, 15] } }),
  /** Dämme zwischen flachen Salzbecken */
  at('ash_salt', { place: 'Am Salzsee', w: 176, h: 98, start: 'S', marks: 'A C D', end: 'X', links: 'S-A A-B B-C C-D D-X B~K',
    nodes: { S: ['start', 18, 74, 10], A: ['key', 50, 46, 14], B: ['fight', 86, 66, 11], K: ['side', 84, 30, 8.5], C: ['key', 122, 70, 14], D: ['key', 150, 40, 12.5], X: ['fight', 122, 20, 12] } }),
  /** Lange Trockenhallen im Winkel, die Öfen am Ende */
  at('ash_bricks', { place: 'In der alten Ziegelei', w: 150, h: 150, start: 'S', marks: 'A C D', end: 'X', links: 'S-A A-B B-C C-D D-X',
    nodes: { S: ['start', 20, 20, 10], A: ['key', 22, 62, 13], B: ['camp', 26, 104, 11], C: ['key', 68, 120, 13], D: ['key', 76, 78, 13], X: ['fight', 118, 72, 13] } }),
  /** Eckig um den großen Innenhof herum */
  at('ash_caravan', { place: 'In der alten Karawanserei', w: 146, h: 146, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-E E-X B~K',
    nodes: { S: ['start', 74, 126, 10], A: ['key', 32, 118, 13], B: ['fight', 28, 74, 11], K: ['side', 62, 74, 8.5], C: ['key', 36, 30, 13], E: ['key', 84, 28, 13], X: ['fight', 118, 56, 12] } }),
  // ------------------------------------------------------------ Kapitel 5, zurück in die Aschelande
  /** Gerades Rückgrat mit Schädel */
  at('cit_beast', { place: 'Im Gerippe des Urtiers', w: 176, h: 88, start: 'S', marks: 'A B D', end: 'D', links: 'S-A A-B B-C C-D',
    nodes: { S: ['start', 18, 60, 9], A: ['key', 48, 50, 11], B: ['key', 84, 42, 15], C: ['fight', 118, 42, 9], D: ['key', 152, 48, 16] } }),
  /** Haken um die Halden, zuletzt zurück zum Kohleturm */
  at('cit_coal', { place: 'Auf den Kohlehalden', w: 148, h: 126, start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E',
    nodes: { S: ['start', 20, 64, 10], A: ['key', 32, 100, 12], B: ['fight', 70, 104, 11], C: ['key', 108, 92, 12], D: ['fight', 122, 54, 11], E: ['key', 84, 40, 14] } }),
  // ------------------------------------------------------------ Nach dem Ende: Rückweg der Frostkrone
  /** Stufe um Stufe hinunter in den Bruch, unten am Gleis entlang hinaus */
  at('frost_stones', { place: 'Im Steinbruch der warmen Steine', w: 166, h: 140, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-E E-X B~K',
    nodes: { S: ['start', 20, 22, 10], A: ['key', 58, 34, 13], B: ['camp', 60, 74, 10], K: ['side', 24, 84, 8.5], C: ['key', 78, 112, 13], E: ['key', 120, 100, 14], X: ['fight', 142, 58, 12] } }),
];
