/** Modelle zwischen Helfer und Hauptfaden verschicken: nur Felder, Grenzen und Namen, ohne Kopie. */
import * as THREE from 'three';
import { propCache, propDerived } from './index';

interface PackedGeometry { at: [name: string, array: THREE.TypedArray, size: number, normalized: boolean][]; index: Uint16Array | Uint32Array; box: number[]; ball: number[] }
export interface PackedProp { key: string; full: PackedGeometry; /** vereinfachte und Schattenfassungen */ more: [key: string, g: PackedGeometry][] }

function pack(g: THREE.BufferGeometry): PackedGeometry {
  if (!g.boundingBox) g.computeBoundingBox(); if (!g.boundingSphere) g.computeBoundingSphere(); const { min, max } = g.boundingBox!, s = g.boundingSphere!;
  return { at: Object.entries(g.attributes).map(([n, a]) => [n, (a as THREE.BufferAttribute).array, a.itemSize, a.normalized]), index: g.index!.array as Uint16Array, box: [min.x, min.y, min.z, max.x, max.y, max.z], ball: [s.center.x, s.center.y, s.center.z, s.radius] };
}
function unpack(p: PackedGeometry): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(); for (const [n, a, size, norm] of p.at) g.setAttribute(n, new THREE.BufferAttribute(a, size, norm)); g.setIndex(new THREE.BufferAttribute(p.index, 1));
  g.boundingBox = new THREE.Box3(new THREE.Vector3().fromArray(p.box, 0), new THREE.Vector3().fromArray(p.box, 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3().fromArray(p.ball), p.ball[3]); return g;
}
/** Alles, was in diesem Faden gebaut wurde, samt der Puffer zum Übergeben */
export function packProps(): { props: PackedProp[]; buffers: ArrayBuffer[] } {
  const props = [...propCache].map(([key, g]): PackedProp => ({ key, full: pack(g), more: [...(propDerived.get(g) ?? [])].map(([k, d]) => [k, pack(d)]) })), buffers = new Set<ArrayBuffer>();
  for (const p of props) for (const g of [p.full, ...p.more.map((m) => m[1])]) { buffers.add(g.index.buffer as ArrayBuffer); for (const a of g.at) buffers.add(a[1].buffer as ArrayBuffer); } return { props, buffers: [...buffers] };
}
/** Legt fertige Modelle in den Zwischenspeicher; schon Vorhandenes bleibt, denn es kann bereits im Bild sein. */
export function adoptProps(list: readonly PackedProp[]) {
  for (const p of list) if (!propCache.has(p.key)) { const g = unpack(p.full); propCache.set(p.key, g); propDerived.set(g, new Map(p.more.map(([k, d]) => [k, unpack(d)]))); }
}
