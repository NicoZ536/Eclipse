/**
 * Eigene Gebiete aus dem Inhaltspaket (src/pack/sim/regions). Ohne Inhalt ist das Verzeichnis leer, und keine Karte fragt danach.
 * Ein eigenes Gebiet heißt `x_<name>` und ist auf einem Gebiet des Spiels aufgebaut: Die fertige Karte trägt dessen Kennung (`LevelMap.regionId`), darum sieht sie auch so aus;
 * Welt, Fortschritt und Reisekarte kennen es unter der eigenen (`MapSpec.regionId`). Die Karte ist entweder gezeichnet (`hand`) oder gewürfelt (`rolled`).
 */
import type { RegionId } from '../contracts/ids';
import type { RoomType } from '../contracts/sim';

/** Requisite: Art, Lage, Drehung (rad), Größe, Spielart */ export type LandProp = [kind: string, x: number, z: number, rot: number, scale: number, variant: number];
export interface LandRoom { id: number; type: RoomType; x: number; z: number; r: number; name: string; /** Händler- und Ereignisraum: dieses Ereignis; fehlt es, würfelt jeder Lauf */ event?: string }
/** Durchgang in einen Innenraum: Wer ihn benutzt, steht danach an `tx, tz`; mit `back` führt dort eine Tür zurück */
export interface LandDoor { x: number; z: number; rot: number; tx: number; tz: number; name: string; look: string; back: boolean }
export interface HandLand { w: number; h: number; /** Boden + 16 × Füllung je Zelle, zeilenweise, als Läufe gleicher Zellen (`packCells`) */ cells: string; start: { x: number; z: number; facing: number }; rooms: LandRoom[]; props: LandProp[]; doors: LandDoor[] }
/** Selbst eingerichteter Raum: Requisiten mit Lage zur Raummitte */
export interface RoomDraft { id: string; name: string; /** wofür er dient */ use: RoomType; r: number; props: LandProp[] }
export interface RolledLand {
  /** Räume auf dem Hauptweg, Start und Ende mitgezählt */ length: number; /** Nebenräume */ sides: number; /** Siegelräume vor dem Boss */ seals: number; camp: boolean; secret: boolean; /** Abkürzungen zwischen den Reihen */ loops: number;
  /** Größe der Räume und Abstand zueinander, 1 = wie im Spiel */ room: number; /** Arten der Nebenräume, reihum */ kinds: RoomType[];
  /** erlaubte Bausteine des Vorbilds; leer = alle */ modules: string[]; /** eigene Räume */ drafts: RoomDraft[]; /** Kampfräume nur aus eigenen Räumen */ only: boolean;
}
export interface Land { id: RegionId; base: Exclude<RegionId, 'hub'>; /** Am Ende wartet ein Boss */ boss: boolean; /** Ort zum Ausruhen: keine Gegner */ safe: boolean; hand?: HandLand; rolled?: RolledLand }

export const LANDS = new Map<string, Land>();
/** Merker im Spielstand, sobald ein eigenes Gebiet geschafft ist */ export const landFlag = (id: string) => `boss_${id}`;
export { SOLID_CLIFF, packCells, readCells } from '../contracts/cells';
