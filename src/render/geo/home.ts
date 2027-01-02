/**
 * Dinge mit offenem Sichtfenster zeichnen sich einzeln, ihre Punkte liegen aber längst im Stapel auf der Grafikkarte. Eine eigene Fassung braucht darum nur eine eigene Dreiecksliste, die auf die Punkte des Stapels zeigt.
 * Mit den Punkten des Modells ginge beim ersten Öffnen alles noch einmal hinüber, im Wald 0,3 bis 1 MB in einem Bild.
 */
import * as THREE from 'three';

/** Die Punkte eines Modells im Stapel: dessen Felder und die Nummer seines ersten Punkts darin. Gilt nur, solange der Stapel steht */
export interface Home { attributes: THREE.NormalBufferAttributes; first: number }
/** Fassung von `g` mit eigener Dreiecksliste für `count` Ecken. Wer sie füllt, zählt `home.first` zu jeder Nummer */
export function ownList(g: THREE.BufferGeometry, home: Home | undefined, count: number): { geo: THREE.BufferGeometry; index: THREE.BufferAttribute } {
  const geo = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(home?.attributes ?? g.attributes)) geo.setAttribute(n, a); const top = (home?.first ?? 0) + g.attributes.position!.count, index = new THREE.BufferAttribute(top > 65535 ? new Uint32Array(count) : new Uint16Array(count), 1).setUsage(THREE.DynamicDrawUsage);
  geo.setIndex(index); geo.boundingBox = g.boundingBox; geo.boundingSphere = g.boundingSphere; geo.userData = g.userData; return { geo, index };
}
/** Felder abgeben, die jemand anderem gehören: `dispose` löschte sonst dessen Puffer */
export function letGo(geo: THREE.BufferGeometry) { for (const n of Object.keys(geo.attributes)) geo.deleteAttribute(n); }
