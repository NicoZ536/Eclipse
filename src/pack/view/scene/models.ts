import type * as T from 'three';
import { packFiles } from '../../files';
import type { ViewHost } from '../../section';
import { assetId, isAssetRef } from '../../shape/sounds';
import { addressOfPath } from '../assets';

/** Netze eigener Modelle auf der Karte: je Datei einmal gelesen, auf einen Würfel von 1 m gebracht (die Größe trägt das Objekt) und von allen gemeinsam benutzt. */
type Shown = (g: T.BufferGeometry) => void;
interface Entry { url: string; geometry: Promise<T.BufferGeometry> }

async function read(THREE: typeof T, url: string): Promise<T.BufferGeometry> {
  const answer = await fetch(url); if (!answer.ok) throw new Error(`Status ${answer.status}`);
  const [{ decodeModel }, { propMesh }, { Geo }] = await Promise.all([import('../../../render/imported/format'), import('../../../render/imported/build'), import('../../../render/geo/Geo')]);
  return unit(THREE, propMesh(decodeModel(await answer.arrayBuffer()), new Geo(7), () => { /* Flammen gehören zu Requisiten des Spiels */ }));
}
/** Bringt ein Netz auf 1 × 1 × 1 m um die Mitte. Das Weltmaterial rechnet Richtungen mit der Lage selbst mit, darum teilen auch sie sich durch die Größe: So stimmen sie nach dem Vergrößern wieder. */
export function unit(THREE: typeof T, g: T.BufferGeometry): T.BufferGeometry {
  g.computeBoundingBox(); const mid = g.boundingBox!.getCenter(new THREE.Vector3()), s = g.boundingBox!.getSize(new THREE.Vector3()).max(new THREE.Vector3(1e-4, 1e-4, 1e-4)), p = g.getAttribute('position'), n = g.getAttribute('normal'), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) p.setXYZ(i, (p.getX(i) - mid.x) / s.x, (p.getY(i) - mid.y) / s.y, (p.getZ(i) - mid.z) / s.z);
  const at = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) v.set(n.getX(i), n.getY(i), n.getZ(i)).divide(s).normalize().toArray(at, i * 3); g.setAttribute('normal', new THREE.BufferAttribute(at, 3));
  p.needsUpdate = true; g.boundingSphere = null; g.computeBoundingBox(); g.computeBoundingSphere(); return g;
}

export function models(host: ViewHost): (file: string, show: Shown, fail: () => void) => () => void {
  const known = new Map<string, Entry>(), waiting = new Map<string, Set<() => void>>(); packFiles.on((id) => { for (const go of [...(waiting.get(`asset:${id}`) ?? [])]) go(); });
  return (file, show, fail) => {
    let live = true; const go = () => {
      const url = isAssetRef(file) ? packFiles.get(assetId(file)) : addressOfPath(file); if (!url) return; let e = known.get(file); if (e?.url !== url) { void e?.geometry.then((g) => g.dispose(), () => {}); known.set(file, (e = { url, geometry: read(host.THREE, url) })); }
      const mine = e!; mine.geometry.then((g) => { if (live && known.get(file) === mine) show(g); }, (x) => { if (!live || known.get(file) !== mine) return; console.warn(`Modell ${file}: ${x instanceof Error ? x.message : x}`); fail(); });
    };
    let l = waiting.get(file); if (!l) waiting.set(file, (l = new Set())); l.add(go); go(); return () => { live = false; l.delete(go); if (!l.size) waiting.delete(file); };
  };
}
