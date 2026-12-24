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
  // ------------------------------------------------------------ Freie Aufträge und Wunsch
];
