import type { BufferGeometry } from 'three';

/** Grundriss eines Modells: belegte Rasterzellen (x, z) und je Zelle, in welchen Höhenstufen dort etwas ist */
export interface Plan { xz: Float32Array; bits: Uint32Array }
/** Raumgitter eines Modells für die Verdeckung */
export interface Grid { x: number; y: number; z: number; nx: number; ny: number; nz: number; cell: number; full: Uint8Array }
export interface Tables { plan?: Plan; grid?: Grid; /** Platz samt Bewegung, siehe reach.ts */ reach?: Float32Array }
/** Was aus den Dreiecken eines Modells einmal berechnet wird. Der Helfer schickt es mit dem Modell mit (`props/pack.ts`). */
export const geoTables = new WeakMap<BufferGeometry, Tables>();
export const tablesOf = (g: BufferGeometry): Tables => { let t = geoTables.get(g); if (!t) geoTables.set(g, (t = {})); return t; };
