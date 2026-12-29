/** Stoffe des Nebelmeers, geteilt von Requisiten und benutzbaren Dingen. */
import { SURF, type Paint } from '../geo/Geo';
import { Part } from '../geo/Part';
import { oak } from './doorKit';
import type { Kit } from './kit';

const TAU = Math.PI * 2;
/** nasses, dunkles Schiffsholz mit Algen auf allem, was nach oben zeigt */
export const wet = (k: Kit, o: Partial<Paint> = {}): Paint => oak(k, { c: '#86745c', lo: '#33302f', top: '#8b9a63', topAmt: 0.3, ...o });
/** von Sonne und Salz gebleicht */
export const pale = (k: Kit, o: Partial<Paint> = {}): Paint => oak(k, { c: '#c2b293', lo: '#6d6253', ...o });
export const HEMP: Paint = { c: '#cdb98a', lo: '#75643f', surf: SURF.cloth, vary: 0.14, edge: 0.3, noAo: true };
export const KELP: Paint = { c: '#7f9450', lo: '#2f4430', surf: SURF.leaf, vary: 0.2, edge: 0.2, noAo: true, smooth: true };
export const brass = (k: Kit): Paint => k.metal({ c: '#c09a55', lo: '#5a4526', edge: 0.9 });
export const rock = (k: Kit): Paint => k.rock({ top: '#8f9f6a', topAmt: 0.35 });
/** Tangfetzen, der von einem Punkt herabhängt */
export function weed(k: Kit, x: number, y: number, z: number, l: number, n = 3, r = 0.14) { const p = new Part(); for (let i = 0; i < n; i++) { const a = (i / n) * TAU + x * 3, dx = Math.sin(a) * r, dz = Math.cos(a) * r, L = l * (0.7 + ((i * 0.618) % 1) * 0.5), w = 0.055, b = p.v.length / 3; for (let j = 0; j <= 4; j++) { const t = j / 4, s = Math.sin(t * 5 + i) * 0.05, q = w * (1 - t * 0.6); p.vert(x + dx * t + s - q, y - t * L, z + dz * t); p.vert(x + dx * t + s + q, y - t * L, z + dz * t + 0.02); } for (let j = 0; j < 4; j++) p.quad(b + j * 2, b + j * 2 + 1, b + j * 2 + 3, b + j * 2 + 2); } k.add(p.add(p.clone().flip()).autoUV(), KELP); }
