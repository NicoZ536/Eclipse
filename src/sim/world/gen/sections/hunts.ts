/**
 * Abschnitte der Jagden vom Jagdbrett, je Hauptmann einer, dazu der letzte Weg mit Jorid. Ziele: erste Spur (A), Lager (C), Versteck (E); dazwischen liegen die zweite Spur und der Halt auf der Flucht.
 * Keiner wird gespiegelt oder gedreht. Räume dazu, mit denselben Zeichen: gen/regions/hunts/. Regeln und Maße: docs/MISSIONEN.md.
 */
import type { Site } from '../sites';
import { section, type Section } from './kit';

/** `built`: gemauerte Orte mit rechtwinkligen oder geraden Gängen; `via`: gezeichnete Bögen eines Wegs */
const draw = (region: Site['region'], id: string, o: Omit<Section, 'fixed'>, built?: 'ortho' | 'straight', via?: Record<string, [number, number][]>): Site => { const s = section(region, `q_hunt_${id}`, { ...o, fixed: true }); if (built) s.layout!.route = built; if (via) s.layout!.via = via; return s; };
const LINE = 'S-A A-B B-C C-D D-E';

export const HUNTS: Site[] = [
  // Vom Hochsitz im Bogen um den Teich zu den Zwingern und hinunter in die Wolfsgrube
  draw('woods', 'houndmaster', { place: 'Im Zwingerwald', w: 154, h: 132, start: 'S', marks: 'A C E', end: 'E', links: `${LINE} B~K`,
    nodes: { S: ['start', 20, 82, 10], A: ['key', 50, 108, 13], B: ['fight', 90, 110, 11], K: ['side', 116, 116, 8.5], C: ['key', 124, 80, 14], D: ['fight', 106, 40, 11], E: ['key', 62, 42, 15] } }),
  // Auf den Fahnenhügel hinauf, einmal um seinen Fuß herum bis unter den großen Mast
  draw('woods', 'banner', { place: 'Auf dem Jubelhügel', w: 126, h: 168, start: 'S', marks: 'A C E', end: 'E', links: LINE,
    nodes: { S: ['start', 104, 150, 10], A: ['key', 66, 142, 13], B: ['fight', 30, 122, 11], C: ['key', 28, 78, 14], D: ['fight', 50, 40, 11], E: ['key', 96, 34, 16] } }),
  // Rechtwinklig durch die Torwache: hinein, zurück auf die Mauerstraße, zuletzt unter den leeren Bogen
  draw('valtheris', 'shield', { place: 'In der alten Torwache', w: 160, h: 124, start: 'S', marks: 'A C E', end: 'E', links: `${LINE} C~K`,
    nodes: { S: ['start', 20, 32, 10], A: ['key', 58, 32, 13], B: ['fight', 58, 72, 11], C: ['key', 98, 72, 14], K: ['side', 98, 104, 8.5], D: ['fight', 98, 30, 10], E: ['key', 138, 34, 15] } }, 'ortho'),
  // Durch den Steinbruch auf und ab, dann hinunter ins verschüttete Dorf
  draw('ashlands', 'powder', { place: 'Am gesprengten Berg', w: 172, h: 118, start: 'S', marks: 'A C E', end: 'E', links: LINE,
    nodes: { S: ['start', 20, 26, 10], A: ['key', 42, 60, 13], B: ['fight', 66, 94, 11], C: ['key', 98, 64, 14], D: ['fight', 122, 28, 11], E: ['key', 150, 64, 15] } }),
  // Durch die Kulissen im Halbkreis um das Theater, zuletzt von hinten auf die Bühne
  draw('valtheris', 'drummer', { place: 'Im Theater von Valtheris', w: 144, h: 150, start: 'S', marks: 'A C E', end: 'E', links: LINE,
    nodes: { S: ['start', 124, 104, 10], A: ['key', 102, 134, 12], B: ['fight', 62, 130, 11], C: ['key', 30, 100, 14], D: ['fight', 40, 58, 11], E: ['key', 80, 72, 17] } }),
  // Kaianlage, Schiffslager und am Ende das große Floß draußen im Becken
  draw('sanctum', 'ferryman', { place: 'An den Kettenflößen', w: 170, h: 134, start: 'S', marks: 'A C E', end: 'E', links: `${LINE} A~K`,
    nodes: { S: ['start', 18, 18, 10], A: ['key', 54, 28, 14], K: ['side', 50, 64, 8.5], B: ['fight', 94, 26, 10], C: ['key', 128, 52, 14], D: ['fight', 110, 92, 11], E: ['key', 150, 114, 15] } }),
  // Die Zugstrecke: ein langer Graben, an dessen Ende die Winde steht, und oben auf dem Damm zurück
  draw('ashlands', 'chainer', { place: 'An der alten Zugstrecke', w: 176, h: 104, start: 'S', marks: 'A C E', end: 'E', links: LINE,
    nodes: { S: ['start', 84, 88, 10], A: ['key', 48, 82, 13], B: ['fight', 20, 52, 11], C: ['key', 52, 24, 14], D: ['fight', 96, 32, 11], E: ['key', 142, 40, 16] } }),
  // Von Turm zu Turm: drei Höfe auf verschiedenen Höhen, dazwischen schmale Wehrgänge
  draw('citadel', 'watcher', { place: 'Auf den Wachtürmen', w: 128, h: 174, start: 'S', marks: 'A C E', end: 'E', links: LINE,
    nodes: { S: ['start', 22, 22, 10], A: ['key', 60, 30, 12], B: ['fight', 96, 46, 10], C: ['key', 84, 88, 14], D: ['fight', 40, 102, 10], E: ['key', 56, 146, 16] } }, 'straight'),
  // Krankensäle links und rechts eines Innenhofs, der Schlafsaal liegt am Ende
  draw('sanctum', 'surgeon', { place: 'In Doktor Veits Pflegehof', w: 146, h: 146, start: 'S', marks: 'A C E', end: 'E', links: LINE,
    nodes: { S: ['start', 72, 74, 10], A: ['key', 108, 88, 12], B: ['fight', 124, 48, 10], C: ['key', 84, 26, 14], D: ['fight', 40, 32, 10], E: ['key', 26, 82, 15] } }, 'straight'),
  // Zwei gleiche Flügel, wie an einer Achse gespiegelt
  draw('citadel', 'twins', { place: 'Im Spiegelflügel', w: 166, h: 128, start: 'S', marks: 'A C E', end: 'E', links: LINE,
    nodes: { S: ['start', 42, 108, 10], A: ['key', 30, 70, 13], B: ['fight', 40, 28, 10], C: ['key', 83, 34, 14], D: ['fight', 126, 28, 10], E: ['key', 134, 78, 16] } }, 'ortho'),
  // Kellergewölbe in einer eckigen Schlange, ganz unten Kammer drei
  draw('frostcrown', 'quarter', { place: 'In den vollen Vorratskellern', w: 150, h: 140, start: 'S', marks: 'A C E', end: 'E', links: `${LINE} C~K`,
    nodes: { S: ['start', 128, 24, 10], A: ['key', 92, 24, 12], B: ['fight', 54, 26, 10], C: ['key', 54, 70, 14], K: ['side', 22, 70, 8.5], D: ['fight', 96, 74, 10], E: ['key', 98, 118, 15] } }, 'ortho'),
  // Am Waldrand entlang, über den Zugplatz und durch den Hohlweg bis zum letzten Lager
  draw('woods', 'last', { place: 'Am Waldrand, wo die Kette lag', w: 174, h: 140, start: 'S', marks: 'A C E', end: 'X', links: 'S-A A-B B-C C-D D-E E-X',
    nodes: { S: ['start', 154, 24, 10], A: ['key', 116, 28, 13], B: ['fight', 78, 24, 10], C: ['key', 42, 48, 14], D: ['fight', 32, 88, 10], E: ['key', 66, 116, 13], X: ['fight', 110, 106, 15] } }, undefined,
    { 'S-A': [[142, 30], [130, 31]], 'A-B': [[103, 31], [91, 29]], 'B-C': [[66, 27], [53, 35]], 'C-D': [[35, 62], [31, 74]], 'D-E': [[37, 101], [49, 111]], 'E-X': [[81, 117], [95, 113]] }),
];
