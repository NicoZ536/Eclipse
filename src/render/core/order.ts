/**
 * Reihenfolge des Deckenden innerhalb derselben `renderOrder`. Three.js ordnet allein nach der Nummer des Stoffs, also nach dem Zeitpunkt seiner Entstehung: Sterbende Figuren und aufgeschnittene Dinge
 * standen mitten zwischen heilen. Ein Shader mit `discard` zwingt Apple-Chips, alles darunter schon auszurechnen. Kommt er zuletzt, sind verdeckte Flächen vorher verworfen.
 */
import * as THREE from 'three';

/** Platz in der Reihe: heil, mit `discard`, und erst danach die unsichtbare Tiefe der Geister, durch die alles andere zu sehen bleibt */
export const TURN = { whole: 0, cut: 1, veil: 2 } as const;
type Turn = (typeof TURN)[keyof typeof TURN];
/** Merkt den Platz am Stoff; ohne Angabe entscheidet bei eigenen Shadern ihr Text */
export function setTurn<T extends THREE.Material>(m: T, turn: Turn): T { m.userData.turn = turn; return m; }
const turnOf = (m: THREE.Material): number => (m.userData.turn ??= /\bdiscard\b/.test((m as THREE.ShaderMaterial).fragmentShader ?? '') ? TURN.cut : TURN.whole);

interface Item { groupOrder: number; renderOrder: number; material: THREE.Material; materialVariant?: number; z: number; id: number }
/** Wie `painterSortStable` von Three.js, nur mit dem Platz vor der Stoffnummer */
export function byTurn(a: Item, b: Item): number {
  return a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || turnOf(a.material) - turnOf(b.material) || a.material.id - b.material.id || (a.materialVariant ?? 0) - (b.materialVariant ?? 0) || a.z - b.z || a.id - b.id;
}
