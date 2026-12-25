/**
 * Abschnitte des Wüstenkapitels. Je Auftrag einer (docs/MISSIONEN.md): eigener Ort, eigener Umriss, eigenes Wahrzeichen. Räume dazu: gen/regions/lightsands_{story,free}.ts.
 * `tower` = Fuß des Leuchtturms. Er steht immer hinten oder seitlich im Bild und außerhalb der Räume: Von dort kommt das Licht, und dorthin zeigen alle Schatten zurück.
 * Koordinaten in Metern, links und oben liegt hinten. Nichts wird gespiegelt oder gedreht. Zuletzt die beiden Rückwege im Heiligtum und in den Wäldern.
 */
import type { Site } from '../sites';
import { section, type Section } from './kit';

/** `built`: gemauerte Orte mit rechtwinkligen Gassen */
const draw = (id: string, o: Omit<Section, 'fixed'>, built = false): Site => { const s = section('lightsands', `q_${id}`, { ...o, fixed: true }); if (built) s.layout!.route = 'ortho'; return s; };

export const SANDS: Site[] = [
  // ------------------------------------------------------------ Geschichte
  // Die Straße entlang, über die Dünenkämme hinauf und hinunter
  draw('sands_trail', { place: 'An der alten Karawanenstraße', w: 168, h: 116, tower: [28, 14], start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E B~K',
    nodes: { S: ['start', 20, 92, 10], A: ['key', 54, 72, 13], B: ['fight', 84, 44, 10], K: ['side', 94, 82, 8.5], C: ['key', 118, 32, 13], D: ['fight', 148, 54, 10], E: ['key', 138, 92, 14] } }),
  // Ein gemauertes Viertel als Hufeisen: Hof reiht sich an Hof, in der Mitte die große Lampenhalle ohne Dach
  draw('sands_lampers', { place: 'Im Viertel der Lampenmacher', w: 136, h: 164, tower: [12, 14], start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-D D-E E-X',
    nodes: { S: ['start', 22, 146, 10], A: ['key', 24, 104, 13], B: ['fight', 26, 62, 10], C: ['key', 64, 40, 13], D: ['fight', 104, 48, 10], E: ['key', 108, 92, 13], X: ['fight', 96, 134, 13] } }, true),
  // Drei Linsenplätze in einer langen Schlange, jeder ein Stück näher am Turm
  draw('sands_mirrors', { place: 'Auf der Straße der großen Spiegel', w: 152, h: 160, tower: [14, 16], start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E',
    nodes: { S: ['start', 132, 140, 10], A: ['key', 90, 136, 14], B: ['fight', 48, 122, 10], C: ['key', 58, 80, 14], D: ['fight', 102, 78, 10], E: ['key', 88, 38, 15] } }),
  // Von außen durch zwei Wachposten in das Lager, das sich in eine Felsbucht duckt
  draw('sands_marshal', { place: 'Vor Kasimirs Feldlager', w: 170, h: 132, tower: [126, 10], start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E',
    nodes: { S: ['start', 150, 74, 10], A: ['key', 124, 106, 13], B: ['fight', 84, 114, 10], C: ['key', 44, 104, 13], D: ['fight', 26, 66, 10], E: ['key', 64, 44, 17] } }),
  // Die Lichtrinne hinunter, breit genug für den Wagen
  draw('sands_lamps', { place: 'In der alten Lichtrinne', w: 176, h: 126, tower: [84, 10], start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-D D-E E-X',
    nodes: { S: ['start', 156, 26, 10], A: ['key', 124, 46, 13], B: ['fight', 88, 58, 10], C: ['key', 48, 46, 13], D: ['fight', 26, 80, 10], E: ['key', 62, 102, 13], X: ['fight', 108, 100, 14] } }),
  // Von Stein zu Stein über die offene Ebene bis unter den Turm
  draw('sands_nesrin', { place: 'Am Fuß des Leuchtturms', w: 172, h: 164, start: 'S', marks: '', end: 'X', links: 'S-A A-B B-D D-C C-X B~K',
    nodes: { S: ['start', 78, 146, 10], A: ['fight', 118, 132, 12], B: ['fight', 146, 98, 12], K: ['side', 150, 140, 8.5], D: ['fight', 126, 60, 12], C: ['camp', 92, 40, 9.5], X: ['boss', 54, 62, 17] } }),
  // ------------------------------------------------------------ Freie Aufträge
  // Um den ausgetrockneten Dorfteich herum
  draw('sands_village', { place: 'Bei den sieben Dörfern', w: 158, h: 124, tower: [80, 10], start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-E A~K',
    nodes: { S: ['start', 22, 40, 10], A: ['key', 38, 78, 13], K: ['side', 22, 108, 8.5], B: ['fight', 78, 100, 10], C: ['key', 120, 96, 13], E: ['key', 128, 46, 14] } }),
  // An der Mauer entlang, in der früher die Linsen hingen
  draw('sands_polish', { place: 'An der Mauer der tausend Linsen', w: 112, h: 172, tower: [10, 30], start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-E E-X',
    nodes: { S: ['start', 88, 154, 10], A: ['key', 48, 142, 13], B: ['fight', 38, 104, 10], C: ['key', 74, 80, 13], E: ['key', 48, 46, 13], X: ['fight', 88, 24, 12] } }, true),
  // In einer Schnecke hinunter in den Kessel, in dem das letzte Wasser steht
  draw('sands_well', { place: 'Am tiefen Brunnen', w: 136, h: 130, tower: [120, 12], start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-E B~K',
    nodes: { S: ['start', 116, 74, 10], A: ['key', 94, 108, 12], B: ['fight', 52, 110, 10], K: ['side', 18, 114, 8], C: ['key', 24, 72, 13], E: ['key', 58, 40, 16] } }),
  // Gassen und Plätze einer Stadt, die bis zu den Fenstern im Sand steckt
  draw('sands_chains', { place: 'In der versandeten Stadt', w: 170, h: 112, tower: [58, 10], start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-C C-D D-E E-X',
    nodes: { S: ['start', 22, 34, 10], A: ['key', 28, 76, 13], C: ['key', 72, 78, 13], D: ['fight', 94, 44, 10], E: ['key', 134, 38, 13], X: ['fight', 146, 82, 12] } }, true),
  // Ein Tal voller Lampenpfähle, am Ende die Mulde, in der die Motte schläft
  draw('sands_moth', { place: 'Im Tal der leeren Lampen', w: 144, h: 156, tower: [130, 24], start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E',
    nodes: { S: ['start', 24, 24, 10], A: ['key', 62, 34, 13], B: ['fight', 92, 62, 10], C: ['key', 66, 96, 13], D: ['fight', 30, 116, 10], E: ['key', 74, 136, 15] } }),
  // Von Steg zu Steg über den trockenen Grund
  draw('sands_traders', { place: 'Im Hafen ohne Wasser', w: 176, h: 104, tower: [14, 12], start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-E E-X',
    nodes: { S: ['start', 20, 76, 10], A: ['key', 60, 80, 13], B: ['fight', 78, 44, 10], C: ['key', 116, 30, 13], E: ['key', 148, 62, 13], X: ['fight', 114, 82, 12] } }),
  // Rundweg um das Loch, in das kein Licht fällt; vom letzten Riss ist es nicht weit nach Hause
  draw('sands_dark', { place: 'In der Senke ohne Licht', w: 150, h: 122, tower: [12, 12], start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-D D-E E-S',
    nodes: { S: ['start', 74, 102, 10], A: ['key', 32, 92, 12], B: ['fight', 26, 52, 10], C: ['key', 68, 30, 13], D: ['fight', 110, 30, 10], E: ['key', 122, 74, 14] } }),
  // Treppauf, treppab durch die Höfe eines bemalten Tempels
  draw('sands_colors', { place: 'Am bemalten Tempel', w: 148, h: 142, tower: [100, 10], start: 'S', marks: 'A C E', end: 'E', links: 'S-A A-B B-C C-E C~K',
    nodes: { S: ['start', 126, 116, 10], A: ['key', 84, 122, 13], B: ['fight', 48, 102, 10], C: ['key', 36, 60, 13], K: ['side', 18, 26, 8.5], E: ['key', 80, 50, 15] } }, true),
  // ------------------------------------------------------------ Rückwege in ältere Gebiete
  // Muschelpulver aus dem Heiligtum: am Rand des leeren Beckens entlang
  { ...section('sanctum', 'q_sands_polishing', { place: 'Am Strand der leeren Muscheln', w: 162, h: 104, start: 'S', marks: 'A C E', end: 'E', fixed: true, links: 'S-A A-B B-C C-E A~K',
    nodes: { S: ['start', 142, 24, 10], A: ['fight', 104, 36, 13], K: ['side', 66, 16, 8], B: ['fight', 76, 58, 10], C: ['fight', 32, 48, 13], E: ['fight', 58, 84, 13] } }) },
  // Trockenes Holz für die Kurbeln: den sonnigen Hang hinunter zur Drechslerhütte
  section('woods', 'q_sands_handles', { place: 'Am Hang des Drechslers', w: 132, h: 150, start: 'S', marks: 'A C E', end: 'X', fixed: true, links: 'S-A A-B B-C C-E E-X',
    nodes: { S: ['start', 112, 20, 10], A: ['key', 78, 40, 13], B: ['fight', 42, 26, 10], C: ['key', 28, 64, 13], E: ['key', 62, 92, 13], X: ['fight', 100, 118, 13] } }),
];
