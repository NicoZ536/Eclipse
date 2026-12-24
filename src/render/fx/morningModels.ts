/** Körper der Fundstücke aus dem Land im Morgen: Apfel im Gras, Garnspule mit steckender Nadel. */
import type * as THREE from 'three';
import { Geo, SURF, type Paint } from '../geo/Geo';
import { lathe, plate, tube } from '../geo/Part';

/** Fallobst: ein Apfel mit Stiel und Blatt, 0,5 m breit, damit man ihn im Gedränge sieht */
function apple() {
  const g = new Geo(61), skin: Paint = { c: '#f0b56a', lo: '#a5642e', vivid: true, vary: 0.2, edge: 0.7, y0: 0, y1: 0.44 }, leaf: Paint = { c: '#9dbb6a', lo: '#4c6a34', vivid: true, edge: 0.8 };
  g.add(lathe([[0.001, 0.03], [0.13, 0], [0.25, 0.16], [0.24, 0.32], [0.13, 0.41], [0.001, 0.35]], 10), skin); g.add(tube([[0, 0.35, 0], [0.05, 0.54, 0.01]], [0.02, 0.026], 5), { c: '#7a5a3a', lo: '#2a1a14', surf: SURF.wood });
  g.add(plate([[0, 0], [0.11, -0.06], [0.25, 0.02], [0.13, 0.08]], 0.02, 0.006).rotX(-0.9).move(0.04, 0.47, 0.02), leaf); return g.build();
}
/** Garnspule, von einer Nadel im Boden gehalten */
function spool() {
  const g = new Geo(62), wood: Paint = { c: '#a67f55', lo: '#4a3222', surf: SURF.wood, edge: 0.9 }, yarn: Paint = { c: '#f4ead2', lo: '#a8946c', surf: SURF.cloth, vivid: true, edge: 0.6 };
  g.add(lathe([[0.17, 0], [0.19, 0.03], [0.17, 0.07], [0.08, 0.08]], 9), wood); g.add(lathe([[0.1, 0.07], [0.145, 0.13], [0.15, 0.24], [0.1, 0.31]], 9), yarn); g.add(lathe([[0.08, 0.3], [0.17, 0.31], [0.19, 0.35], [0.16, 0.38], [0.001, 0.39]], 9), wood);
  g.add(tube([[0.02, 0.36, 0], [0.09, 0.78, 0.03]], [0.014, 0.018], 5), { c: '#d8d4c6', lo: '#6a665c', surf: SURF.metal, gloss: 0.8 }); return g.build();
}
/** angehängt an die Körper der Zonen, Reihenfolge wie ZONE_SOLID */
export const morningSolids = (): THREE.BufferGeometry[] => [apple(), spool()];
