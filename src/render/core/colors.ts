import * as THREE from 'three';

const cache = new Map<string, THREE.Color>();
/** Lineare Farbe zu einem Hexwert, zwischengespeichert: Text zu zerlegen ist im Bildtakt zu teuer. Nicht verändern, nur ablesen. */
export function lin(hex: string): THREE.Color { let c = cache.get(hex); if (!c) { if (cache.size > 400) cache.clear(); c = new THREE.Color(hex); cache.set(hex, c); } return c; }
