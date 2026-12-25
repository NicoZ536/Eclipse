/** Modelle zwischen Helfer und Hauptfaden verschicken: nur Felder, Grenzen und Namen, kein Three.js-Objekt. */
import * as THREE from 'three';
import { geoTables, type Tables } from '../geo/tables';
import { stageInfo, type StageInfo } from '../geo/stages';
import { propCache, propDerived } from './index';

interface PackedGeometry { at: [name: string, array: THREE.TypedArray, size: number, normalized: boolean][]; index: Uint16Array | Uint32Array; box: number[]; ball: number[]; tables?: Tables; /** Detailstufen (geo/stages.ts) */ stages?: StageInfo }
/** Paket samt der Puffer zum Übergeben */ export interface Parcel { props: PackedProp[]; buffers: ArrayBuffer[] }
export interface PackedProp { key: string; full: PackedGeometry; /** vereinfachte und Schattenfassungen */ more: [key: string, g: PackedGeometry][] }

function pack(g: THREE.BufferGeometry): PackedGeometry {
  if (!g.boundingBox) g.computeBoundingBox(); if (!g.boundingSphere) g.computeBoundingSphere(); const { min, max } = g.boundingBox!, s = g.boundingSphere!;
  return { at: Object.entries(g.attributes).map(([n, a]) => [n, (a as THREE.BufferAttribute).array, a.itemSize, a.normalized]), index: g.index!.array as Uint16Array, box: [min.x, min.y, min.z, max.x, max.y, max.z], ball: [s.center.x, s.center.y, s.center.z, s.radius], tables: geoTables.get(g), ...(stageInfo(g) ? { stages: stageInfo(g) } : {}) };
}
function unpack(p: PackedGeometry): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(); for (const [n, a, size, norm] of p.at) g.setAttribute(n, new THREE.BufferAttribute(a, size, norm)); g.setIndex(new THREE.BufferAttribute(p.index, 1));
  g.boundingBox = new THREE.Box3(new THREE.Vector3().fromArray(p.box, 0), new THREE.Vector3().fromArray(p.box, 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3().fromArray(p.ball), p.ball[3]); if (p.tables) geoTables.set(g, p.tables); if (p.stages) { g.userData.stages = p.stages; g.setDrawRange(0, p.stages.count[0]! + p.stages.under[0]!); } return g;
}
/** Packt als eigene Fassung, was in diesem Faden seit dem letzten Paket gebaut wurde, auch später dazugekommene Nebenmodelle. Die Vorlagen bleiben hier in Gebrauch. */
export class PropsPacker {
  /** je Modell schon verschickte Fassungen */ private sent = new Map<string, number>();
  next(): Parcel {
    const out: PackedProp[] = []; for (const [key, g] of propCache) { const more = [...(propDerived.get(g) ?? [])], was = this.sent.get(key); if (was === more.length) continue; this.sent.set(key, more.length); out.push({ key, full: pack(g), more: more.map(([k, d]) => [k, pack(d)]) }); }
    const props = structuredClone(out), buffers = new Set<ArrayBuffer>(); for (const p of props) for (const g of [p.full, ...p.more.map((m) => m[1])]) { buffers.add(g.index.buffer as ArrayBuffer); for (const a of g.at) buffers.add(a[1].buffer as ArrayBuffer); } return { props, buffers: [...buffers] };
  }
}
/** Legt fertige Modelle in den Zwischenspeicher; schon Vorhandenes bleibt, denn es kann bereits im Bild sein. */
export function adoptProps(list: readonly PackedProp[]) {
  for (const p of list) {
    let g = propCache.get(p.key), m = g && propDerived.get(g); if (!g) { g = unpack(p.full); propCache.set(p.key, g); }
    if (!m) propDerived.set(g, (m = new Map())); for (const [k, d] of p.more) if (!m.has(k)) m.set(k, unpack(d));
  }
}
