/** Bodenstücke der Beute: ihre Form aus Modelldatei oder Bauplan. Ohne Anzeige und Spielregeln, denn gebaut wird im Helfer (gear.worker.ts). */
import type * as THREE from 'three';
import { squeezed, type ItemLook } from '../../data/items/looks/solids';
import { importedFile, importedName } from '../imported';
import { gearGeometry, groundSize, groundTones } from './lootGear';

export interface Piece { id: string; look: ItemLook }
/** Zufall der Maserung: hängt nur an der Stelle in der Liste */ export const seedOf = (i: number) => i + 40;
/** Dateien eines Bodenstücks: das Stück und, falls eigens gebaut, sein Gegenstück der linken Hand */
export const filesOf = (id: string): string[] => [id, `${id}#side`].map((k) => importedName('items', k)).filter(Boolean);
/** Form eines Stücks am Boden, aus seinen Dateien oder aus dem Bauplan. Hat das Stück eine eigene Anordnung für den Boden (gekreuztes Paar, Schwert mit Schild, Zierde am Helm), treten die Dateien dort an die Stelle ihrer Körper. */
export function pieceOf(e: { id: string; look: ItemLook }, seed: number): THREE.BufferGeometry {
  const get = (id: string) => { const name = importedName('items', id); return name ? importedFile(name) : null; }, file = get(e.id);
  return !file ? gearGeometry(e.look, seed) : e.look.item ? gearGeometry(e.look, seed, { main: file.data, side: get(`${e.id}#side`)?.data }) : file.make.groundMesh(file.data, seed, groundSize, groundTones(e.look), (y) => squeezed(e.look, y));
}

