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
];
