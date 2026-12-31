/**
 * Reihenfolge des Deckenden innerhalb derselben `renderOrder`. Three.js ordnet allein nach der Nummer des Stoffs, also nach dem Zeitpunkt seiner Entstehung: Sterbende und überblendende Figuren
 * standen mitten zwischen heilen. Ein Shader mit `discard` zwingt Apple-Chips, alles darunter schon auszurechnen. Kommt er zuletzt, sind verdeckte Flächen vorher verworfen.
 * Bewusst nicht umgestellt: die unsichtbare Tiefe der Geister. Was nach ihr kommt, ist durch den Geist nicht zu sehen; sie ganz ans Ende zu stellen, änderte darum das Bild.
 */
import * as THREE from 'three';

/** Platz in der Reihe: heil, dann mit `discard` */
export const TURN = { whole: 0, cut: 1 } as const;
type Turn = (typeof TURN)[keyof typeof TURN];
/** Merkt den Platz am Stoff; ohne Angabe entscheidet bei eigenen Shadern ihr Text */
export function setTurn<T extends THREE.Material>(m: T, turn: Turn): T { m.userData.turn = turn; return m; }
const turnOf = (m: THREE.Material): number => (m.userData.turn ??= /\bdiscard\b/.test((m as THREE.ShaderMaterial).fragmentShader ?? '') ? TURN.cut : TURN.whole);

/** Stoffe mit demselben Shader, je Figur einer: Sie stehen beisammen und darin nach Netz, dann bleibt es bei gleichen Gegnern gebunden */
export function setFamily<T extends THREE.Material>(m: T, name: string): T { let id = families.get(name); if (id === undefined) families.set(name, (id = m.id)); m.userData.family = id; return m; }
const families = new Map<string, number>(), placeOf = (m: THREE.Material): number => m.userData.family ?? m.id;

interface Item { geometry?: { id: number }; groupOrder: number; renderOrder: number; material: THREE.Material; materialVariant?: number; z: number; id: number }
/** Wie `painterSortStable` von Three.js, nur mit dem Platz vor der Stoffnummer */
export function byTurn(a: Item, b: Item): number {
  return a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || turnOf(a.material) - turnOf(b.material) || placeOf(a.material) - placeOf(b.material) || (a.material.id !== b.material.id && (a.geometry?.id ?? 0) - (b.geometry?.id ?? 0)) || a.material.id - b.material.id || (a.materialVariant ?? 0) - (b.materialVariant ?? 0) || a.z - b.z || a.id - b.id;
}
